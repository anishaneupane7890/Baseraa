import {
	boolean,
	check,
	getBaseColumns,
	index,
	json,
	numeric,
	pgTable,
	text,
	timestamp,
	uniqueIndex,
	uuid,
	varchar,
} from "@orm/core";
import { sql } from "drizzle-orm";

import { user } from "./auth";
import { bookingStatusEnum, moderationStatusEnum } from "./enums";
import { properties } from "./properties";

/**
 * Stage 1 — Booking Reservation (`booking_reservations`).
 *
 * Created when a buyer pays only the **reservation fee** (`bookingPricePaid`) — not the
 * full property price — and proposes a meeting time (`proposedMeetingTime`) to inspect
 * or finalize terms with the seller.
 *
 * ### Cancellation & Refund Flow
 * - While `bookingStatus` is `"reserved"`, the property is held for this buyer (enforced
 *   by the partial unique index `uq_idx_booking_reservations_active_property`).
 * - If the buyer cancels midway, `bookingStatus` transitions to `"cancelled"`,
 *   `cancelledAt` is recorded, and the buyer receives a full refund of `bookingPricePaid`
 *   (tracked via `refundedAt`).
 * - Once the buyer pays the full property amount, `bookingStatus` transitions to `"booked"`
 *   and a corresponding {@link propertyBookings} row is created.
 */
export const bookingReservations = pgTable(
	"booking_reservations",
	{
		...getBaseColumns(),

		buyerId: uuid("buyer_id")
			.notNull()
			.references(() => user.id, { onDelete: "restrict" }),
		propertyId: uuid("property_id")
			.notNull()
			.references(() => properties.id, { onDelete: "restrict" }),

		proposedMeetingTime: timestamp("proposed_meeting_time", { withTimezone: true }).notNull(),
		bookingPricePaid: numeric("booking_price_paid", { precision: 15, scale: 2 }).notNull(),
		bookingStatus: bookingStatusEnum("booking_status").notNull().default("reserved"),

		cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
		refundedAt: timestamp("refunded_at", { withTimezone: true }),
	},
	(t) => [
		check("ck_booking_reservations_price_positive", sql`${t.bookingPricePaid} > 0`),
		check(
			"ck_booking_reservations_cancel_state",
			sql`(${t.bookingStatus} != 'cancelled' AND ${t.cancelledAt} IS NULL) OR (${t.bookingStatus} = 'cancelled' AND ${t.cancelledAt} IS NOT NULL)`,
		),
		uniqueIndex("uq_idx_booking_reservations_active_property")
			.on(t.propertyId)
			.where(sql`${t.bookingStatus} = 'reserved'`),
		index("idx_booking_reservations_buyer").on(t.buyerId, t.createdAt),
		index("idx_booking_reservations_property").on(t.propertyId, t.bookingStatus),
	],
);

export type BookingReservationDbInsert = typeof bookingReservations.$inferInsert;
export type BookingReservationDbSelect = typeof bookingReservations.$inferSelect;
export type BookingReservationDbUpdate = Partial<BookingReservationDbInsert>;

/**
 * Stage 2 — Full Property Booking (`property_bookings`).
 *
 * Created when a buyer has paid the **full property amount** (`amountPaid`) into Baseraa's
 * escrow account (either upgrading an existing {@link bookingReservations} entry via
 * `reservationId`, or paying the full amount directly).
 *
 * ### Escrow Hold
 * - Funds remain held by Baseraa and are **not** released to the seller until an
 *   {@link ownershipTransfers} record confirms that both the seller and the buyer have
 *   verified property ownership transfer.
 */
export const propertyBookings = pgTable(
	"property_bookings",
	{
		...getBaseColumns(),

		buyerId: uuid("buyer_id")
			.notNull()
			.references(() => user.id, { onDelete: "restrict" }),
		propertyId: uuid("property_id")
			.notNull()
			.references(() => properties.id, { onDelete: "restrict" }),
		reservationId: uuid("reservation_id").references(() => bookingReservations.id, {
			onDelete: "set null",
		}),

		amountPaid: numeric("amount_paid", { precision: 15, scale: 2 }).notNull(),
		paymentReference: varchar("payment_reference", { length: 120 }),

		cancelRequested: boolean("cancel_requested").notNull().default(false),
		cancelRequestedAt: timestamp("cancel_requested_at", { withTimezone: true }),
		cancelReason: text("cancel_reason"),
		cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
	},
	(t) => [
		check("ck_property_bookings_amount_positive", sql`${t.amountPaid} > 0`),
		uniqueIndex("uq_idx_property_bookings_property")
			.on(t.propertyId)
			.where(sql`${t.cancelledAt} IS NULL`),
		index("idx_property_bookings_buyer").on(t.buyerId, t.createdAt),
		index("idx_property_bookings_reservation").on(t.reservationId),
	],
);

export type PropertyBookingDbInsert = typeof propertyBookings.$inferInsert;
export type PropertyBookingDbSelect = typeof propertyBookings.$inferSelect;
export type PropertyBookingDbUpdate = Partial<PropertyBookingDbInsert>;

/**
 * Stage 3 — Ownership Transfer & Payout Release (`ownership_transfers`).
 *
 * Linked 1:1 with {@link propertyBookings} (`bookingId` unique FK). Tracks dual-party
 * verification of property ownership transfer before Baseraa releases escrowed funds:
 *
 * 1. **Seller Verification**: The seller marks `sellerVerified = true`, attaches optional
 *    proof document keys (`sellerProofImages`) and `sellerNote`, recording `sellerVerifiedAt`.
 * 2. **Buyer Verification**: The buyer confirms receipt of ownership by marking
 *    `buyerVerified = true` (with optional `buyerNote`), recording `buyerVerifiedAt`.
 * 3. **Payout Release**: Only when **both** `sellerVerified` and `buyerVerified` are `true`
 *    (enforced by `ck_ownership_transfers_payout_requires_both`) can an admin mark
 *    `payoutReleased = true`, recording `payoutReleasedAt`, `payoutReleasedBy`, and
 *    `payoutReference`.
 */
export const ownershipTransfers = pgTable(
	"ownership_transfers",
	{
		...getBaseColumns(),

		bookingId: uuid("booking_id")
			.notNull()
			.unique()
			.references(() => propertyBookings.id, { onDelete: "restrict" }),

		sellerVerified: boolean("seller_verified").notNull().default(false),
		sellerVerifiedAt: timestamp("seller_verified_at", { withTimezone: true }),
		sellerProofImages: json("seller_proof_images").$type<string[]>().notNull().default([]),
		sellerNote: text("seller_note"),

		adminStatus: moderationStatusEnum("admin_status").notNull().default("pending"),
		adminReviewedAt: timestamp("admin_reviewed_at", { withTimezone: true }),
		adminReviewedBy: uuid("admin_reviewed_by").references(() => user.id, {
			onDelete: "set null",
		}),
		adminNote: text("admin_note"),

		buyerVerified: boolean("buyer_verified").notNull().default(false),
		buyerVerifiedAt: timestamp("buyer_verified_at", { withTimezone: true }),
		buyerNote: text("buyer_note"),

		payoutReleased: boolean("payout_released").notNull().default(false),
		payoutReleasedAt: timestamp("payout_released_at", { withTimezone: true }),
		payoutReleasedBy: uuid("payout_released_by").references(() => user.id, {
			onDelete: "set null",
		}),
		payoutReference: varchar("payout_reference", { length: 120 }),
	},
	(t) => [
		check(
			"ck_ownership_transfers_seller_audit",
			sql`(${t.sellerVerified} = false) OR (${t.sellerVerifiedAt} IS NOT NULL)`,
		),
		check(
			"ck_ownership_transfers_admin_audit",
			sql`(${t.adminStatus} = 'pending') OR (${t.adminReviewedAt} IS NOT NULL AND ${t.adminReviewedBy} IS NOT NULL)`,
		),
		check(
			"ck_ownership_transfers_buyer_audit",
			sql`(${t.buyerVerified} = false) OR (${t.buyerVerifiedAt} IS NOT NULL)`,
		),
		check(
			"ck_ownership_transfers_payout_requires_both",
			sql`(${t.payoutReleased} = false) OR (${t.sellerVerified} = true AND ${t.adminStatus} = 'approved' AND ${t.buyerVerified} = true AND ${t.payoutReleasedAt} IS NOT NULL AND ${t.payoutReleasedBy} IS NOT NULL)`,
		),
		index("idx_ownership_transfers_admin_status").on(t.adminStatus, t.createdAt),
		index("idx_ownership_transfers_payout_status").on(t.payoutReleased, t.createdAt),
	],
);

export type OwnershipTransferDbInsert = typeof ownershipTransfers.$inferInsert;
export type OwnershipTransferDbSelect = typeof ownershipTransfers.$inferSelect;
export type OwnershipTransferDbUpdate = Partial<OwnershipTransferDbInsert>;
