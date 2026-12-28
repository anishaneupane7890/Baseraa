import { ownershipTransfers, properties, propertyBookings } from "@database/tables";
import { db } from "@orm/client";
import { ilike } from "@orm/core";
import {
	ownershipTransferSearchFilterSchema,
	type AdminPayoutReleaseBody,
	type AdminTransferReviewBody,
	type BuyerTransferApprovalBody,
	type OwnershipTransfer,
	type OwnershipTransferDetails,
	type OwnershipTransferInsertBody,
	type OwnershipTransferSearchFilter,
	type OwnershipTransferSearchFilterTSchema,
	type OwnershipTransferSearchResult,
	type OwnershipTransferUpdateBody,
} from "@schemas/ownership_transfer_models";
import type { InferOrderByMap, InferSearchFieldMap } from "@schemas/search_filters";
import { and, eq } from "drizzle-orm";
import type { ContentType } from "elysia/types";

import type { AppUser, AuthUser } from "@/auth/user_class";
import { BadRequestError, ForbiddenError, NotFoundError } from "@/error_handler";

import { BaseService, type BaseTable, type InsertPrepare, type SqlQuery } from "../base_service";
import { getPropertyExtraFields } from "../properties/service";
import { mapBookingRow } from "../property_bookings/service";

type RawBooking = Parameters<typeof mapBookingRow>[0];

function mapTransferRow<T extends { booking: RawBooking }>(row: T) {
	return {
		...row,
		booking: mapBookingRow(row.booking),
	};
}

class _OwnershipTransferService extends BaseService<
	OwnershipTransferInsertBody,
	OwnershipTransferUpdateBody,
	OwnershipTransfer,
	OwnershipTransferDetails,
	OwnershipTransferSearchResult,
	OwnershipTransferSearchFilterTSchema,
	OwnershipTransferSearchFilter
> {
	constructor() {
		super("ownership_transfers", ownershipTransferSearchFilterSchema);
	}

	override get table(): BaseTable {
		return ownershipTransfers;
	}

	override get bodyParseMethod(): ContentType {
		return "multipart/form-data";
	}

	override getSearchMap(
		query: string,
	): InferSearchFieldMap<OwnershipTransferSearchFilterTSchema> {
		return {
			payoutReference: ilike(ownershipTransfers.payoutReference, query),
		};
	}

	override get orderFieldMap(): InferOrderByMap<OwnershipTransferSearchFilterTSchema> {
		return {
			created_at: ownershipTransfers.createdAt,
			payout_released_at: ownershipTransfers.payoutReleasedAt,
		};
	}

	override async insertImpl(
		data: InsertPrepare<OwnershipTransferInsertBody>,
		user: AuthUser,
	): Promise<void> {
		const booking = await db.query.propertyBookings.findFirst({
			where: eq(propertyBookings.id, data.bookingId),
			with: {
				property: true,
			},
		});

		if (!booking) {
			throw NotFoundError("Property booking not found", {
				user: user.errorContext,
				operation: "insert ownership_transfers",
			});
		}

		if (booking.cancelledAt) {
			throw BadRequestError("Cannot transfer ownership for a cancelled booking", {
				user: user.errorContext,
				operation: "insert ownership_transfers",
			});
		}

		if (booking.property.sellerId !== user.id && !user.isAdmin()) {
			throw ForbiddenError("Only the property seller can submit a transfer application", {
				user: user.errorContext,
				operation: "insert ownership_transfers",
			});
		}

		const sellerProofImages = data.sellerProofImages
			? await this.saveAllFiles(data.sellerProofImages, user)
			: [];

		await db.insert(ownershipTransfers).values({
			id: data.id,
			createdAt: data.createdAt,
			updatedAt: data.updatedAt,
			bookingId: data.bookingId,
			sellerVerified: true,
			sellerVerifiedAt: new Date(),
			sellerProofImages,
			sellerNote: data.sellerNote ?? null,
		});
	}

	override async updateImpl(
		id: string,
		data: OwnershipTransferUpdateBody,
		user: AuthUser,
	): Promise<void> {
		user.ensureAdmin({ operation: "update ownership_transfers" });
		const existing = await this.selectById(id, user);

		const newImages = data.sellerProofImages
			? await this.saveAllFiles(data.sellerProofImages, user)
			: undefined;

		await db
			.update(ownershipTransfers)
			.set({
				...(data.sellerVerified != null
					? {
							sellerVerified: data.sellerVerified,
							sellerVerifiedAt: data.sellerVerified ? new Date() : null,
						}
					: {}),
				...(newImages !== undefined ? { sellerProofImages: newImages } : {}),
				...(data.sellerNote !== undefined ? { sellerNote: data.sellerNote } : {}),
				...(data.buyerVerified != null
					? {
							buyerVerified: data.buyerVerified,
							buyerVerifiedAt: data.buyerVerified ? new Date() : null,
						}
					: {}),
				...(data.buyerNote !== undefined ? { buyerNote: data.buyerNote } : {}),
				...(data.payoutReference !== undefined
					? { payoutReference: data.payoutReference }
					: {}),
			})
			.where(eq(ownershipTransfers.id, id));

		if (newImages && existing.sellerProofImages.length > 0) {
			await this.deleteAllFiles(existing.sellerProofImages, user);
		}
	}

	override async deleteImpl(id: string, user: AuthUser): Promise<void> {
		user.ensureAdmin({ operation: "delete ownership_transfers" });
		const existing = await this.selectById(id, user);

		await db.delete(ownershipTransfers).where(eq(ownershipTransfers.id, id));

		if (existing.sellerProofImages.length > 0) {
			await this.deleteAllFiles(existing.sellerProofImages, user);
		}
	}

	async reviewByAdmin(
		id: string,
		body: AdminTransferReviewBody,
		user: AppUser,
	): Promise<OwnershipTransferDetails> {
		user.ensureAdmin({ operation: "reviewByAdmin ownership_transfers" });
		const existing = await this.selectById(id, user);

		if (!existing.sellerVerified) {
			throw BadRequestError("Seller must verify ownership transfer first", {
				user: user.errorContext,
				operation: "reviewByAdmin ownership_transfers",
			});
		}

		if (existing.adminStatus !== "pending") {
			throw BadRequestError("Ownership transfer has already been reviewed by admin", {
				user: user.errorContext,
				operation: "reviewByAdmin ownership_transfers",
			});
		}

		await db
			.update(ownershipTransfers)
			.set({
				adminStatus: body.status,
				adminReviewedAt: new Date(),
				adminReviewedBy: user.id,
				adminNote: body.note ?? null,
			})
			.where(eq(ownershipTransfers.id, id));

		return await this.selectById(id, user);
	}

	async approveByBuyer(
		id: string,
		body: BuyerTransferApprovalBody,
		user: AppUser,
	): Promise<OwnershipTransferDetails> {
		user.ensureLoggedIn();
		const existing = await this.selectById(id, user);

		if (existing.booking.buyerId !== user.id && !user.isAdmin()) {
			throw ForbiddenError("Only the buyer can approve this ownership transfer", {
				user: user.errorContext,
				operation: "approveByBuyer ownership_transfers",
			});
		}

		if (!existing.sellerVerified) {
			throw BadRequestError("Seller must verify ownership transfer first", {
				user: user.errorContext,
				operation: "approveByBuyer ownership_transfers",
			});
		}

		if (existing.adminStatus !== "approved") {
			throw BadRequestError(
				"Admin must approve ownership transfer proof before buyer can approve",
				{
					user: user.errorContext,
					operation: "approveByBuyer ownership_transfers",
				},
			);
		}

		if (existing.buyerVerified) {
			throw BadRequestError("Ownership transfer is already verified by buyer", {
				user: user.errorContext,
				operation: "approveByBuyer ownership_transfers",
			});
		}

		await db.transaction(async (tx) => {
			await tx
				.update(ownershipTransfers)
				.set({
					buyerVerified: true,
					buyerVerifiedAt: new Date(),
					buyerNote: body.note ?? null,
				})
				.where(eq(ownershipTransfers.id, id));

			await tx
				.update(properties)
				.set({ status: "sold" })
				.where(eq(properties.id, existing.booking.propertyId));
		});

		return await this.selectById(id, user);
	}

	async releasePayout(
		id: string,
		body: AdminPayoutReleaseBody,
		user: AppUser,
	): Promise<OwnershipTransferDetails> {
		user.ensureAdmin({ operation: "releasePayout ownership_transfers" });
		const existing = await this.selectById(id, user);

		if (
			!existing.sellerVerified ||
			existing.adminStatus !== "approved" ||
			!existing.buyerVerified
		) {
			throw BadRequestError(
				"Seller verification, admin approval, and buyer verification are required before payout release",
				{
					user: user.errorContext,
					operation: "releasePayout ownership_transfers",
				},
			);
		}

		if (existing.payoutReleased) {
			throw BadRequestError("Payout has already been released", {
				user: user.errorContext,
				operation: "releasePayout ownership_transfers",
			});
		}

		await db.transaction(async (tx) => {
			await tx
				.update(ownershipTransfers)
				.set({
					payoutReleased: true,
					payoutReleasedAt: new Date(),
					payoutReleasedBy: user.id,
					payoutReference: body.payoutReference,
				})
				.where(eq(ownershipTransfers.id, id));

			await tx
				.update(properties)
				.set({ status: "sold" })
				.where(eq(properties.id, existing.booking.propertyId));
		});

		return await this.selectById(id, user);
	}

	override async selectByIdImpl(
		id: string,
		user: AppUser,
		baseConditions: SqlQuery[] = [],
	): Promise<OwnershipTransferDetails | undefined> {
		const row = await db.query.ownershipTransfers.findFirst({
			where: and(eq(ownershipTransfers.id, id), ...baseConditions),
			with: {
				adminReviewer: true,
				payoutReleaser: true,
				booking: {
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

		return row ? mapTransferRow(row) : undefined;
	}

	override async search(
		filters: OwnershipTransferSearchFilter,
		user: AppUser,
		baseConditions: SqlQuery[] = [],
	): Promise<OwnershipTransferSearchResult> {
		const conditions: SqlQuery[] = [
			...baseConditions,
			this.buildTimeRangeCondition(ownershipTransfers.createdAt, filters.timeRange),
			filters.sellerVerified != null
				? eq(ownershipTransfers.sellerVerified, filters.sellerVerified)
				: undefined,
			filters.adminStatus != null
				? eq(ownershipTransfers.adminStatus, filters.adminStatus)
				: undefined,
			filters.buyerVerified != null
				? eq(ownershipTransfers.buyerVerified, filters.buyerVerified)
				: undefined,
			filters.payoutReleased != null
				? eq(ownershipTransfers.payoutReleased, filters.payoutReleased)
				: undefined,
		];

		const dbFilters = this.buildDbFilters(filters, conditions);

		const [rows, count] = await Promise.all([
			db.query.ownershipTransfers.findMany({
				...dbFilters,
				with: {
					adminReviewer: true,
					payoutReleaser: true,
					booking: {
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
			}),
			db.$count(ownershipTransfers, dbFilters.where),
		]);

		const data = rows.map(mapTransferRow);
		const meta = this.getMeta(filters, count);
		return { data, meta };
	}
}

export const OwnershipTransferService = new _OwnershipTransferService();
