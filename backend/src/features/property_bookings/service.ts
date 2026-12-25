import { bookingReservations, properties, propertyBookings } from "@database/tables";
import { db } from "@orm/client";
import { ilike } from "@orm/core";
import {
	propertyBookingSearchFilterSchema,
	type BookingCancelRequestBody,
	type PropertyBooking,
	type PropertyBookingDetails,
	type PropertyBookingInsertBody,
	type PropertyBookingSearchFilter,
	type PropertyBookingSearchFilterTSchema,
	type PropertyBookingSearchResult,
	type PropertyBookingUpdateBody,
} from "@schemas/property_booking_models";
import type { InferOrderByMap, InferSearchFieldMap } from "@schemas/search_filters";
import { and, eq, isNull } from "drizzle-orm";

import type { AppUser, AuthUser } from "@/auth/user_class";
import { BadRequestError, ForbiddenError, NotFoundError } from "@/error_handler";

import { BaseService, type BaseTable, type InsertPrepare, type SqlQuery } from "../base_service";
import { mapReservationRow } from "../booking_reservations/service";
import { getPropertyExtraFields, mapPropertyRow } from "../properties/service";

type RawProperty = Parameters<typeof mapPropertyRow>[0];
type RawReservation = Parameters<typeof mapReservationRow>[0];

export function mapBookingRow<T extends { amountPaid: string; property: RawProperty }>(row: T) {
	return {
		...row,
		amountPaid: Number(row.amountPaid),
		property: mapPropertyRow(row.property),
	};
}

function mapBookingDetailsRow<
	T extends {
		amountPaid: string;
		property: RawProperty;
		reservation: RawReservation | null;
	},
>(row: T) {
	return {
		...mapBookingRow(row),
		reservation: row.reservation ? mapReservationRow(row.reservation) : null,
	};
}

class _PropertyBookingService extends BaseService<
	PropertyBookingInsertBody,
	PropertyBookingUpdateBody,
	PropertyBooking,
	PropertyBookingDetails,
	PropertyBookingSearchResult,
	PropertyBookingSearchFilterTSchema,
	PropertyBookingSearchFilter
> {
	constructor() {
		super("property_bookings", propertyBookingSearchFilterSchema);
	}

	override get table(): BaseTable {
		return propertyBookings;
	}

	override getSearchMap(query: string): InferSearchFieldMap<PropertyBookingSearchFilterTSchema> {
		return {
			paymentReference: ilike(propertyBookings.paymentReference, query),
		};
	}

	override get orderFieldMap(): InferOrderByMap<PropertyBookingSearchFilterTSchema> {
		return {
			created_at: propertyBookings.createdAt,
			amount_paid: propertyBookings.amountPaid,
		};
	}

	override async insertImpl(
		data: InsertPrepare<PropertyBookingInsertBody>,
		user: AuthUser,
	): Promise<void> {
		await db.transaction(async (tx) => {
			const [property] = await tx
				.select()
				.from(properties)
				.where(and(eq(properties.id, data.propertyId), isNull(properties.deletedAt)))
				.limit(1);

			if (!property) {
				throw NotFoundError("Property not found", {
					user: user.errorContext,
					operation: "insert property_bookings",
				});
			}

			if (property.sellerId === user.id) {
				throw BadRequestError("You cannot book your own property", {
					user: user.errorContext,
					operation: "insert property_bookings",
				});
			}

			if (data.reservationId) {
				const [reservation] = await tx
					.select()
					.from(bookingReservations)
					.where(eq(bookingReservations.id, data.reservationId))
					.limit(1);

				if (
					!reservation ||
					reservation.buyerId !== user.id ||
					reservation.propertyId !== data.propertyId ||
					reservation.bookingStatus !== "reserved"
				) {
					throw BadRequestError("Invalid or inactive booking reservation", {
						user: user.errorContext,
						operation: "insert property_bookings",
					});
				}

				await tx
					.update(bookingReservations)
					.set({ bookingStatus: "booked" })
					.where(eq(bookingReservations.id, data.reservationId));
			} else if (property.status !== "available") {
				throw BadRequestError("Property is not available for booking", {
					user: user.errorContext,
					operation: "insert property_bookings",
				});
			}

			await tx.insert(propertyBookings).values({
				id: data.id,
				createdAt: data.createdAt,
				updatedAt: data.updatedAt,
				buyerId: user.id,
				propertyId: data.propertyId,
				reservationId: data.reservationId ?? null,
				amountPaid: String(data.amountPaid),
				paymentReference: data.paymentReference ?? null,
			});

			await tx
				.update(properties)
				.set({ status: "booked" })
				.where(eq(properties.id, data.propertyId));
		});
	}

	override async updateImpl(
		id: string,
		data: PropertyBookingUpdateBody,
		user: AuthUser,
	): Promise<void> {
		user.ensureAdmin({ operation: "update property_bookings" });
		await db
			.update(propertyBookings)
			.set({
				...(data.amountPaid !== undefined ? { amountPaid: String(data.amountPaid) } : {}),
				...(data.paymentReference !== undefined
					? { paymentReference: data.paymentReference }
					: {}),
			})
			.where(eq(propertyBookings.id, id));
	}

	override async deleteImpl(id: string, user: AuthUser): Promise<void> {
		user.ensureAdmin({ operation: "delete property_bookings" });
		await db.delete(propertyBookings).where(eq(propertyBookings.id, id));
	}

	async requestCancel(
		id: string,
		body: BookingCancelRequestBody,
		user: AppUser,
	): Promise<PropertyBookingDetails> {
		user.ensureLoggedIn();
		const existing = await this.selectById(id, user);

		if (existing.buyerId !== user.id && !user.isAdmin()) {
			throw ForbiddenError("You can only request cancellation for your own bookings", {
				user: user.errorContext,
				operation: "requestCancel property_bookings",
			});
		}

		if (existing.cancelledAt) {
			throw BadRequestError("Booking is already cancelled", {
				user: user.errorContext,
				operation: "requestCancel property_bookings",
			});
		}

		await db
			.update(propertyBookings)
			.set({
				cancelRequested: true,
				cancelRequestedAt: new Date(),
				cancelReason: body.reason,
			})
			.where(eq(propertyBookings.id, id));

		return await this.selectById(id, user);
	}

	async approveCancel(id: string, user: AppUser): Promise<PropertyBookingDetails> {
		user.ensureAdmin({ operation: "approveCancel property_bookings" });
		const existing = await this.selectById(id, user);

		if (existing.cancelledAt) {
			throw BadRequestError("Booking is already cancelled", {
				user: user.errorContext,
				operation: "approveCancel property_bookings",
			});
		}

		await db.transaction(async (tx) => {
			await tx
				.update(propertyBookings)
				.set({
					cancelRequested: true,
					cancelledAt: new Date(),
				})
				.where(eq(propertyBookings.id, id));

			await tx
				.update(properties)
				.set({ status: "available" })
				.where(eq(properties.id, existing.propertyId));
		});

		return await this.selectById(id, user);
	}

	override async selectByIdImpl(
		id: string,
		user: AppUser,
		baseConditions: SqlQuery[] = [],
	): Promise<PropertyBookingDetails | undefined> {
		const row = await db.query.propertyBookings.findFirst({
			where: and(eq(propertyBookings.id, id), ...baseConditions),
			with: {
				buyer: true,
				property: {
					extras: (fields) => getPropertyExtraFields(user, fields.id),
					with: {
						seller: true,
					},
				},
				reservation: {
					with: {
						buyer: true,
						property: {
							extras: (fields) => getPropertyExtraFields(user, fields.id),
							with: {
								seller: true,
							},
						},
					},
				},
			},
		});

		return row ? mapBookingDetailsRow(row) : undefined;
	}

	override async search(
		filters: PropertyBookingSearchFilter,
		user: AppUser,
		baseConditions: SqlQuery[] = [],
	): Promise<PropertyBookingSearchResult> {
		const conditions: SqlQuery[] = [
			...baseConditions,
			this.buildTimeRangeCondition(propertyBookings.createdAt, filters.timeRange),
			filters.propertyId ? eq(propertyBookings.propertyId, filters.propertyId) : undefined,
		];

		const dbFilters = this.buildDbFilters(filters, conditions);

		const [rows, count] = await Promise.all([
			db.query.propertyBookings.findMany({
				...dbFilters,
				with: {
					buyer: true,
					property: {
						extras: (fields) => getPropertyExtraFields(user, fields.id),
						with: {
							seller: true,
						},
					},
				},
			}),
			db.$count(propertyBookings, dbFilters.where),
		]);

		const data = rows.map(mapBookingRow);
		const meta = this.getMeta(filters, count);
		return { data, meta };
	}
}

export const PropertyBookingService = new _PropertyBookingService();
