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

export const UserRoleSchema = t.UnionEnum(userRoleValues);
export type UserRole = Static<typeof UserRoleSchema>;

export const PropertyCategorySchema = t.UnionEnum(propertyCategoryValues);
export type PropertyCategory = Static<typeof PropertyCategorySchema>;

export const ListingTypeSchema = t.UnionEnum(listingTypeValues);
export type ListingType = Static<typeof ListingTypeSchema>;

export const RentIntervalSchema = t.UnionEnum(rentIntervalValues);
export type RentInterval = Static<typeof RentIntervalSchema>;

export const AreaUnitSchema = t.UnionEnum(areaUnitValues);
export type AreaUnit = Static<typeof AreaUnitSchema>;

export const ModerationStatusSchema = t.UnionEnum(moderationStatusValues);
export type ModerationStatus = Static<typeof ModerationStatusSchema>;

export const AvailabilityStatusSchema = t.UnionEnum(availabilityStatusValues);
export type AvailabilityStatus = Static<typeof AvailabilityStatusSchema>;

export const MediaTypeSchema = t.UnionEnum(mediaTypeValues);
export type MediaType = Static<typeof MediaTypeSchema>;

export const AppointmentStatusSchema = t.UnionEnum(appointmentStatusValues);
export type AppointmentStatus = Static<typeof AppointmentStatusSchema>;

export const EscrowTransferStatusSchema = t.UnionEnum(
  escrowTransferStatusValues,
);
export type EscrowTransferStatus = Static<typeof EscrowTransferStatusSchema>;

export const SellerDecisionStatusSchema = t.UnionEnum(
  sellerDecisionStatusValues,
);
export type SellerDecisionStatus = Static<typeof SellerDecisionStatusSchema>;

export const EscrowDealStatusSchema = t.UnionEnum(escrowDealStatusValues);
export type EscrowDealStatus = Static<typeof EscrowDealStatusSchema>;

export const DownPaymentModeSchema = t.UnionEnum(downPaymentModeValues);
export type DownPaymentMode = Static<typeof DownPaymentModeSchema>;

export const BlogCategorySchema = t.UnionEnum(blogCategoryValues);
export type BlogCategory = Static<typeof BlogCategorySchema>;

export const BlogStatusSchema = t.UnionEnum(blogStatusValues);
export type BlogStatus = Static<typeof BlogStatusSchema>;
