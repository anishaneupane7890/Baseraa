import { t, type Static } from "elysia";
import {
  AppointmentSelectSchema,
  AvailabilityStatusSchema,
  BookingReservationSelectSchema,
  CurrencyCodeSchema,
  DownPaymentModeSchema,
  ListingTypeSchema,
  PropertyMediaSelectSchema,
  PropertySelectSchema,
  SavedMortgageAnalysisSelectSchema,
  TimestampSchema,
  UuidSchema,
} from "../../db/typebox";
import {
  DecideAppointmentInputSchema,
  ListAppointmentsFilterSchema,
  ScheduleAppointmentInputSchema,
} from "../../services/appointments.service";
import {
  ConfirmTransferInputSchema,
  CreateBookingInputSchema,
  ListEscrowFilterSchema,
  ReleasePayoutInputSchema,
  SellerDecideBookingInputSchema,
  SubmitFullPaymentInputSchema,
  VerifyTransferInputSchema,
} from "../../services/escrow.service";
import {
  MortgageQuoteInputSchema,
  SaveMortgageAnalysisInputSchema,
  UpdateMortgageAnalysisInputSchema,
} from "../../services/mortgage.service";
import {
  Money2DecimalStringSchema,
  PaginatedResponseSchema,
} from "./common.schemas";
import { OwnerSummarySchema } from "./properties-media.schemas";

export {
  ConfirmTransferInputSchema,
  CreateBookingInputSchema,
  DecideAppointmentInputSchema,
  ListAppointmentsFilterSchema,
  ListEscrowFilterSchema,
  MortgageQuoteInputSchema,
  ReleasePayoutInputSchema,
  SaveMortgageAnalysisInputSchema,
  ScheduleAppointmentInputSchema,
  SellerDecideBookingInputSchema,
  SubmitFullPaymentInputSchema,
  UpdateMortgageAnalysisInputSchema,
  VerifyTransferInputSchema,
};

export const AccountSummarySchema = t.Object({
  id: UuidSchema,
  accountCode: t.String(),
  fullName: t.String(),
});

// --- Wishlists ---

export const WishlistedPropertyItemSchema = t.Object({
  savedAt: TimestampSchema,
  property: PropertySelectSchema,
  primaryMedia: t.Nullable(PropertyMediaSelectSchema),
  ownerSummary: OwnerSummarySchema,
});
export type WishlistedPropertyItemResponse = Static<
  typeof WishlistedPropertyItemSchema
>;

export const PaginatedWishlistResponseSchema = PaginatedResponseSchema(
  WishlistedPropertyItemSchema,
);

export const WishlistStrictSavedResponseSchema = t.Object({
  saved: t.Literal(true),
});

export const WishlistToggleResponseSchema = t.Object({
  saved: t.Boolean(),
});

export const WishlistRemoveResponseSchema = t.Object({
  removed: t.Boolean(),
});

export const WishlistStatusResponseSchema = t.Object({
  propertyId: UuidSchema,
  saved: t.Boolean(),
});

// --- Appointments ---

export const AppointmentPropertySummarySchema = t.Object({
  id: UuidSchema,
  listingCode: t.String(),
  slug: t.String(),
  title: t.String(),
  city: t.String(),
  locality: t.String(),
  sellerId: UuidSchema,
});

export const AppointmentWithPropertySchema = t.Object({
  appointment: AppointmentSelectSchema,
  property: AppointmentPropertySummarySchema,
  buyerSummary: AccountSummarySchema,
});
export type AppointmentWithPropertyResponse = Static<
  typeof AppointmentWithPropertySchema
>;

export const PaginatedAppointmentsResponseSchema = PaginatedResponseSchema(
  AppointmentWithPropertySchema,
);

// --- Escrow ---

export const EscrowPropertySummarySchema = t.Object({
  id: UuidSchema,
  listingCode: t.String(),
  slug: t.String(),
  title: t.String(),
  listingType: ListingTypeSchema,
  availabilityStatus: AvailabilityStatusSchema,
  sellerId: UuidSchema,
});

export const EscrowReservationSummarySchema = t.Object({
  reservation: BookingReservationSelectSchema,
  property: EscrowPropertySummarySchema,
  buyer: AccountSummarySchema,
  seller: AccountSummarySchema,
});
export type EscrowReservationSummaryResponse = Static<
  typeof EscrowReservationSummarySchema
>;

export const PaginatedEscrowSummaryResponseSchema = PaginatedResponseSchema(
  EscrowReservationSummarySchema,
);

export const SweepExpiredUltimatumsResponseSchema = t.Object({
  expiredCount: t.Integer({ minimum: 0 }),
  expiredIds: t.Array(UuidSchema),
});

// --- Mortgage ---

export const YearlyAmortizationRowSchema = t.Object({
  year: t.Integer({ minimum: 1 }),
  principalPaid: Money2DecimalStringSchema,
  interestPaid: Money2DecimalStringSchema,
  endingBalance: Money2DecimalStringSchema,
});

export const MortgageQuoteResponseSchema = t.Object({
  currencyCode: CurrencyCodeSchema,
  propertyPrice: Money2DecimalStringSchema,
  downPaymentMode: DownPaymentModeSchema,
  downPaymentValue: Money2DecimalStringSchema,
  downPaymentAmount: Money2DecimalStringSchema,
  downPaymentPercent: Money2DecimalStringSchema,
  loanPrincipal: Money2DecimalStringSchema,
  ltvPercent: Money2DecimalStringSchema,
  annualInterestRate: Money2DecimalStringSchema,
  loanTenureYears: t.Integer({ minimum: 1, maximum: 50 }),
  totalInstallments: t.Integer({ minimum: 12 }),
  monthlyEmi: Money2DecimalStringSchema,
  totalPayable: Money2DecimalStringSchema,
  totalInterest: Money2DecimalStringSchema,
  yearlySchedule: t.Optional(t.Array(YearlyAmortizationRowSchema)),
});
export type MortgageQuoteResponse = Static<typeof MortgageQuoteResponseSchema>;

export const SavedMortgageWithQuoteSchema = t.Object({
  analysis: SavedMortgageAnalysisSelectSchema,
  quote: MortgageQuoteResponseSchema,
});

export const PaginatedMortgageAnalysesResponseSchema = PaginatedResponseSchema(
  SavedMortgageWithQuoteSchema,
);
