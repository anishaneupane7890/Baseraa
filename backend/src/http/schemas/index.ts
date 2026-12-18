export * from "./common.schemas";
export * from "./auth-users.schemas";
export * from "./properties-media.schemas";
export * from "./transactions.schemas";
export * from "./blog-admin-dashboards.schemas";

import { dbTypeboxModels } from "../../db/typebox";
import {
  AuthSessionResponseSchema,
  ChangePasswordBodySchema,
  CurrentAuthResponseSchema,
  LoginBodySchema,
  LogoutResponseSchema,
  PasswordChangedResponseSchema,
  PasswordResetCompletedResponseSchema,
  PasswordResetRequestedResponseSchema,
  PublicOwnerSummarySchema,
  RegisterBodySchema,
  RegisterResponseSchema,
  RevokeSessionsResponseSchema,
  SessionPublicSchema,
  UserProfileLookupResponseSchema,
} from "./auth-users.schemas";
import {
  AdminDashboardResponseSchema,
  BlogPostWithAuthorSchema,
  FeaturedBlogPostResponseSchema,
  ModerationQueueItemSchema,
  PaginatedBlogPostsResponseSchema,
  PaginatedModerationQueueResponseSchema,
  PaginatedUsersResponseSchema,
  SetFeaturedBodySchema,
  SetTitleVerifiedBodySchema,
  SetUserVerifiedBodySchema,
  UserDashboardResponseSchema,
} from "./blog-admin-dashboards.schemas";
import {
  ApiErrorResponseSchema,
  DeletedOnlyResponseSchema,
  HealthResponseSchema,
  SoftDeleteResponseSchema,
} from "./common.schemas";
import {
  AddPropertyMediaBodySchema,
  CreateListingBodySchema,
  PaginatedPropertyListResponseSchema,
  PropertyDetailResponseSchema,
  PropertyListItemSchema,
  PropertyMediaListResponseSchema,
  RemoveMediaResponseSchema,
  ReorderPropertyMediaBodySchema,
  UploadedAssetResponseSchema,
} from "./properties-media.schemas";
import {
  AppointmentWithPropertySchema,
  EscrowReservationSummarySchema,
  MortgageQuoteResponseSchema,
  PaginatedAppointmentsResponseSchema,
  PaginatedEscrowSummaryResponseSchema,
  PaginatedMortgageAnalysesResponseSchema,
  PaginatedWishlistResponseSchema,
  SavedMortgageWithQuoteSchema,
  SweepExpiredUltimatumsResponseSchema,
  WishlistRemoveResponseSchema,
  WishlistStatusResponseSchema,
  WishlistStrictSavedResponseSchema,
  WishlistToggleResponseSchema,
  WishlistedPropertyItemSchema,
} from "./transactions.schemas";

export const httpTypeboxModels = {
  ...dbTypeboxModels,

  ApiErrorResponse: ApiErrorResponseSchema,
  HealthResponse: HealthResponseSchema,
  DeletedOnlyResponse: DeletedOnlyResponseSchema,
  SoftDeleteResponse: SoftDeleteResponseSchema,

  SessionPublic: SessionPublicSchema,
  RegisterBody: RegisterBodySchema,
  LoginBody: LoginBodySchema,
  ChangePasswordBody: ChangePasswordBodySchema,
  RegisterResponse: RegisterResponseSchema,
  AuthSessionResponse: AuthSessionResponseSchema,
  CurrentAuthResponse: CurrentAuthResponseSchema,
  LogoutResponse: LogoutResponseSchema,
  RevokeSessionsResponse: RevokeSessionsResponseSchema,
  PasswordChangedResponse: PasswordChangedResponseSchema,
  PasswordResetRequestedResponse: PasswordResetRequestedResponseSchema,
  PasswordResetCompletedResponse: PasswordResetCompletedResponseSchema,
  PublicOwnerSummary: PublicOwnerSummarySchema,
  UserProfileLookupResponse: UserProfileLookupResponseSchema,

  CreateListingBody: CreateListingBodySchema,
  PropertyListItem: PropertyListItemSchema,
  PaginatedPropertyListResponse: PaginatedPropertyListResponseSchema,
  PropertyDetailResponse: PropertyDetailResponseSchema,
  AddPropertyMediaBody: AddPropertyMediaBodySchema,
  ReorderPropertyMediaBody: ReorderPropertyMediaBodySchema,
  PropertyMediaListResponse: PropertyMediaListResponseSchema,
  RemoveMediaResponse: RemoveMediaResponseSchema,
  UploadedAssetResponse: UploadedAssetResponseSchema,

  WishlistedPropertyItem: WishlistedPropertyItemSchema,
  PaginatedWishlistResponse: PaginatedWishlistResponseSchema,
  WishlistStrictSavedResponse: WishlistStrictSavedResponseSchema,
  WishlistToggleResponse: WishlistToggleResponseSchema,
  WishlistRemoveResponse: WishlistRemoveResponseSchema,
  WishlistStatusResponse: WishlistStatusResponseSchema,

  AppointmentWithProperty: AppointmentWithPropertySchema,
  PaginatedAppointmentsResponse: PaginatedAppointmentsResponseSchema,

  EscrowReservationSummary: EscrowReservationSummarySchema,
  PaginatedEscrowSummaryResponse: PaginatedEscrowSummaryResponseSchema,
  SweepExpiredUltimatumsResponse: SweepExpiredUltimatumsResponseSchema,

  MortgageQuoteResponse: MortgageQuoteResponseSchema,
  SavedMortgageWithQuote: SavedMortgageWithQuoteSchema,
  PaginatedMortgageAnalysesResponse: PaginatedMortgageAnalysesResponseSchema,

  BlogPostWithAuthor: BlogPostWithAuthorSchema,
  PaginatedBlogPostsResponse: PaginatedBlogPostsResponseSchema,
  FeaturedBlogPostResponse: FeaturedBlogPostResponseSchema,
  ModerationQueueItem: ModerationQueueItemSchema,
  PaginatedModerationQueueResponse: PaginatedModerationQueueResponseSchema,
  PaginatedUsersResponse: PaginatedUsersResponseSchema,
  SetFeaturedBody: SetFeaturedBodySchema,
  SetTitleVerifiedBody: SetTitleVerifiedBodySchema,
  SetUserVerifiedBody: SetUserVerifiedBodySchema,
  UserDashboardResponse: UserDashboardResponseSchema,
  AdminDashboardResponse: AdminDashboardResponseSchema,
} as const;
