import { pgEnum } from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", ["buyer", "seller", "admin"]);

export const propertyCategoryEnum = pgEnum("property_category", [
  "home",
  "land",
  "apartment",
]);

export const listingTypeEnum = pgEnum("listing_type", ["sale", "rent"]);

export const rentIntervalEnum = pgEnum("rent_interval", ["monthly", "yearly"]);

export const areaUnitEnum = pgEnum("area_unit", [
  "sqft",
  "acres",
  "ropani",
  "aana",
  "dhur",
]);

export const moderationStatusEnum = pgEnum("moderation_status", [
  "pending",
  "approved",
  "rejected",
]);

export const availabilityStatusEnum = pgEnum("availability_status", [
  "available",
  "reserved",
  "sold",
  "rented",
]);

export const mediaTypeEnum = pgEnum("media_type", ["photo", "video"]);

export const appointmentStatusEnum = pgEnum("appointment_status", [
  "pending",
  "approved",
  "rejected",
  "cancelled",
]);

export const escrowTransferStatusEnum = pgEnum("escrow_transfer_status", [
  "pending",
  "verified",
  "failed",
  "refunded",
]);

export const sellerDecisionStatusEnum = pgEnum("seller_decision_status", [
  "pending",
  "approved",
  "rejected",
]);

export const downPaymentModeEnum = pgEnum("down_payment_mode", [
  "percent",
  "amount",
]);

export const blogCategoryEnum = pgEnum("blog_category", [
  "market_trends",
  "property_deals",
  "buyer_guides",
  "financing",
]);

export const blogStatusEnum = pgEnum("blog_status", ["draft", "published"]);
