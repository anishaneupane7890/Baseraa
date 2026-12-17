import { t, type Static } from "elysia";
import {
  AreaUnitSchema,
  AvailabilityStatusSchema,
  ListingTypeSchema,
  MediaTypeSchema,
  ModerationStatusSchema,
  PropertyCategorySchema,
  RentIntervalSchema,
} from "./enums";
import {
  CurrencyCodeSchema,
  LatitudeSchema,
  LongitudeSchema,
  NonEmptyTextSchema,
  NullableTimestampSchema,
  TimestampSchema,
  UrlReferenceSchema,
  UuidSchema,
  integerSchema,
  makeInsertSchema,
  makeUpdateSchema,
  numericStringSchema,
  smallintSchema,
  varcharSchema,
} from "./shared";

export const PropertySelectSchema = t.Object({
  id: UuidSchema,
  listingCode: varcharSchema(24),
  slug: varcharSchema(160),
  sellerId: UuidSchema,
  moderatedBy: t.Nullable(UuidSchema),
  title: varcharSchema(160),
  description: NonEmptyTextSchema,
  category: PropertyCategorySchema,
  subtypeLabel: t.Nullable(varcharSchema(80, 0)),
  listingType: ListingTypeSchema,
  rentInterval: t.Nullable(RentIntervalSchema),
  currencyCode: CurrencyCodeSchema,
  price: numericStringSchema(15, 2, { positive: true }),
  bookingFeeAmount: numericStringSchema(15, 2),
  bedrooms: t.Nullable(smallintSchema({ minimum: 0 })),
  bathrooms: t.Nullable(smallintSchema({ minimum: 0 })),
  parkingSpaces: t.Nullable(smallintSchema({ minimum: 0 })),
  builtAreaSqft: t.Nullable(numericStringSchema(12, 2, { positive: true })),
  plotAreaValue: t.Nullable(numericStringSchema(12, 4, { positive: true })),
  plotAreaUnit: t.Nullable(AreaUnitSchema),
  plotAreaSqft: t.Nullable(numericStringSchema(14, 2, { positive: true })),
  addressLine: varcharSchema(255),
  locality: varcharSchema(120),
  city: varcharSchema(100),
  region: t.Nullable(varcharSchema(100, 0)),
  postalCode: t.Nullable(varcharSchema(20, 0)),
  latitude: LatitudeSchema,
  longitude: LongitudeSchema,
  isTitleVerified: t.Boolean(),
  isFeatured: t.Boolean(),
  moderationStatus: ModerationStatusSchema,
  availabilityStatus: AvailabilityStatusSchema,
  moderatedAt: NullableTimestampSchema,
  createdAt: TimestampSchema,
  updatedAt: TimestampSchema,
  deletedAt: NullableTimestampSchema,
});

export const PropertyInsertSchema = makeInsertSchema(PropertySelectSchema, [
  "id",
  "moderatedBy",
  "subtypeLabel",
  "rentInterval",
  "currencyCode",
  "bedrooms",
  "bathrooms",
  "parkingSpaces",
  "builtAreaSqft",
  "plotAreaValue",
  "plotAreaUnit",
  "plotAreaSqft",
  "region",
  "postalCode",
  "isTitleVerified",
  "isFeatured",
  "moderationStatus",
  "availabilityStatus",
  "moderatedAt",
  "createdAt",
  "updatedAt",
  "deletedAt",
]);

export const PropertyUpdateSchema = makeUpdateSchema(PropertySelectSchema, [
  "id",
  "sellerId",
  "createdAt",
]);

export type PropertySelect = Static<typeof PropertySelectSchema>;
export type PropertyInsert = Static<typeof PropertyInsertSchema>;
export type PropertyUpdate = Static<typeof PropertyUpdateSchema>;

export const PropertyMediaSelectSchema = t.Object({
  id: UuidSchema,
  propertyId: UuidSchema,
  mediaType: MediaTypeSchema,
  url: UrlReferenceSchema,
  thumbnailUrl: t.Nullable(UrlReferenceSchema),
  altText: t.Nullable(varcharSchema(255, 0)),
  fileSizeBytes: integerSchema({ minimum: 1 }),
  sortOrder: smallintSchema({ minimum: 0 }),
  isPrimary: t.Boolean(),
  createdAt: TimestampSchema,
});

export const PropertyMediaInsertSchema = makeInsertSchema(
  PropertyMediaSelectSchema,
  ["id", "thumbnailUrl", "altText", "sortOrder", "isPrimary", "createdAt"],
);

export const PropertyMediaUpdateSchema = makeUpdateSchema(
  PropertyMediaSelectSchema,
  ["id", "propertyId", "createdAt"],
);

export type PropertyMediaSelect = Static<typeof PropertyMediaSelectSchema>;
export type PropertyMediaInsert = Static<typeof PropertyMediaInsertSchema>;
export type PropertyMediaUpdate = Static<typeof PropertyMediaUpdateSchema>;

export const WishlistSelectSchema = t.Object({
  buyerId: UuidSchema,
  propertyId: UuidSchema,
  createdAt: TimestampSchema,
});

export const WishlistInsertSchema = makeInsertSchema(WishlistSelectSchema, [
  "createdAt",
]);

export const WishlistKeySchema = t.Pick(WishlistSelectSchema, [
  "buyerId",
  "propertyId",
]);

export type WishlistSelect = Static<typeof WishlistSelectSchema>;
export type WishlistInsert = Static<typeof WishlistInsertSchema>;
export type WishlistKey = Static<typeof WishlistKeySchema>;
