import { t, type Static } from "elysia";
import {
  AreaUnitSchema,
  CurrencyCodeSchema,
  LatitudeSchema,
  ListingTypeSchema,
  LongitudeSchema,
  MediaTypeSchema,
  NonEmptyTextSchema,
  PropertyCategorySchema,
  PropertyMediaSelectSchema,
  PropertySelectSchema,
  RentIntervalSchema,
  UrlReferenceSchema,
  UuidSchema,
  integerSchema,
  numericStringSchema,
  smallintSchema,
  varcharSchema,
} from "../../db/typebox";
import { UpdatePropertyMediaInputSchema } from "../../services/media.service";
import {
  SellerListingsFilterSchema,
  UpdateListingInputSchema,
  type SearchListingsFilter,
} from "../../services/properties.service";
import { Errors } from "../../services/shared";
import { PaginatedResponseSchema } from "./common.schemas";

export {
  SellerListingsFilterSchema,
  UpdateListingInputSchema,
  UpdatePropertyMediaInputSchema,
};

export const HttpMediaItemInputSchema = t.Object({
  mediaType: MediaTypeSchema,
  url: UrlReferenceSchema,
  thumbnailUrl: t.Optional(t.Nullable(UrlReferenceSchema)),
  altText: t.Optional(t.Nullable(varcharSchema(255, 0))),
  fileSizeBytes: integerSchema({ minimum: 1 }),
  sortOrder: t.Optional(smallintSchema({ minimum: 0 })),
  isPrimary: t.Optional(t.Boolean()),
});
export type HttpMediaItemInput = Static<typeof HttpMediaItemInputSchema>;

export const CreateListingBodySchema = t.Object({
  sellerId: t.Optional(UuidSchema),
  title: varcharSchema(160),
  description: NonEmptyTextSchema,
  category: PropertyCategorySchema,
  subtypeLabel: t.Optional(t.Nullable(varcharSchema(80, 0))),
  listingType: ListingTypeSchema,
  rentInterval: t.Optional(t.Nullable(RentIntervalSchema)),
  currencyCode: t.Optional(CurrencyCodeSchema),
  price: numericStringSchema(15, 2, { positive: true }),
  bookingFeeAmount: numericStringSchema(15, 2),
  bedrooms: t.Optional(t.Nullable(smallintSchema({ minimum: 0 }))),
  bathrooms: t.Optional(t.Nullable(smallintSchema({ minimum: 0 }))),
  parkingSpaces: t.Optional(t.Nullable(smallintSchema({ minimum: 0 }))),
  builtAreaSqft: t.Optional(
    t.Nullable(numericStringSchema(12, 2, { positive: true })),
  ),
  plotAreaValue: t.Optional(
    t.Nullable(numericStringSchema(12, 4, { positive: true })),
  ),
  plotAreaUnit: t.Optional(t.Nullable(AreaUnitSchema)),
  addressLine: varcharSchema(255),
  locality: varcharSchema(120),
  city: varcharSchema(100),
  region: t.Optional(t.Nullable(varcharSchema(100, 0))),
  postalCode: t.Optional(t.Nullable(varcharSchema(20, 0))),
  latitude: LatitudeSchema,
  longitude: LongitudeSchema,
  media: t.Array(HttpMediaItemInputSchema, { minItems: 1 }),
});
export type CreateListingBody = Static<typeof CreateListingBodySchema>;

export const SearchListingsQuerySchema = t.Object({
  location: t.Optional(t.String()),
  category: t.Optional(PropertyCategorySchema),
  listingType: t.Optional(ListingTypeSchema),
  rentInterval: t.Optional(RentIntervalSchema),
  currencyCode: t.Optional(CurrencyCodeSchema),
  minPrice: t.Optional(numericStringSchema(15, 2)),
  maxPrice: t.Optional(numericStringSchema(15, 2)),
  minBedrooms: t.Optional(smallintSchema({ minimum: 0 })),
  minBathrooms: t.Optional(smallintSchema({ minimum: 0 })),
  minAreaSqft: t.Optional(numericStringSchema(14, 2)),
  maxAreaSqft: t.Optional(numericStringSchema(14, 2)),
  isFeatured: t.Optional(t.Boolean()),
  isTitleVerified: t.Optional(t.Boolean()),
  includeReserved: t.Optional(t.Boolean()),
  minLat: t.Optional(LatitudeSchema),
  maxLat: t.Optional(LatitudeSchema),
  minLng: t.Optional(LongitudeSchema),
  maxLng: t.Optional(LongitudeSchema),
  sortBy: t.Optional(
    t.UnionEnum(["newest", "price_asc", "price_desc"] as const, {
      default: undefined,
    }),
  ),
  page: t.Optional(t.Integer({ minimum: 1 })),
  pageSize: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
});
export type SearchListingsQuery = Static<typeof SearchListingsQuerySchema>;

export function toSearchListingsFilter(
  query: SearchListingsQuery,
): SearchListingsFilter {
  const { minLat, maxLat, minLng, maxLng, ...rest } = query;
  const boundValues = [minLat, maxLat, minLng, maxLng];
  const definedCount = boundValues.filter((v) => v !== undefined).length;
  if (definedCount > 0 && definedCount < 4) {
    throw Errors.validation(
      "minLat, maxLat, minLng, and maxLng must all be provided together when filtering by map bounds",
    );
  }
  return {
    ...rest,
    ...(definedCount === 4
      ? {
          mapBounds: {
            minLat: minLat!,
            maxLat: maxLat!,
            minLng: minLng!,
            maxLng: maxLng!,
          },
        }
      : {}),
  };
}

export const AddPropertyMediaBodySchema = t.Object({
  items: t.Array(HttpMediaItemInputSchema, { minItems: 1 }),
});
export type AddPropertyMediaBody = Static<typeof AddPropertyMediaBodySchema>;

export const ReorderPropertyMediaBodySchema = t.Object({
  orderedIds: t.Array(UuidSchema, { minItems: 1 }),
});
export type ReorderPropertyMediaBody = Static<
  typeof ReorderPropertyMediaBodySchema
>;

export const MultipartUploadBodySchema = t.Object({
  file: t.File(),
  folder: t.Optional(
    t.UnionEnum(["properties", "blog", "uploads"] as const, {
      default: undefined,
    }),
  ),
});
export type MultipartUploadBody = Static<typeof MultipartUploadBodySchema>;

export const MultipartPropertyMediaBodySchema = t.Object({
  files: t.Union([t.File(), t.Files()]),
  altText: t.Optional(varcharSchema(255, 0)),
  isPrimaryFirstPhoto: t.Optional(t.Boolean()),
});
export type MultipartPropertyMediaBody = Static<
  typeof MultipartPropertyMediaBodySchema
>;

export const OwnerSummarySchema = t.Object({
  id: UuidSchema,
  accountCode: t.String(),
  fullName: t.String(),
  isVerified: t.Boolean(),
});
export type OwnerSummary = Static<typeof OwnerSummarySchema>;

export const PropertyLocationMapSchema = t.Object({
  addressLine: t.String(),
  locality: t.String(),
  city: t.String(),
  region: t.Nullable(t.String()),
  postalCode: t.Nullable(t.String()),
  latitude: t.String(),
  longitude: t.String(),
});

export const GatedOwnerDetailsSchema = t.Object({
  id: UuidSchema,
  accountCode: t.String(),
  fullName: t.String(),
  isVerified: t.Boolean(),
  isContactUnlocked: t.Boolean(),
  email: t.Nullable(t.String()),
  whatsappNumber: t.Nullable(t.String()),
  whatsappDirectUrl: t.Nullable(t.String()),
});

export const PropertyListItemSchema = t.Object({
  property: PropertySelectSchema,
  primaryMedia: t.Nullable(PropertyMediaSelectSchema),
  ownerSummary: OwnerSummarySchema,
  isWishlisted: t.Boolean(),
});
export type PropertyListItemResponse = Static<typeof PropertyListItemSchema>;

export const PaginatedPropertyListResponseSchema = PaginatedResponseSchema(
  PropertyListItemSchema,
);

export const PropertyDetailResponseSchema = t.Object({
  property: PropertySelectSchema,
  media: t.Array(PropertyMediaSelectSchema),
  map: PropertyLocationMapSchema,
  owner: GatedOwnerDetailsSchema,
  isWishlisted: t.Boolean(),
});
export type PropertyDetailResponse = Static<typeof PropertyDetailResponseSchema>;

export const PropertyMediaListResponseSchema = t.Array(
  PropertyMediaSelectSchema,
);

export const RemoveMediaResponseSchema = t.Object({
  deleted: t.Literal(true),
  promotedPrimaryId: t.Nullable(UuidSchema),
});
export type RemoveMediaResponse = Static<typeof RemoveMediaResponseSchema>;

export const UploadedAssetResponseSchema = t.Object({
  url: UrlReferenceSchema,
  fileSizeBytes: t.Integer({ minimum: 1 }),
  mimeType: t.String(),
  fileName: t.String(),
  mediaType: MediaTypeSchema,
});
export type UploadedAssetResponse = Static<typeof UploadedAssetResponseSchema>;
