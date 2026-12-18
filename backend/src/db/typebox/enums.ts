import { t, type Static } from "elysia";
import {
  appointmentStatusValues,
  areaUnitValues,
  availabilityStatusValues,
  blogCategoryValues,
  blogStatusValues,
  downPaymentModeValues,
  escrowDealStatusValues,
  escrowTransferStatusValues,
  listingTypeValues,
  mediaTypeValues,
  moderationStatusValues,
  propertyCategoryValues,
  rentIntervalValues,
  sellerDecisionStatusValues,
  userRoleValues,
} from "../schema/enums";

export const UserRoleSchema = t.UnionEnum(userRoleValues, {
  default: undefined,
});
export type UserRole = Static<typeof UserRoleSchema>;

export const PropertyCategorySchema = t.UnionEnum(propertyCategoryValues, {
  default: undefined,
});
export type PropertyCategory = Static<typeof PropertyCategorySchema>;

export const ListingTypeSchema = t.UnionEnum(listingTypeValues, {
  default: undefined,
});
export type ListingType = Static<typeof ListingTypeSchema>;

export const RentIntervalSchema = t.UnionEnum(rentIntervalValues, {
  default: undefined,
});
export type RentInterval = Static<typeof RentIntervalSchema>;

export const AreaUnitSchema = t.UnionEnum(areaUnitValues, {
  default: undefined,
});
export type AreaUnit = Static<typeof AreaUnitSchema>;

export const ModerationStatusSchema = t.UnionEnum(moderationStatusValues, {
  default: undefined,
});
export type ModerationStatus = Static<typeof ModerationStatusSchema>;

export const AvailabilityStatusSchema = t.UnionEnum(
  availabilityStatusValues,
  { default: undefined },
);
export type AvailabilityStatus = Static<typeof AvailabilityStatusSchema>;

export const MediaTypeSchema = t.UnionEnum(mediaTypeValues, {
  default: undefined,
});
export type MediaType = Static<typeof MediaTypeSchema>;

export const AppointmentStatusSchema = t.UnionEnum(appointmentStatusValues, {
  default: undefined,
});
export type AppointmentStatus = Static<typeof AppointmentStatusSchema>;

export const EscrowTransferStatusSchema = t.UnionEnum(
  escrowTransferStatusValues,
  { default: undefined },
);
export type EscrowTransferStatus = Static<typeof EscrowTransferStatusSchema>;

export const SellerDecisionStatusSchema = t.UnionEnum(
  sellerDecisionStatusValues,
  { default: undefined },
);
export type SellerDecisionStatus = Static<typeof SellerDecisionStatusSchema>;

export const EscrowDealStatusSchema = t.UnionEnum(escrowDealStatusValues, {
  default: undefined,
});
export type EscrowDealStatus = Static<typeof EscrowDealStatusSchema>;

export const DownPaymentModeSchema = t.UnionEnum(downPaymentModeValues, {
  default: undefined,
});
export type DownPaymentMode = Static<typeof DownPaymentModeSchema>;

export const BlogCategorySchema = t.UnionEnum(blogCategoryValues, {
  default: undefined,
});
export type BlogCategory = Static<typeof BlogCategorySchema>;

export const BlogStatusSchema = t.UnionEnum(blogStatusValues, {
  default: undefined,
});
export type BlogStatus = Static<typeof BlogStatusSchema>;
