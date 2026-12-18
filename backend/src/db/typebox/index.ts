export * from "./shared";
export * from "./enums";
export * from "./users";
export * from "./properties";
export * from "./transactions";
export * from "./blog";

import {
  AppointmentStatusSchema,
  AreaUnitSchema,
  AvailabilityStatusSchema,
  BlogCategorySchema,
  BlogStatusSchema,
  DownPaymentModeSchema,
  EscrowDealStatusSchema,
  EscrowTransferStatusSchema,
  ListingTypeSchema,
  MediaTypeSchema,
  ModerationStatusSchema,
  PropertyCategorySchema,
  RentIntervalSchema,
  SellerDecisionStatusSchema,
  UserRoleSchema,
} from "./enums";
import {
  BlogPostInsertSchema,
  BlogPostSelectSchema,
  BlogPostUpdateSchema,
} from "./blog";
import {
  PropertyInsertSchema,
  PropertyMediaInsertSchema,
  PropertyMediaSelectSchema,
  PropertyMediaUpdateSchema,
  PropertySelectSchema,
  PropertyUpdateSchema,
  WishlistInsertSchema,
  WishlistKeySchema,
  WishlistSelectSchema,
} from "./properties";
import {
  AppointmentInsertSchema,
  AppointmentSelectSchema,
  AppointmentUpdateSchema,
  BookingReservationInsertSchema,
  BookingReservationSelectSchema,
  BookingReservationUpdateSchema,
  SavedMortgageAnalysisInsertSchema,
  SavedMortgageAnalysisSelectSchema,
  SavedMortgageAnalysisUpdateSchema,
} from "./transactions";
import {
  PasswordResetTokenInsertSchema,
  PasswordResetTokenSelectSchema,
  PasswordResetTokenUpdateSchema,
  SessionInsertSchema,
  SessionSelectSchema,
  SessionUpdateSchema,
  UserInsertSchema,
  UserPublicSchema,
  UserSelectSchema,
  UserUpdateSchema,
} from "./users";

export const dbTypeboxModels = {
  UserRole: UserRoleSchema,
  PropertyCategory: PropertyCategorySchema,
  ListingType: ListingTypeSchema,
  RentInterval: RentIntervalSchema,
  AreaUnit: AreaUnitSchema,
  ModerationStatus: ModerationStatusSchema,
  AvailabilityStatus: AvailabilityStatusSchema,
  MediaType: MediaTypeSchema,
  AppointmentStatus: AppointmentStatusSchema,
  EscrowDealStatus: EscrowDealStatusSchema,
  EscrowTransferStatus: EscrowTransferStatusSchema,
  SellerDecisionStatus: SellerDecisionStatusSchema,
  DownPaymentMode: DownPaymentModeSchema,
  BlogCategory: BlogCategorySchema,
  BlogStatus: BlogStatusSchema,

  UserSelect: UserSelectSchema,
  UserInsert: UserInsertSchema,
  UserUpdate: UserUpdateSchema,
  UserPublic: UserPublicSchema,

  SessionSelect: SessionSelectSchema,
  SessionInsert: SessionInsertSchema,
  SessionUpdate: SessionUpdateSchema,

  PasswordResetTokenSelect: PasswordResetTokenSelectSchema,
  PasswordResetTokenInsert: PasswordResetTokenInsertSchema,
  PasswordResetTokenUpdate: PasswordResetTokenUpdateSchema,

  PropertySelect: PropertySelectSchema,
  PropertyInsert: PropertyInsertSchema,
  PropertyUpdate: PropertyUpdateSchema,

  PropertyMediaSelect: PropertyMediaSelectSchema,
  PropertyMediaInsert: PropertyMediaInsertSchema,
  PropertyMediaUpdate: PropertyMediaUpdateSchema,

  WishlistSelect: WishlistSelectSchema,
  WishlistInsert: WishlistInsertSchema,
  WishlistKey: WishlistKeySchema,

  AppointmentSelect: AppointmentSelectSchema,
  AppointmentInsert: AppointmentInsertSchema,
  AppointmentUpdate: AppointmentUpdateSchema,

  BookingReservationSelect: BookingReservationSelectSchema,
  BookingReservationInsert: BookingReservationInsertSchema,
  BookingReservationUpdate: BookingReservationUpdateSchema,

  SavedMortgageAnalysisSelect: SavedMortgageAnalysisSelectSchema,
  SavedMortgageAnalysisInsert: SavedMortgageAnalysisInsertSchema,
  SavedMortgageAnalysisUpdate: SavedMortgageAnalysisUpdateSchema,

  BlogPostSelect: BlogPostSelectSchema,
  BlogPostInsert: BlogPostInsertSchema,
  BlogPostUpdate: BlogPostUpdateSchema,
} as const;
