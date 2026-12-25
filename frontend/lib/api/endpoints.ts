import { buildQueryString } from "../format";
import type {
  AdminDashboardResponse,
  Appointment,
  AppointmentStatus,
  AppointmentWithProperty,
  AvailabilityStatus,
  BlogCategory,
  BlogPost,
  BlogPostWithAuthor,
  BlogStatus,
  BookingReservation,
  CreateListingPayload,
  DownPaymentMode,
  EscrowDealStatus,
  EscrowReservationSummary,
  EscrowTransferStatus,
  ModerationQueueItem,
  ModerationStatus,
  MortgageQuoteResult,
  PaginatedResult,
  Property,
  PropertyDetail,
  PropertyListItem,
  PropertyMedia,
  SavedMortgageWithQuote,
  SearchListingsParams,
  SellerDecisionStatus,
  SessionPublic,
  UpdateListingPayload,
  UploadedAsset,
  UserDashboardResponse,
  UserPublic,
  UserRole,
  WishlistedPropertyItem,
} from "../types";
import { api } from "./client";

// --- Auth ---
export const authApi = {
  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    whatsappNumber?: string | null;
    createSession?: boolean;
  }) =>
    api.post<{
      user: UserPublic;
      sessionToken: string | null;
      session: SessionPublic | null;
    }>("/api/v1/auth/register", payload),

  login: (payload: { email: string; password: string }) =>
    api.post<{
      user: UserPublic;
      sessionToken: string;
      session: SessionPublic;
    }>("/api/v1/auth/login", payload),

  logout: () => api.post<{ revoked: boolean }>("/api/v1/auth/logout"),

  me: () =>
    api.get<{ user: UserPublic; session: SessionPublic }>("/api/v1/auth/me"),

  changePassword: (payload: {
    currentPassword: string;
    newPassword: string;
    keepCurrentSession?: boolean;
  }) =>
    api.post<{ updated: true }>("/api/v1/auth/password/change", payload),

  forgotPassword: (email: string) =>
    api.post<{ accepted: true }>("/api/v1/auth/password/forgot", { email }),

  resetPassword: (payload: { token: string; newPassword: string }) =>
    api.post<{ reset: true }>("/api/v1/auth/password/reset", payload),

  revokeAllSessions: () =>
    api.post<{ revokedCount: number }>("/api/v1/auth/sessions/revoke-all"),

  bootstrapAdmin: (payload: {
    fullName: string;
    email: string;
    password: string;
    whatsappNumber?: string | null;
  }) => api.post<UserPublic>("/api/v1/auth/admin/bootstrap", payload),
};

// --- Users ---
export const usersApi = {
  me: () => api.get<UserPublic>("/api/v1/users/me"),
  updateMe: (payload: { fullName?: string; whatsappNumber?: string | null }) =>
    api.patch<UserPublic>("/api/v1/users/me", payload),
  deleteMe: () =>
    api.del<{ deleted: true; deletedAt: string }>("/api/v1/users/me"),
  updateById: (
    id: string,
    payload: { fullName?: string; whatsappNumber?: string | null },
  ) => api.patch<UserPublic>(`/api/v1/users/${id}`, payload),
  deleteById: (id: string) =>
    api.del<{ deleted: true; deletedAt: string }>(`/api/v1/users/${id}`),
  revokeAllSessionsById: (id: string) =>
    api.post<{ revokedCount: number }>(`/api/v1/users/${id}/sessions/revoke-all`),
};

// --- Properties & Media ---
export const propertiesApi = {
  search: (params: SearchListingsParams = {}) =>
    api.get<PaginatedResult<PropertyListItem>>(
      `/api/v1/properties${buildQueryString(params as Record<string, string | number | boolean | undefined>)}`,
    ),

  mine: (params: {
    moderationStatus?: ModerationStatus;
    availabilityStatus?: AvailabilityStatus;
    page?: number;
    pageSize?: number;
  } = {}) =>
    api.get<PaginatedResult<PropertyListItem>>(
      `/api/v1/properties/mine${buildQueryString(params)}`,
    ),

  detail: (idOrSlug: string) =>
    api.get<PropertyDetail>(`/api/v1/properties/${encodeURIComponent(idOrSlug)}`),

  create: (payload: CreateListingPayload) =>
    api.post<PropertyDetail>("/api/v1/properties", payload),

  update: (id: string, payload: UpdateListingPayload) =>
    api.patch<PropertyDetail>(`/api/v1/properties/${id}`, payload),

  remove: (id: string) =>
    api.del<{ deleted: true; deletedAt: string }>(`/api/v1/properties/${id}`),

  listMedia: (propertyId: string) =>
    api.get<PropertyMedia[]>(`/api/v1/properties/${propertyId}/media`),

  addMedia: (
    propertyId: string,
    items: {
      mediaType: "photo" | "video";
      url: string;
      thumbnailUrl?: string | null;
      altText?: string | null;
      fileSizeBytes: number;
      sortOrder?: number;
      isPrimary?: boolean;
    }[],
  ) =>
    api.post<PropertyMedia[]>(`/api/v1/properties/${propertyId}/media`, {
      items,
    }),

  reorderMedia: (propertyId: string, orderedIds: string[]) =>
    api.put<PropertyMedia[]>(
      `/api/v1/properties/${propertyId}/media/reorder`,
      { orderedIds },
    ),

  uploadPropertyMedia: (
    propertyId: string,
    files: File[],
    options?: { altText?: string; isPrimaryFirstPhoto?: boolean },
  ) => {
    const fd = new FormData();
    files.forEach((f) => fd.append("files", f));
    if (options?.altText) fd.append("altText", options.altText);
    if (options?.isPrimaryFirstPhoto !== undefined) {
      fd.append("isPrimaryFirstPhoto", String(options.isPrimaryFirstPhoto));
    }
    return api.upload<PropertyMedia[]>(
      `/api/v1/properties/${propertyId}/media/upload`,
      fd,
    );
  },

  deleteMedia: (propertyId: string, mediaId: string) =>
    api.del<{ deleted: true; promotedPrimaryId: string | null }>(
      `/api/v1/properties/${propertyId}/media/${mediaId}`,
    ),

  setPrimaryMedia: (propertyId: string, mediaId: string) =>
    api.post<PropertyMedia>(
      `/api/v1/properties/${propertyId}/media/${mediaId}/primary`,
    ),
};

// --- Uploads ---
export const uploadsApi = {
  uploadFile: (
    file: File,
    folder: "properties" | "blog" | "uploads" = "properties",
  ) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", folder);
    return api.upload<UploadedAsset>("/api/v1/media/upload", fd);
  },
};

// --- Wishlists ---
export const wishlistsApi = {
  list: (params: { page?: number; pageSize?: number } = {}) =>
    api.get<PaginatedResult<WishlistedPropertyItem>>(
      `/api/v1/wishlists${buildQueryString(params)}`,
    ),
  toggle: (propertyId: string) =>
    api.post<{ saved: boolean }>(`/api/v1/wishlists/${propertyId}/toggle`),
  remove: (propertyId: string) =>
    api.del<{ removed: boolean }>(`/api/v1/wishlists/${propertyId}`),
};

// --- Appointments ---
export const appointmentsApi = {
  schedule: (payload: {
    propertyId: string;
    requesterName: string;
    requesterContact: string;
    preferredDate: string;
    slotStart: string;
    slotEnd: string;
    note?: string | null;
  }) => api.post<Appointment>("/api/v1/appointments", payload),

  listBuyer: (params: {
    status?: AppointmentStatus;
    page?: number;
    pageSize?: number;
  } = {}) =>
    api.get<PaginatedResult<AppointmentWithProperty>>(
      `/api/v1/appointments/buyer${buildQueryString(params)}`,
    ),

  listSeller: (params: {
    status?: AppointmentStatus;
    page?: number;
    pageSize?: number;
  } = {}) =>
    api.get<PaginatedResult<AppointmentWithProperty>>(
      `/api/v1/appointments/seller${buildQueryString(params)}`,
    ),

  decide: (id: string, status: "approved" | "rejected") =>
    api.patch<Appointment>(`/api/v1/appointments/${id}/decision`, { status }),

  cancel: (id: string) =>
    api.post<Appointment>(`/api/v1/appointments/${id}/cancel`),
};

// --- Escrow Bookings ---
export const escrowApi = {
  create: (payload: { propertyId: string; referenceCode?: string }) =>
    api.post<BookingReservation>("/api/v1/escrow/bookings", payload),

  getById: (id: string) =>
    api.get<EscrowReservationSummary>(`/api/v1/escrow/bookings/${id}`),

  listBuyer: (params: {
    dealStatus?: EscrowDealStatus;
    transferStatus?: EscrowTransferStatus;
    sellerStatus?: SellerDecisionStatus;
    page?: number;
    pageSize?: number;
  } = {}) =>
    api.get<PaginatedResult<EscrowReservationSummary>>(
      `/api/v1/escrow/bookings/buyer${buildQueryString(params)}`,
    ),

  listSeller: (params: {
    dealStatus?: EscrowDealStatus;
    transferStatus?: EscrowTransferStatus;
    sellerStatus?: SellerDecisionStatus;
    page?: number;
    pageSize?: number;
  } = {}) =>
    api.get<PaginatedResult<EscrowReservationSummary>>(
      `/api/v1/escrow/bookings/seller${buildQueryString(params)}`,
    ),

  cancel: (id: string) =>
    api.post<BookingReservation>(`/api/v1/escrow/bookings/${id}/cancel`),

  sellerDecision: (
    id: string,
    payload: { decision: "approved" | "rejected"; ultimatumDeadlineAt?: string },
  ) =>
    api.post<BookingReservation>(
      `/api/v1/escrow/bookings/${id}/seller-decision`,
      payload,
    ),

  submitFullPayment: (id: string, fullPaymentReference: string) =>
    api.post<BookingReservation>(
      `/api/v1/escrow/bookings/${id}/full-payment`,
      { fullPaymentReference },
    ),

  confirmTransfer: (id: string, transferNote?: string) =>
    api.post<BookingReservation>(
      `/api/v1/escrow/bookings/${id}/confirm-transfer`,
      { transferNote: transferNote || null },
    ),

  // Admin escrow actions
  verifyFee: (id: string, status: "verified" | "failed") =>
    api.post<BookingReservation>(
      `/api/v1/escrow/bookings/${id}/verify-fee`,
      { status },
    ),

  verifyFullPayment: (id: string, status: "verified" | "failed") =>
    api.post<BookingReservation>(
      `/api/v1/escrow/bookings/${id}/verify-full-payment`,
      { status },
    ),

  releasePayout: (id: string, payoutReference: string) =>
    api.post<BookingReservation>(
      `/api/v1/escrow/bookings/${id}/release-payout`,
      { payoutReference },
    ),

  refund: (id: string) =>
    api.post<BookingReservation>(`/api/v1/escrow/bookings/${id}/refund`),
};

// --- Mortgage ---
export const mortgageApi = {
  quote: (payload: {
    currencyCode?: string;
    propertyPrice: string;
    downPaymentMode?: DownPaymentMode;
    downPaymentValue: string;
    annualInterestRate: string;
    loanTenureYears: number;
    includeSchedule?: boolean;
  }) => api.post<MortgageQuoteResult>("/api/v1/mortgage/quote", payload),

  listMine: (params: { page?: number; pageSize?: number } = {}) =>
    api.get<PaginatedResult<SavedMortgageWithQuote>>(
      `/api/v1/mortgage/analyses${buildQueryString(params)}`,
    ),

  save: (payload: {
    propertyId?: string | null;
    label?: string | null;
    currencyCode?: string;
    propertyPrice: string;
    downPaymentMode?: DownPaymentMode;
    downPaymentValue: string;
    annualInterestRate: string;
    loanTenureYears: number;
  }) =>
    api.post<SavedMortgageWithQuote>("/api/v1/mortgage/analyses", payload),

  remove: (id: string) =>
    api.del<{ deleted: true }>(`/api/v1/mortgage/analyses/${id}`),
};

// --- Blog ---
export const blogApi = {
  listPublished: (params: {
    category?: BlogCategory;
    query?: string;
    page?: number;
    pageSize?: number;
  } = {}) =>
    api.get<PaginatedResult<BlogPostWithAuthor>>(
      `/api/v1/blog/posts${buildQueryString(params)}`,
    ),

  featured: () =>
    api.get<{ item: BlogPostWithAuthor | null }>("/api/v1/blog/posts/featured"),

  bySlug: (slug: string) =>
    api.get<BlogPostWithAuthor>(`/api/v1/blog/posts/${encodeURIComponent(slug)}`),
};

// --- Dashboards ---
export const dashboardsApi = {
  me: () => api.get<UserDashboardResponse>("/api/v1/dashboards/me"),
};

// --- Admin ---
export const adminApi = {
  dashboard: () => api.get<AdminDashboardResponse>("/api/v1/admin/dashboard"),

  listUsers: (params: {
    role?: UserRole;
    isVerified?: boolean;
    query?: string;
    page?: number;
    pageSize?: number;
  } = {}) =>
    api.get<PaginatedResult<UserPublic>>(
      `/api/v1/admin/users${buildQueryString(params)}`,
    ),

  setUserVerified: (id: string, isVerified: boolean) =>
    api.patch<UserPublic>(`/api/v1/admin/users/${id}/verified`, { isVerified }),

  createUser: (payload: {
    role: UserRole;
    fullName: string;
    email: string;
    password: string;
    whatsappNumber?: string | null;
    isVerified?: boolean;
  }) => api.post<UserPublic>("/api/v1/admin/users", payload),

  moderationQueue: (params: {
    moderationStatus?: ModerationStatus;
    availabilityStatus?: AvailabilityStatus;
    query?: string;
    page?: number;
    pageSize?: number;
  } = {}) =>
    api.get<PaginatedResult<ModerationQueueItem>>(
      `/api/v1/admin/properties/moderation-queue${buildQueryString(params)}`,
    ),

  listAppointments: (params: {
    propertyId?: string;
    status?: AppointmentStatus;
    page?: number;
    pageSize?: number;
  } = {}) =>
    api.get<PaginatedResult<AppointmentWithProperty>>(
      `/api/v1/admin/appointments${buildQueryString(params)}`,
    ),

  deleteAppointment: (id: string) =>
    api.del<{ deleted: true }>(`/api/v1/admin/appointments/${id}`),

  moderateListing: (id: string, status: "approved" | "rejected") =>
    api.patch<Property>(`/api/v1/admin/properties/${id}/moderation`, {
      status,
    }),

  setTitleVerified: (id: string, isTitleVerified: boolean) =>
    api.patch<Property>(`/api/v1/admin/properties/${id}/title-verified`, {
      isTitleVerified,
    }),

  setPropertyFeatured: (id: string, isFeatured: boolean) =>
    api.patch<Property>(`/api/v1/admin/properties/${id}/featured`, {
      isFeatured,
    }),

  escrowLedger: (params: {
    dealStatus?: EscrowDealStatus;
    transferStatus?: EscrowTransferStatus;
    sellerStatus?: SellerDecisionStatus;
    fullPaymentStatus?: EscrowTransferStatus;
    page?: number;
    pageSize?: number;
  } = {}) =>
    api.get<PaginatedResult<EscrowReservationSummary>>(
      `/api/v1/admin/escrow/bookings${buildQueryString(params)}`,
    ),

  sweepExpired: () =>
    api.post<{ expiredCount: number; expiredIds: string[] }>(
      "/api/v1/admin/escrow/sweep-expired",
    ),

  listBlogPosts: (params: {
    category?: BlogCategory;
    query?: string;
    status?: BlogStatus;
    page?: number;
    pageSize?: number;
  } = {}) =>
    api.get<PaginatedResult<BlogPostWithAuthor>>(
      `/api/v1/admin/blog/posts${buildQueryString(params)}`,
    ),

  createBlogPost: (payload: {
    title: string;
    slug?: string;
    excerpt: string;
    content: string;
    coverImageUrl?: string | null;
    coverImageAlt?: string | null;
    category: BlogCategory;
    readTimeMinutes?: number;
    isFeatured?: boolean;
    status?: BlogStatus;
  }) => api.post<BlogPost>("/api/v1/admin/blog/posts", payload),

  updateBlogPost: (
    id: string,
    payload: {
      title?: string;
      slug?: string;
      excerpt?: string;
      content?: string;
      coverImageUrl?: string | null;
      coverImageAlt?: string | null;
      category?: BlogCategory;
      readTimeMinutes?: number;
      isFeatured?: boolean;
    },
  ) => api.patch<BlogPost>(`/api/v1/admin/blog/posts/${id}`, payload),

  publishBlogPost: (id: string) =>
    api.post<BlogPost>(`/api/v1/admin/blog/posts/${id}/publish`),

  unpublishBlogPost: (id: string) =>
    api.post<BlogPost>(`/api/v1/admin/blog/posts/${id}/unpublish`),

  setBlogFeatured: (id: string, isFeatured: boolean) =>
    api.patch<BlogPost>(`/api/v1/admin/blog/posts/${id}/featured`, {
      isFeatured,
    }),

  deleteBlogPost: (id: string) =>
    api.del<{ deleted: true }>(`/api/v1/admin/blog/posts/${id}`),
};
