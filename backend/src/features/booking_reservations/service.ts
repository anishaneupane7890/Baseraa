import { bookingReservations, properties } from "@database/tables";
import { db } from "@orm/client";
import { ilike } from "@orm/core";
import {
	bookingReservationSearchFilterSchema,
	type BookingReservation,
	type BookingReservationDetails,
	type BookingReservationInsertBody,
	type BookingReservationSearchFilter,
	type BookingReservationSearchFilterTSchema,
	type BookingReservationSearchResult,
	type BookingReservationUpdateBody,
} from "@schemas/booking_reservation_models";
import type { InferOrderByMap, InferSearchFieldMap } from "@schemas/search_filters";
import { and, eq, isNull } from "drizzle-orm";

import type { AppUser, AuthUser } from "@/auth/user_class";
import { BadRequestError, ForbiddenError, NotFoundError } from "@/error_handler";

import { BaseService, type BaseTable, type InsertPrepare, type SqlQuery } from "../base_service";
import { getPropertyExtraFields, mapPropertyRow } from "../properties/service";

type RawProperty = Parameters<typeof mapPropertyRow>[0];

export function mapReservationRow<T extends { bookingPricePaid: string; property: RawProperty }>(
	row: T,
) {
	return {
		...row,
		bookingPricePaid: Number(row.bookingPricePaid),
		property: mapPropertyRow(row.property),
	};
}

class _BookingReservationService extends BaseService<
	BookingReservationInsertBody,
	BookingReservationUpdateBody,
	BookingReservation,
	BookingReservationDetails,
	BookingReservationSearchResult,
	BookingReservationSearchFilterTSchema,
	BookingReservationSearchFilter
> {
	constructor() {
		super("booking_reservations", bookingReservationSearchFilterSchema);
	}

	override get table(): BaseTable {
		return bookingReservations;
	}

	override getSearchMap(
		query: string,
	): InferSearchFieldMap<BookingReservationSearchFilterTSchema> {
		return {
			propertyId: ilike(bookingReservations.propertyId, query),
		};
	}

	override get orderFieldMap(): InferOrderByMap<BookingReservationSearchFilterTSchema> {
		return {
			created_at: bookingReservations.createdAt,
			proposed_meeting_time: bookingReservations.proposedMeetingTime,
		};
	}

	override async insertImpl(
		data: InsertPrepare<BookingReservationInsertBody>,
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
					operation: "insert booking_reservations",
				});
			}

			if (property.sellerId === user.id) {
				throw BadRequestError("You cannot reserve your own property", {
					user: user.errorContext,
					operation: "insert booking_reservations",
				});
			}

			if (property.status !== "available") {
				throw BadRequestError("Property is not available for reservation", {
					user: user.errorContext,
					operation: "insert booking_reservations",
				});
			}

			await tx.insert(bookingReservations).values({
				id: data.id,
				createdAt: data.createdAt,
				updatedAt: data.updatedAt,
				buyerId: user.id,
				propertyId: data.propertyId,
				proposedMeetingTime: data.proposedMeetingTime,
				bookingPricePaid: String(data.bookingPricePaid),
				bookingStatus: "reserved",
			});

			await tx
				.update(properties)
				.set({ status: "booked" })
				.where(eq(properties.id, data.propertyId));
		});
	}

	override async updateImpl(
		id: string,
		data: BookingReservationUpdateBody,
		user: AuthUser,
	): Promise<void> {
		const existing = await this.selectById(id, user);
		if (existing.buyerId !== user.id && !user.isAdmin()) {
			throw ForbiddenError("You can only update your own reservations", {
				user: user.errorContext,
				operation: "update booking_reservations",
			});
		}

		await db
			.update(bookingReservations)
			.set({
				...(data.proposedMeetingTime !== undefined
					? { proposedMeetingTime: data.proposedMeetingTime }
					: {}),
				...(user.isAdmin() && data.bookingStatus !== undefined
					? { bookingStatus: data.bookingStatus }
					: {}),
			})
			.where(eq(bookingReservations.id, id));
	}

	override async deleteImpl(id: string, user: AuthUser): Promise<void> {
		user.ensureAdmin({ operation: "delete booking_reservations" });
		await db.delete(bookingReservations).where(eq(bookingReservations.id, id));
	}

	async cancel(id: string, user: AppUser): Promise<BookingReservationDetails> {
		user.ensureLoggedIn();
		const existing = await this.selectById(id, user);

		if (existing.buyerId !== user.id && !user.isAdmin()) {
			throw ForbiddenError("You can only cancel your own reservations", {
				user: user.errorContext,
				operation: "cancel booking_reservations",
			});
		}

		if (existing.bookingStatus !== "reserved") {
			throw BadRequestError("Only active reservations can be cancelled", {
				user: user.errorContext,
				operation: "cancel booking_reservations",
			});
		}

		const now = new Date();
		await db.transaction(async (tx) => {
			await tx
				.update(bookingReservations)
				.set({
					bookingStatus: "cancelled",
					cancelledAt: now,
					refundedAt: now,
				})
				.where(eq(bookingReservations.id, id));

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
	): Promise<BookingReservationDetails | undefined> {
		const row = await db.query.bookingReservations.findFirst({
			where: and(eq(bookingReservations.id, id), ...baseConditions),
			with: {
				buyer: true,
				property: {
					extras: (fields) => getPropertyExtraFields(user, fields.id),
					with: {
						seller: true,
					},
				},
			},
		});

		return row ? mapReservationRow(row) : undefined;
	}

	override async search(
		filters: BookingReservationSearchFilter,
		user: AppUser,
		baseConditions: SqlQuery[] = [],
	): Promise<BookingReservationSearchResult> {
		const conditions: SqlQuery[] = [
			...baseConditions,
			this.buildTimeRangeCondition(bookingReservations.createdAt, filters.timeRange),
			filters.bookingStatus
				? eq(bookingReservations.bookingStatus, filters.bookingStatus)
				: undefined,
			filters.propertyId ? eq(bookingReservations.propertyId, filters.propertyId) : undefined,
		];

		const dbFilters = this.buildDbFilters(filters, conditions);

		const [rows, count] = await Promise.all([
			db.query.bookingReservations.findMany({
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
			db.$count(bookingReservations, dbFilters.where),
		]);

		const data = rows.map(mapReservationRow);
		const meta = this.getMeta(filters, count);
		return { data, meta };
	}
}

export const BookingReservationService = new _BookingReservationService();
