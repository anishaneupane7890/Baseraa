import { pgEnum } from "drizzle-orm/pg-core";

export const userRoleValues = ["user", "admin"] as const;
export const userRoleEnum = pgEnum("user_role", userRoleValues);

export const propertyCategoryValues = ["home", "land", "apartment"] as const;
export const propertyCategoryEnum = pgEnum(
  "property_category",
  propertyCategoryValues,
);

export const listingTypeValues = ["sale", "rent"] as const;
export const listingTypeEnum = pgEnum("listing_type", listingTypeValues);

export const rentIntervalValues = ["monthly", "yearly"] as const;
export const rentIntervalEnum = pgEnum("rent_interval", rentIntervalValues);

export const areaUnitValues = [
  "sqft",
  "acres",
  "ropani",
  "aana",
  "dhur",
] as const;
export const areaUnitEnum = pgEnum("area_unit", areaUnitValues);

export const moderationStatusValues = [
  "pending",
  "approved",
  "rejected",
] as const;
export const moderationStatusEnum = pgEnum(
  "moderation_status",
  moderationStatusValues,
);

export const availabilityStatusValues = [
  "available",
  "reserved",
  "sold",
  "rented",
] as const;
export const availabilityStatusEnum = pgEnum(
  "availability_status",
  availabilityStatusValues,
);

export const mediaTypeValues = ["photo", "video"] as const;
export const mediaTypeEnum = pgEnum("media_type", mediaTypeValues);

export const appointmentStatusValues = [
  "pending",
  "approved",
  "rejected",
  "cancelled",
] as const;
export const appointmentStatusEnum = pgEnum(
  "appointment_status",
  appointmentStatusValues,
);

export const escrowTransferStatusValues = [
  "pending",
  "verified",
  "failed",
  "refunded",
] as const;
export const escrowTransferStatusEnum = pgEnum(
  "escrow_transfer_status",
  escrowTransferStatusValues,
);

export const sellerDecisionStatusValues = [
  "pending",
  "approved",
  "rejected",
] as const;
export const sellerDecisionStatusEnum = pgEnum(
  "seller_decision_status",
  sellerDecisionStatusValues,
);

export const escrowDealStatusValues = [
  "active",
  "completed",
  "rejected",
  "expired",
  "cancelled",
] as const;
export const escrowDealStatusEnum = pgEnum(
  "escrow_deal_status",
  escrowDealStatusValues,
);

export const downPaymentModeValues = ["percent", "amount"] as const;
export const downPaymentModeEnum = pgEnum(
  "down_payment_mode",
  downPaymentModeValues,
);

export const blogCategoryValues = [
  "market_trends",
  "property_deals",
  "buyer_guides",
  "financing",
] as const;
export const blogCategoryEnum = pgEnum("blog_category", blogCategoryValues);

export const blogStatusValues = ["draft", "published"] as const;
export const blogStatusEnum = pgEnum("blog_status", blogStatusValues);
