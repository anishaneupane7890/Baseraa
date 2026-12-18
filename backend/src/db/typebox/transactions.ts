import { t, type Static } from "elysia";
import {
  AppointmentStatusSchema,
  DownPaymentModeSchema,
  EscrowDealStatusSchema,
  EscrowTransferStatusSchema,
  SellerDecisionStatusSchema,
} from "./enums";
import {
  CurrencyCodeSchema,
  DateStringSchema,
  NonEmptyTextSchema,
  NullableTimestampSchema,
  PercentageRateSchema,
  TimeStringSchema,
  TimestampSchema,
  UuidSchema,
  makeInsertSchema,
  makeUpdateSchema,
  numericStringSchema,
  smallintSchema,
  varcharSchema,
} from "./shared";

export const AppointmentSelectSchema = t.Object({
  id: UuidSchema,
  propertyId: UuidSchema,
  buyerId: UuidSchema,
  requesterName: varcharSchema(120),
  requesterContact: varcharSchema(255),
  preferredDate: DateStringSchema,
  slotStart: TimeStringSchema,
  slotEnd: TimeStringSchema,
  note: t.Nullable(t.String()),
  status: AppointmentStatusSchema,
  decidedAt: NullableTimestampSchema,
  createdAt: TimestampSchema,
  updatedAt: TimestampSchema,
});

export const AppointmentInsertSchema = makeInsertSchema(
  AppointmentSelectSchema,
  ["id", "note", "status", "decidedAt", "createdAt", "updatedAt"],
);

export const AppointmentUpdateSchema = makeUpdateSchema(
  AppointmentSelectSchema,
  ["id", "propertyId", "buyerId", "createdAt"],
);

export type AppointmentSelect = Static<typeof AppointmentSelectSchema>;
export type AppointmentInsert = Static<typeof AppointmentInsertSchema>;
export type AppointmentUpdate = Static<typeof AppointmentUpdateSchema>;

export const BookingReservationSelectSchema = t.Object({
  id: UuidSchema,
  referenceCode: varcharSchema(24),
  propertyId: UuidSchema,
  buyerId: UuidSchema,
  verifiedBy: t.Nullable(UuidSchema),
  currencyCode: CurrencyCodeSchema,
  totalPriceAmount: numericStringSchema(15, 2, { positive: true }),
  feeAmount: numericStringSchema(15, 2, { positive: true }),
  remainingAmount: numericStringSchema(15, 2),
  dealStatus: EscrowDealStatusSchema,
  transferStatus: EscrowTransferStatusSchema,
  verifiedAt: NullableTimestampSchema,
  sellerStatus: SellerDecisionStatusSchema,
  sellerDecidedAt: NullableTimestampSchema,
  ultimatumDeadlineAt: NullableTimestampSchema,
  fullPaymentReference: t.Nullable(varcharSchema(64, 0)),
  fullPaymentStatus: t.Nullable(EscrowTransferStatusSchema),
  fullPaymentSubmittedAt: NullableTimestampSchema,
  fullPaymentVerifiedBy: t.Nullable(UuidSchema),
  fullPaymentVerifiedAt: NullableTimestampSchema,
  sellerTransferConfirmedAt: NullableTimestampSchema,
  sellerTransferNote: t.Nullable(NonEmptyTextSchema),
  payoutReference: t.Nullable(varcharSchema(64, 0)),
  payoutReleasedBy: t.Nullable(UuidSchema),
  payoutReleasedAt: NullableTimestampSchema,
  expiredAt: NullableTimestampSchema,
  createdAt: TimestampSchema,
  updatedAt: TimestampSchema,
});

export const BookingReservationInsertSchema = makeInsertSchema(
  BookingReservationSelectSchema,
  [
    "id",
    "verifiedBy",
    "dealStatus",
    "transferStatus",
    "verifiedAt",
    "sellerStatus",
    "sellerDecidedAt",
    "ultimatumDeadlineAt",
    "fullPaymentReference",
    "fullPaymentStatus",
    "fullPaymentSubmittedAt",
    "fullPaymentVerifiedBy",
    "fullPaymentVerifiedAt",
    "sellerTransferConfirmedAt",
    "sellerTransferNote",
    "payoutReference",
    "payoutReleasedBy",
    "payoutReleasedAt",
    "expiredAt",
    "createdAt",
    "updatedAt",
  ],
);

export const BookingReservationUpdateSchema = makeUpdateSchema(
  BookingReservationSelectSchema,
  ["id", "propertyId", "buyerId", "createdAt"],
);

export type BookingReservationSelect = Static<
  typeof BookingReservationSelectSchema
>;
export type BookingReservationInsert = Static<
  typeof BookingReservationInsertSchema
>;
export type BookingReservationUpdate = Static<
  typeof BookingReservationUpdateSchema
>;

export const SavedMortgageAnalysisSelectSchema = t.Object({
  id: UuidSchema,
  buyerId: UuidSchema,
  propertyId: t.Nullable(UuidSchema),
  label: t.Nullable(varcharSchema(120, 0)),
  currencyCode: CurrencyCodeSchema,
  propertyPrice: numericStringSchema(15, 2, { positive: true }),
  downPaymentMode: DownPaymentModeSchema,
  downPaymentValue: numericStringSchema(15, 2),
  annualInterestRate: PercentageRateSchema,
  loanTenureYears: smallintSchema({ minimum: 1, maximum: 50 }),
  createdAt: TimestampSchema,
  updatedAt: TimestampSchema,
});

export const SavedMortgageAnalysisInsertSchema = makeInsertSchema(
  SavedMortgageAnalysisSelectSchema,
  [
    "id",
    "propertyId",
    "label",
    "currencyCode",
    "downPaymentMode",
    "createdAt",
    "updatedAt",
  ],
);

export const SavedMortgageAnalysisUpdateSchema = makeUpdateSchema(
  SavedMortgageAnalysisSelectSchema,
  ["id", "buyerId", "createdAt"],
);

export type SavedMortgageAnalysisSelect = Static<
  typeof SavedMortgageAnalysisSelectSchema
>;
export type SavedMortgageAnalysisInsert = Static<
  typeof SavedMortgageAnalysisInsertSchema
>;
export type SavedMortgageAnalysisUpdate = Static<
  typeof SavedMortgageAnalysisUpdateSchema
>;
