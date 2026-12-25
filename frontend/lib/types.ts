// Domain types strictly aligned with backend Drizzle schemas & Elysia TypeBox DTOs.

export type UserRole = "user" | "admin";
export type PropertyCategory = "home" | "land" | "apartment";
export type ListingType = "sale" | "rent";
export type RentInterval = "monthly" | "yearly";
export type AreaUnit = "sqft" | "acres" | "ropani" | "aana" | "dhur";
export type ModerationStatus = "pending" | "approved" | "rejected";
export type AvailabilityStatus = "available" | "reserved" | "sold" | "rented";
export type MediaType = "photo" | "video";
export type AppointmentStatus = "pending" | "approved" | "rejected" | "cancelled";
export type EscrowTransferStatus = "pending" | "verified" | "failed" | "refunded";
export type SellerDecisionStatus = "pending" | "approved" | "rejected";
export type EscrowDealStatus =
  | "active"
  | "completed"
  | "rejected"
  | "expired"
  | "cancelled";
export type DownPaymentMode = "percent" | "amount";
export type BlogCategory =
  | "market_trends"
  | "property_deals"
  | "buyer_guides"
  | "financing";
export type BlogStatus = "draft" | "published";

export type ApiErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "VALIDATION_ERROR"
  | "PRECONDITION_FAILED"
  | "EXPIRED"
  | "PARSE_ERROR"
  | "INTERNAL_ERROR";

export interface ApiErrorEnvelope {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: Record<string, unknown>;
  };
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface UserPublic {
  id: string;
  accountCode: string;
  role: UserRole;
  fullName: string;
  email: string;
  whatsappNumber: string | null;
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface SessionPublic {
  id: string;
  userId: string;
  userAgent: string | null;
  ipAddress: string | null;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
}

export interface AccountSummary {
  id: string;
  accountCode: string;
  fullName: string;
}

export interface OwnerSummary {
  id: string;
  accountCode: string;
  fullName: string;
  isVerified: boolean;
}

export interface GatedOwnerDetails extends OwnerSummary {
  isContactUnlocked: boolean;
  email: string | null;
  whatsappNumber: string | null;
  whatsappDirectUrl: string | null;
}

export interface Property {
  id: string;
  listingCode: string;
  slug: string;
  sellerId: string;
  moderatedBy: string | null;
  title: string;
  description: string;
  category: PropertyCategory;
  subtypeLabel: string | null;
  listingType: ListingType;
  rentInterval: RentInterval | null;
  currencyCode: string;
  price: string;
  bookingFeeAmount: string;
  bedrooms: number | null;
  bathrooms: number | null;
  parkingSpaces: number | null;
  builtAreaSqft: string | null;
  plotAreaValue: string | null;
  plotAreaUnit: AreaUnit | null;
  plotAreaSqft: string | null;
  addressLine: string;
  locality: string;
  city: string;
  region: string | null;
  postalCode: string | null;
  latitude: string;
  longitude: string;
  isTitleVerified: boolean;
  isFeatured: boolean;
  moderationStatus: ModerationStatus;
  availabilityStatus: AvailabilityStatus;
  moderatedAt: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface PropertyMedia {
  id: string;
  propertyId: string;
  mediaType: MediaType;
  url: string;
  thumbnailUrl: string | null;
  altText: string | null;
  fileSizeBytes: number;
  sortOrder: number;
  isPrimary: boolean;
  createdAt: string;
}

export interface PropertyLocationMap {
  addressLine: string;
  locality: string;
  city: string;
  region: string | null;
  postalCode: string | null;
  latitude: string;
  longitude: string;
}

export interface PropertyListItem {
  property: Property;
  primaryMedia: PropertyMedia | null;
  ownerSummary: OwnerSummary;
  isWishlisted: boolean;
}

export interface PropertyDetail {
  property: Property;
  media: PropertyMedia[];
  map: PropertyLocationMap;
  owner: GatedOwnerDetails;
  isWishlisted: boolean;
}

export interface UploadedAsset {
  url: string;
  fileSizeBytes: number;
  mimeType: string;
  fileName: string;
  mediaType: MediaType;
}

export interface MediaItemInput {
  mediaType: MediaType;
  url: string;
  thumbnailUrl?: string | null;
  altText?: string | null;
  fileSizeBytes: number;
  sortOrder?: number;
  isPrimary?: boolean;
}

export interface CreateListingPayload {
  sellerId?: string;
  title: string;
  description: string;
  category: PropertyCategory;
  subtypeLabel?: string | null;
  listingType: ListingType;
  rentInterval?: RentInterval | null;
  currencyCode?: string;
  price: string;
  bookingFeeAmount: string;
  bedrooms?: number | null;
  bathrooms?: number | null;
  parkingSpaces?: number | null;
  builtAreaSqft?: string | null;
  plotAreaValue?: string | null;
  plotAreaUnit?: AreaUnit | null;
  addressLine: string;
  locality: string;
  city: string;
  region?: string | null;
  postalCode?: string | null;
  latitude: string;
  longitude: string;
  media: MediaItemInput[];
}

export type UpdateListingPayload = Partial<Omit<CreateListingPayload, "media">>;

export interface SearchListingsParams {
  location?: string;
  category?: PropertyCategory;
  listingType?: ListingType;
  rentInterval?: RentInterval;
  currencyCode?: string;
  minPrice?: string;
  maxPrice?: string;
  minBedrooms?: number;
  minBathrooms?: number;
  minAreaSqft?: string;
  maxAreaSqft?: string;
  isFeatured?: boolean;
  isTitleVerified?: boolean;
  includeReserved?: boolean;
  sortBy?: "newest" | "price_asc" | "price_desc";
  page?: number;
  pageSize?: number;
}

export interface WishlistedPropertyItem {
  savedAt: string;
  property: Property;
  primaryMedia: PropertyMedia | null;
  ownerSummary: OwnerSummary;
}

export interface Appointment {
  id: string;
  propertyId: string;
  buyerId: string;
  requesterName: string;
  requesterContact: string;
  preferredDate: string;
  slotStart: string;
  slotEnd: string;
  note: string | null;
  status: AppointmentStatus;
  decidedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentWithProperty {
  appointment: Appointment;
  property: {
    id: string;
    listingCode: string;
    slug: string;
    title: string;
    city: string;
    locality: string;
    sellerId: string;
  };
  buyerSummary: AccountSummary;
}

export interface BookingReservation {
  id: string;
  referenceCode: string;
  propertyId: string;
  buyerId: string;
  verifiedBy: string | null;
  currencyCode: string;
  totalPriceAmount: string;
  feeAmount: string;
  remainingAmount: string;
  dealStatus: EscrowDealStatus;
  transferStatus: EscrowTransferStatus;
  verifiedAt: string | null;
  sellerStatus: SellerDecisionStatus;
  sellerDecidedAt: string | null;
  ultimatumDeadlineAt: string | null;
  fullPaymentReference: string | null;
  fullPaymentStatus: EscrowTransferStatus | null;
  fullPaymentSubmittedAt: string | null;
  fullPaymentVerifiedBy: string | null;
  fullPaymentVerifiedAt: string | null;
  sellerTransferConfirmedAt: string | null;
  sellerTransferNote: string | null;
  payoutReference: string | null;
  payoutReleasedBy: string | null;
  payoutReleasedAt: string | null;
  expiredAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EscrowReservationSummary {
  reservation: BookingReservation;
  property: {
    id: string;
    listingCode: string;
    slug: string;
    title: string;
    listingType: ListingType;
    availabilityStatus: AvailabilityStatus;
    sellerId: string;
  };
  buyer: AccountSummary;
  seller: AccountSummary;
}

export interface YearlyAmortizationRow {
  year: number;
  principalPaid: string;
  interestPaid: string;
  endingBalance: string;
}

export interface MortgageQuoteResult {
  currencyCode: string;
  propertyPrice: string;
  downPaymentMode: DownPaymentMode;
  downPaymentValue: string;
  downPaymentAmount: string;
  downPaymentPercent: string;
  loanPrincipal: string;
  ltvPercent: string;
  annualInterestRate: string;
  loanTenureYears: number;
  totalInstallments: number;
  monthlyEmi: string;
  totalPayable: string;
  totalInterest: string;
  yearlySchedule?: YearlyAmortizationRow[];
}

export interface SavedMortgageAnalysis {
  id: string;
  buyerId: string;
  propertyId: string | null;
  label: string | null;
  currencyCode: string;
  propertyPrice: string;
  downPaymentMode: DownPaymentMode;
  downPaymentValue: string;
  annualInterestRate: string;
  loanTenureYears: number;
  createdAt: string;
  updatedAt: string;
}

export interface SavedMortgageWithQuote {
  analysis: SavedMortgageAnalysis;
  quote: MortgageQuoteResult;
}

export interface BlogPost {
  id: string;
  authorId: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  category: BlogCategory;
  readTimeMinutes: number;
  isFeatured: boolean;
  status: BlogStatus;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BlogPostWithAuthor {
  post: BlogPost;
  author: AccountSummary;
}

export interface CurrencyVolume {
  currencyCode: string;
  totalAmount: string;
}

export interface UserDashboardResponse {
  buyer: {
    activeBookingsCount: number;
    impendingUltimatums: {
      bookingId: string;
      referenceCode: string;
      propertyId: string;
      remainingAmount: string;
      currencyCode: string;
      ultimatumDeadlineAt: string;
    }[];
    recentBookings: BookingReservation[];
    pendingAppointmentsCount: number;
    approvedAppointmentsCount: number;
    upcomingAppointments: Appointment[];
    wishlistCount: number;
    savedMortgageAnalysesCount: number;
  };
  seller: {
    listingsCounts: {
      total: number;
      pendingModeration: number;
      approved: number;
      rejected: number;
      available: number;
      reserved: number;
      sold: number;
      rented: number;
    };
    pendingIncomingAppointmentsCount: number;
    actionRequiredBookings: {
      booking: BookingReservation;
      propertyTitle: string;
      action: "seller_decision" | "confirm_property_transfer";
    }[];
    completedDealsCount: number;
    completedVolumeByCurrency: CurrencyVolume[];
  };
}

export interface AdminDashboardResponse {
  users: {
    totalActive: number;
    regularUsers: number;
    admins: number;
    verifiedUsers: number;
  };
  properties: {
    totalActive: number;
    pendingModeration: number;
    approved: number;
    rejected: number;
    available: number;
    reserved: number;
    sold: number;
    rented: number;
  };
  appointments: {
    pending: number;
    approved: number;
    rejected: number;
    cancelled: number;
  };
  escrow: {
    pendingBookingFeeVerification: number;
    awaitingSellerDecision: number;
    awaitingFullPaymentSubmission: number;
    pendingFullPaymentVerification: number;
    awaitingSellerTransferConfirmation: number;
    awaitingPayoutRelease: number;
    refundableQueue: number;
    completedDeals: number;
    expiredDeals: number;
    heldEscrowVolumeByCurrency: CurrencyVolume[];
    releasedPayoutVolumeByCurrency: CurrencyVolume[];
  };
  blog: {
    published: number;
    draft: number;
  };
}

export interface ModerationQueueItem {
  property: Property;
  seller: OwnerSummary;
  mediaCount: number;
}
