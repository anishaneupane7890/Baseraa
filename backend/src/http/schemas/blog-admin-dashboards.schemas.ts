import { t, type Static } from "elysia";
import {
  AppointmentSelectSchema,
  BlogPostSelectSchema,
  BookingReservationSelectSchema,
  CurrencyCodeSchema,
  PropertySelectSchema,
  TimestampSchema,
  UserPublicSchema,
  UuidSchema,
} from "../../db/typebox";
import {
  AdminListUsersFilterSchema,
  AdminModerationQueueFilterSchema,
  CreateUserByAdminInputSchema,
  ModerateListingInputSchema,
} from "../../services/admin.service";
import {
  CreateBlogPostInputSchema,
  ListBlogFilterSchema,
  UpdateBlogPostInputSchema,
} from "../../services/blog.service";
import {
  Money2DecimalStringSchema,
  PaginatedResponseSchema,
} from "./common.schemas";
import { OwnerSummarySchema } from "./properties-media.schemas";
import { AccountSummarySchema } from "./transactions.schemas";

export {
  AdminListUsersFilterSchema,
  AdminModerationQueueFilterSchema,
  CreateBlogPostInputSchema,
  CreateUserByAdminInputSchema,
  ListBlogFilterSchema,
  ModerateListingInputSchema,
  UpdateBlogPostInputSchema,
};

// --- Blog ---

export const PublicListBlogQuerySchema = t.Omit(ListBlogFilterSchema, [
  "status",
]);
export type PublicListBlogQuery = Static<typeof PublicListBlogQuerySchema>;

export const SetFeaturedBodySchema = t.Object({
  isFeatured: t.Boolean(),
});
export type SetFeaturedBody = Static<typeof SetFeaturedBodySchema>;

export const BlogPostWithAuthorSchema = t.Object({
  post: BlogPostSelectSchema,
  author: AccountSummarySchema,
});
export type BlogPostWithAuthorResponse = Static<
  typeof BlogPostWithAuthorSchema
>;

export const PaginatedBlogPostsResponseSchema = PaginatedResponseSchema(
  BlogPostWithAuthorSchema,
);

export const FeaturedBlogPostResponseSchema = t.Object({
  item: t.Nullable(BlogPostWithAuthorSchema),
});

// --- Admin ---

export const SetTitleVerifiedBodySchema = t.Object({
  isTitleVerified: t.Boolean(),
});
export type SetTitleVerifiedBody = Static<typeof SetTitleVerifiedBodySchema>;

export const SetUserVerifiedBodySchema = t.Object({
  isVerified: t.Boolean(),
});
export type SetUserVerifiedBody = Static<typeof SetUserVerifiedBodySchema>;

export const ModerationQueueItemSchema = t.Object({
  property: PropertySelectSchema,
  seller: OwnerSummarySchema,
  mediaCount: t.Integer({ minimum: 0 }),
});
export type ModerationQueueItemResponse = Static<
  typeof ModerationQueueItemSchema
>;

export const PaginatedModerationQueueResponseSchema = PaginatedResponseSchema(
  ModerationQueueItemSchema,
);

export const PaginatedUsersResponseSchema =
  PaginatedResponseSchema(UserPublicSchema);

// --- Dashboards ---

export const CurrencyVolumeSchema = t.Object({
  currencyCode: CurrencyCodeSchema,
  totalAmount: Money2DecimalStringSchema,
});

export const ImpendingUltimatumSchema = t.Object({
  bookingId: UuidSchema,
  referenceCode: t.String(),
  propertyId: UuidSchema,
  remainingAmount: Money2DecimalStringSchema,
  currencyCode: CurrencyCodeSchema,
  ultimatumDeadlineAt: TimestampSchema,
});

export const SellerActionRequiredBookingSchema = t.Object({
  booking: BookingReservationSelectSchema,
  propertyTitle: t.String(),
  action: t.UnionEnum(
    ["seller_decision", "confirm_property_transfer"] as const,
    { default: undefined },
  ),
});

export const UserDashboardResponseSchema = t.Object({
  buyer: t.Object({
    activeBookingsCount: t.Integer({ minimum: 0 }),
    impendingUltimatums: t.Array(ImpendingUltimatumSchema),
    recentBookings: t.Array(BookingReservationSelectSchema),
    pendingAppointmentsCount: t.Integer({ minimum: 0 }),
    approvedAppointmentsCount: t.Integer({ minimum: 0 }),
    upcomingAppointments: t.Array(AppointmentSelectSchema),
    wishlistCount: t.Integer({ minimum: 0 }),
    savedMortgageAnalysesCount: t.Integer({ minimum: 0 }),
  }),
  seller: t.Object({
    listingsCounts: t.Object({
      total: t.Integer({ minimum: 0 }),
      pendingModeration: t.Integer({ minimum: 0 }),
      approved: t.Integer({ minimum: 0 }),
      rejected: t.Integer({ minimum: 0 }),
      available: t.Integer({ minimum: 0 }),
      reserved: t.Integer({ minimum: 0 }),
      sold: t.Integer({ minimum: 0 }),
      rented: t.Integer({ minimum: 0 }),
    }),
    pendingIncomingAppointmentsCount: t.Integer({ minimum: 0 }),
    actionRequiredBookings: t.Array(SellerActionRequiredBookingSchema),
    completedDealsCount: t.Integer({ minimum: 0 }),
    completedVolumeByCurrency: t.Array(CurrencyVolumeSchema),
  }),
});
export type UserDashboardResponse = Static<typeof UserDashboardResponseSchema>;

export const AdminDashboardResponseSchema = t.Object({
  users: t.Object({
    totalActive: t.Integer({ minimum: 0 }),
    regularUsers: t.Integer({ minimum: 0 }),
    admins: t.Integer({ minimum: 0 }),
    verifiedUsers: t.Integer({ minimum: 0 }),
  }),
  properties: t.Object({
    totalActive: t.Integer({ minimum: 0 }),
    pendingModeration: t.Integer({ minimum: 0 }),
    approved: t.Integer({ minimum: 0 }),
    rejected: t.Integer({ minimum: 0 }),
    available: t.Integer({ minimum: 0 }),
    reserved: t.Integer({ minimum: 0 }),
    sold: t.Integer({ minimum: 0 }),
    rented: t.Integer({ minimum: 0 }),
  }),
  appointments: t.Object({
    pending: t.Integer({ minimum: 0 }),
    approved: t.Integer({ minimum: 0 }),
    rejected: t.Integer({ minimum: 0 }),
    cancelled: t.Integer({ minimum: 0 }),
  }),
  escrow: t.Object({
    pendingBookingFeeVerification: t.Integer({ minimum: 0 }),
    awaitingSellerDecision: t.Integer({ minimum: 0 }),
    awaitingFullPaymentSubmission: t.Integer({ minimum: 0 }),
    pendingFullPaymentVerification: t.Integer({ minimum: 0 }),
    awaitingSellerTransferConfirmation: t.Integer({ minimum: 0 }),
    awaitingPayoutRelease: t.Integer({ minimum: 0 }),
    refundableQueue: t.Integer({ minimum: 0 }),
    completedDeals: t.Integer({ minimum: 0 }),
    expiredDeals: t.Integer({ minimum: 0 }),
    heldEscrowVolumeByCurrency: t.Array(CurrencyVolumeSchema),
    releasedPayoutVolumeByCurrency: t.Array(CurrencyVolumeSchema),
  }),
  blog: t.Object({
    published: t.Integer({ minimum: 0 }),
    draft: t.Integer({ minimum: 0 }),
  }),
});
export type AdminDashboardResponse = Static<
  typeof AdminDashboardResponseSchema
>;
