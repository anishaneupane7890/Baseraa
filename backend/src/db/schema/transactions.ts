import { sql } from "drizzle-orm";
import {
  char,
  check,
  date,
  foreignKey,
  index,
  numeric,
  pgTable,
  primaryKey,
  smallint,
  text,
  time,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import {
  appointmentStatusEnum,
  downPaymentModeEnum,
  escrowDealStatusEnum,
  escrowTransferStatusEnum,
  sellerDecisionStatusEnum,
} from "./enums";
import { properties } from "./properties";
import { users } from "./users";

export const appointments = pgTable(
  "appointments",
  {
    id: uuid("id")
      .notNull()
      .default(sql`uuidv7()`),
    propertyId: uuid("property_id").notNull(),
    buyerId: uuid("buyer_id").notNull(),
    requesterName: varchar("requester_name", { length: 120 }).notNull(),
    requesterContact: varchar("requester_contact", { length: 255 }).notNull(),
    preferredDate: date("preferred_date", { mode: "string" }).notNull(),
    slotStart: time("slot_start").notNull(),
    slotEnd: time("slot_end").notNull(),
    note: text("note"),
    status: appointmentStatusEnum("status").notNull().default("pending"),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    primaryKey({ name: "pk_appointments", columns: [t.id] }),
    foreignKey({
      name: "fk_appointments_property",
      columns: [t.propertyId],
      foreignColumns: [properties.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "fk_appointments_buyer",
      columns: [t.buyerId],
      foreignColumns: [users.id],
    }).onDelete("restrict"),
    check("ck_appointments_slot_order", sql`${t.slotEnd} > ${t.slotStart}`),
    uniqueIndex("uq_idx_appointments_active_slot")
      .on(t.propertyId, t.buyerId, t.preferredDate, t.slotStart)
      .where(sql`${t.status} IN ('pending', 'approved')`),
    index("idx_appointments_buyer").on(
      t.buyerId,
      t.preferredDate.desc(),
      t.slotStart.desc(),
    ),
    index("idx_appointments_property_status").on(
      t.propertyId,
      t.status,
      t.preferredDate.asc(),
    ),
  ],
);

export const bookingReservations = pgTable(
  "booking_reservations",
  {
    id: uuid("id")
      .notNull()
      .default(sql`uuidv7()`),
    referenceCode: varchar("reference_code", { length: 24 }).notNull(),
    propertyId: uuid("property_id").notNull(),
    buyerId: uuid("buyer_id").notNull(),
    verifiedBy: uuid("verified_by"),
    currencyCode: char("currency_code", { length: 3 }).notNull(),
    totalPriceAmount: numeric("total_price_amount", {
      precision: 15,
      scale: 2,
    }).notNull(),
    feeAmount: numeric("fee_amount", { precision: 15, scale: 2 }).notNull(),
    remainingAmount: numeric("remaining_amount", {
      precision: 15,
      scale: 2,
    }).notNull(),
    dealStatus: escrowDealStatusEnum("deal_status")
      .notNull()
      .default("active"),
    transferStatus: escrowTransferStatusEnum("transfer_status")
      .notNull()
      .default("pending"),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    sellerStatus: sellerDecisionStatusEnum("seller_status")
      .notNull()
      .default("pending"),
    sellerDecidedAt: timestamp("seller_decided_at", { withTimezone: true }),
    ultimatumDeadlineAt: timestamp("ultimatum_deadline_at", {
      withTimezone: true,
    }),
    fullPaymentReference: varchar("full_payment_reference", { length: 64 }),
    fullPaymentStatus: escrowTransferStatusEnum("full_payment_status"),
    fullPaymentSubmittedAt: timestamp("full_payment_submitted_at", {
      withTimezone: true,
    }),
    fullPaymentVerifiedBy: uuid("full_payment_verified_by"),
    fullPaymentVerifiedAt: timestamp("full_payment_verified_at", {
      withTimezone: true,
    }),
    sellerTransferConfirmedAt: timestamp("seller_transfer_confirmed_at", {
      withTimezone: true,
    }),
    sellerTransferNote: text("seller_transfer_note"),
    payoutReference: varchar("payout_reference", { length: 64 }),
    payoutReleasedBy: uuid("payout_released_by"),
    payoutReleasedAt: timestamp("payout_released_at", { withTimezone: true }),
    expiredAt: timestamp("expired_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    primaryKey({ name: "pk_booking_reservations", columns: [t.id] }),
    foreignKey({
      name: "fk_bookings_property",
      columns: [t.propertyId],
      foreignColumns: [properties.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "fk_bookings_buyer",
      columns: [t.buyerId],
      foreignColumns: [users.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "fk_bookings_verifier",
      columns: [t.verifiedBy],
      foreignColumns: [users.id],
    }).onDelete("set null"),
    foreignKey({
      name: "fk_bookings_full_payment_verifier",
      columns: [t.fullPaymentVerifiedBy],
      foreignColumns: [users.id],
    }).onDelete("set null"),
    foreignKey({
      name: "fk_bookings_payout_releaser",
      columns: [t.payoutReleasedBy],
      foreignColumns: [users.id],
    }).onDelete("set null"),
    unique("uq_bookings_reference_code").on(t.referenceCode),
    check(
      "ck_bookings_amounts",
      sql`${t.feeAmount} > 0 AND ${t.totalPriceAmount} >= ${t.feeAmount} AND ${t.remainingAmount} = (${t.totalPriceAmount} - ${t.feeAmount}) AND ${t.currencyCode} ~ '^[A-Z]{3}$'`,
    ),
    check(
      "ck_bookings_verified_audit",
      sql`(${t.transferStatus} != 'verified') OR (${t.verifiedBy} IS NOT NULL AND ${t.verifiedAt} IS NOT NULL)`,
    ),
    check(
      "ck_bookings_seller_ultimatum",
      sql`(${t.sellerStatus} != 'approved') OR (${t.sellerDecidedAt} IS NOT NULL AND ${t.ultimatumDeadlineAt} IS NOT NULL AND ${t.ultimatumDeadlineAt} > ${t.sellerDecidedAt})`,
    ),
    check(
      "ck_bookings_full_payment_audit",
      sql`(${t.fullPaymentStatus} IS NULL AND ${t.fullPaymentSubmittedAt} IS NULL) OR (${t.fullPaymentStatus} IS NOT NULL AND ${t.fullPaymentSubmittedAt} IS NOT NULL AND ${t.fullPaymentReference} IS NOT NULL)`,
    ),
    check(
      "ck_bookings_full_payment_verified_audit",
      sql`(${t.fullPaymentStatus} IS DISTINCT FROM 'verified') OR (${t.fullPaymentVerifiedBy} IS NOT NULL AND ${t.fullPaymentVerifiedAt} IS NOT NULL)`,
    ),
    check(
      "ck_bookings_transfer_requires_full_payment",
      sql`(${t.sellerTransferConfirmedAt} IS NULL) OR (${t.fullPaymentStatus} = 'verified')`,
    ),
    check(
      "ck_bookings_payout_requires_transfer",
      sql`(${t.payoutReleasedAt} IS NULL AND ${t.payoutReleasedBy} IS NULL) OR (${t.payoutReleasedAt} IS NOT NULL AND ${t.payoutReleasedBy} IS NOT NULL AND ${t.payoutReference} IS NOT NULL AND ${t.sellerTransferConfirmedAt} IS NOT NULL AND ${t.dealStatus} = 'completed')`,
    ),
    uniqueIndex("uq_idx_bookings_active_property_hold")
      .on(t.propertyId)
      .where(
        sql`${t.dealStatus} IN ('active', 'completed') AND ${t.transferStatus} = 'verified' AND ${t.sellerStatus} IN ('pending', 'approved')`,
      ),
    uniqueIndex("uq_idx_bookings_open_buyer_property")
      .on(t.buyerId, t.propertyId)
      .where(
        sql`${t.dealStatus} = 'active' AND ${t.transferStatus} IN ('pending', 'verified') AND ${t.sellerStatus} != 'rejected'`,
      ),
    index("idx_bookings_buyer").on(t.buyerId, t.createdAt.desc()),
    index("idx_bookings_property_seller").on(
      t.propertyId,
      t.sellerStatus,
      t.createdAt.desc(),
    ),
    index("idx_bookings_admin_ledger").on(
      t.transferStatus,
      t.createdAt.desc(),
    ),
    index("idx_bookings_ultimatum_expiry")
      .on(t.ultimatumDeadlineAt)
      .where(
        sql`${t.dealStatus} = 'active' AND ${t.sellerStatus} = 'approved' AND (${t.fullPaymentStatus} IS NULL OR ${t.fullPaymentStatus} = 'failed')`,
      ),
    index("idx_bookings_deal_status").on(t.dealStatus, t.createdAt.desc()),
  ],
);

export const savedMortgageAnalyses = pgTable(
  "saved_mortgage_analyses",
  {
    id: uuid("id")
      .notNull()
      .default(sql`uuidv7()`),
    buyerId: uuid("buyer_id").notNull(),
    propertyId: uuid("property_id"),
    label: varchar("label", { length: 120 }),
    currencyCode: char("currency_code", { length: 3 })
      .notNull()
      .default("NPR"),
    propertyPrice: numeric("property_price", {
      precision: 15,
      scale: 2,
    }).notNull(),
    downPaymentMode: downPaymentModeEnum("down_payment_mode")
      .notNull()
      .default("percent"),
    downPaymentValue: numeric("down_payment_value", {
      precision: 15,
      scale: 2,
    }).notNull(),
    annualInterestRate: numeric("annual_interest_rate", {
      precision: 5,
      scale: 2,
    }).notNull(),
    loanTenureYears: smallint("loan_tenure_years").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    primaryKey({ name: "pk_saved_mortgage_analyses", columns: [t.id] }),
    foreignKey({
      name: "fk_mortgage_buyer",
      columns: [t.buyerId],
      foreignColumns: [users.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_mortgage_property",
      columns: [t.propertyId],
      foreignColumns: [properties.id],
    }).onDelete("set null"),
    check(
      "ck_mortgage_price",
      sql`${t.propertyPrice} > 0 AND ${t.currencyCode} ~ '^[A-Z]{3}$'`,
    ),
    check(
      "ck_mortgage_down_payment",
      sql`(${t.downPaymentMode} = 'percent' AND ${t.downPaymentValue} > 0 AND ${t.downPaymentValue} < 100) OR (${t.downPaymentMode} = 'amount' AND ${t.downPaymentValue} >= 0 AND ${t.downPaymentValue} < ${t.propertyPrice})`,
    ),
    check(
      "ck_mortgage_rate_tenure",
      sql`${t.annualInterestRate} >= 0 AND ${t.annualInterestRate} <= 100 AND ${t.loanTenureYears} BETWEEN 1 AND 50`,
    ),
    index("idx_mortgage_buyer_recent").on(t.buyerId, t.createdAt.desc()),
    index("idx_mortgage_property")
      .on(t.propertyId)
      .where(sql`${t.propertyId} IS NOT NULL`),
  ],
);
