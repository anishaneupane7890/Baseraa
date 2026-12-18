import {
  and,
  asc,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  isNull,
  lte,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { t, type Static } from "elysia";
import {
  appointments,
  bookingReservations,
  properties,
  propertyMedia,
  users,
  wishlists,
  type Property,
  type PropertyMedia,
} from "../db/schema";
import {
  AreaUnitSchema,
  AvailabilityStatusSchema,
  CurrencyCodeSchema,
  LatitudeSchema,
  ListingTypeSchema,
  LongitudeSchema,
  MediaTypeSchema,
  ModerationStatusSchema,
  NonEmptyTextSchema,
  PropertyCategorySchema,
  RentIntervalSchema,
  UrlReferenceSchema,
  UuidSchema,
  integerSchema,
  numericStringSchema,
  smallintSchema,
  varcharSchema,
  type AreaUnit,
  type AvailabilityStatus,
  type ListingType,
  type ModerationStatus,
  type PropertyCategory,
  type RentInterval,
} from "../db/typebox";
import {
  Errors,
  appendSlugSuffix,
  buildPaginatedResult,
  buildWhatsappDirectUrl,
  compareMoney,
  computePlotAreaSqft,
  generateListingCode,
  getPgConstraintName,
  isPgErrorCode,
  isUuid,
  normalizePagination,
  resolveServiceContext,
  slugify,
  validateSchema,
  type Actor,
  type PaginatedResult,
  type PaginationQuery,
  type ResolvedServiceContext,
  type ServiceContext,
} from "./shared";

export const MAX_PHOTO_SIZE_BYTES = 10_485_760;

export const MediaItemInputSchema = t.Object({
  mediaType: MediaTypeSchema,
  url: t.Optional(UrlReferenceSchema),
  thumbnailUrl: t.Optional(t.Nullable(UrlReferenceSchema)),
  altText: t.Optional(t.Nullable(varcharSchema(255, 0))),
  fileSizeBytes: t.Optional(integerSchema({ minimum: 1 })),
  sortOrder: t.Optional(smallintSchema({ minimum: 0 })),
  isPrimary: t.Optional(t.Boolean()),
  upload: t.Optional(
    t.Object({
      fileName: varcharSchema(255),
      mimeType: varcharSchema(120),
      bytes: t.Uint8Array(),
    }),
  ),
});
export type MediaItemInput = Static<typeof MediaItemInputSchema>;

export const CreateListingInputSchema = t.Object({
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
  media: t.Array(MediaItemInputSchema, { minItems: 1 }),
});
export type CreateListingInput = Static<typeof CreateListingInputSchema>;

export const UpdateListingInputSchema = t.Object({
  title: t.Optional(varcharSchema(160)),
  description: t.Optional(NonEmptyTextSchema),
  category: t.Optional(PropertyCategorySchema),
  subtypeLabel: t.Optional(t.Nullable(varcharSchema(80, 0))),
  listingType: t.Optional(ListingTypeSchema),
  rentInterval: t.Optional(t.Nullable(RentIntervalSchema)),
  currencyCode: t.Optional(CurrencyCodeSchema),
  price: t.Optional(numericStringSchema(15, 2, { positive: true })),
  bookingFeeAmount: t.Optional(numericStringSchema(15, 2)),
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
  addressLine: t.Optional(varcharSchema(255)),
  locality: t.Optional(varcharSchema(120)),
  city: t.Optional(varcharSchema(100)),
  region: t.Optional(t.Nullable(varcharSchema(100, 0))),
  postalCode: t.Optional(t.Nullable(varcharSchema(20, 0))),
  latitude: t.Optional(LatitudeSchema),
  longitude: t.Optional(LongitudeSchema),
});
export type UpdateListingInput = Static<typeof UpdateListingInputSchema>;

export const SearchListingsFilterSchema = t.Object({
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
  mapBounds: t.Optional(
    t.Object({
      minLat: LatitudeSchema,
      maxLat: LatitudeSchema,
      minLng: LongitudeSchema,
      maxLng: LongitudeSchema,
    }),
  ),
  sortBy: t.Optional(
    t.UnionEnum(["newest", "price_asc", "price_desc"] as const, {
      default: undefined,
    }),
  ),
  page: t.Optional(t.Integer({ minimum: 1 })),
  pageSize: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
});
export type SearchListingsFilter = Static<typeof SearchListingsFilterSchema>;

export const SellerListingsFilterSchema = t.Object({
  sellerId: t.Optional(UuidSchema),
  moderationStatus: t.Optional(ModerationStatusSchema),
  availabilityStatus: t.Optional(AvailabilityStatusSchema),
  page: t.Optional(t.Integer({ minimum: 1 })),
  pageSize: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
});
export type SellerListingsFilter = Static<typeof SellerListingsFilterSchema>;

export interface PropertyLocationMap {
  addressLine: string;
  locality: string;
  city: string;
  region: string | null;
  postalCode: string | null;
  latitude: string;
  longitude: string;
}

export interface GatedOwnerDetails {
  id: string;
  accountCode: string;
  fullName: string;
  isVerified: boolean;
  isContactUnlocked: boolean;
  email: string | null;
  whatsappNumber: string | null;
  whatsappDirectUrl: string | null;
}

export interface PropertyListItem {
  property: Property;
  primaryMedia: PropertyMedia | null;
  ownerSummary: {
    id: string;
    accountCode: string;
    fullName: string;
    isVerified: boolean;
  };
  isWishlisted: boolean;
}

export interface PropertyDetailResult {
  property: Property;
  media: PropertyMedia[];
  map: PropertyLocationMap;
  owner: GatedOwnerDetails;
  isWishlisted: boolean;
}

export interface ResolvedMediaInsert {
  mediaType: "photo" | "video";
  url: string;
  thumbnailUrl: string | null;
  altText: string | null;
  fileSizeBytes: number;
  sortOrder: number;
  isPrimary: boolean;
}

export async function prepareMediaItems(
  items: MediaItemInput[],
  ctx: ResolvedServiceContext,
  options?: { requirePrimaryPhotoIfAnyPhoto?: boolean },
): Promise<ResolvedMediaInsert[]> {
  if (items.length === 0) {
    throw Errors.validation("At least one media item (photo or video) is required");
  }

  let primaryCount = 0;
  const resolved: ResolvedMediaInsert[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i]!;
    let url = item.url;
    let fileSizeBytes = item.fileSizeBytes;

    if (item.upload) {
      const uploaded = await ctx.storage.upload({
        fileName: item.upload.fileName,
        mimeType: item.upload.mimeType,
        bytes: item.upload.bytes,
        folder: "properties",
      });
      url = uploaded.url;
      fileSizeBytes = uploaded.fileSizeBytes;
    }

    if (!url || !fileSizeBytes || fileSizeBytes <= 0) {
      throw Errors.validation(
        `Media item at index ${i} must provide either an upload or a valid url and fileSizeBytes`,
      );
    }

    if (item.mediaType === "photo" && fileSizeBytes > MAX_PHOTO_SIZE_BYTES) {
      throw Errors.validation(
        `Photo at index ${i} exceeds maximum allowed size of ${MAX_PHOTO_SIZE_BYTES} bytes`,
      );
    }

    const isPrimary = Boolean(item.isPrimary);
    if (isPrimary && item.mediaType !== "photo") {
      throw Errors.validation("Only photo media items can be marked as primary");
    }
    if (isPrimary) primaryCount++;

    resolved.push({
      mediaType: item.mediaType,
      url,
      thumbnailUrl: item.thumbnailUrl ?? null,
      altText: item.altText ?? null,
      fileSizeBytes,
      sortOrder: item.sortOrder ?? i,
      isPrimary,
    });
  }

  if (primaryCount > 1) {
    throw Errors.validation("Only one media item can be marked as primary");
  }

  if (options?.requirePrimaryPhotoIfAnyPhoto && primaryCount === 0) {
    const firstPhoto = resolved.find((m) => m.mediaType === "photo");
    if (firstPhoto) {
      firstPhoto.isPrimary = true;
    }
  }

  return resolved;
}

function validateAndComputeSpecs(spec: {
  category: PropertyCategory;
  listingType: ListingType;
  rentInterval: RentInterval | null;
  price: string;
  bookingFeeAmount: string;
  bedrooms: number | null;
  bathrooms: number | null;
  parkingSpaces: number | null;
  builtAreaSqft: string | null;
  plotAreaValue: string | null;
  plotAreaUnit: AreaUnit | null;
}): {
  rentInterval: RentInterval | null;
  bedrooms: number | null;
  bathrooms: number | null;
  parkingSpaces: number | null;
  builtAreaSqft: string | null;
  plotAreaValue: string | null;
  plotAreaUnit: AreaUnit | null;
  plotAreaSqft: string | null;
} {
  if (compareMoney(spec.price, "0.00") <= 0) {
    throw Errors.validation("Property price must be greater than zero");
  }
  if (compareMoney(spec.bookingFeeAmount, "0.00") < 0) {
    throw Errors.validation("Booking fee amount cannot be negative");
  }
  if (compareMoney(spec.bookingFeeAmount, spec.price) > 0) {
    throw Errors.validation(
      "Booking fee amount cannot exceed the property price",
    );
  }

  if (spec.listingType === "rent" && !spec.rentInterval) {
    throw Errors.validation(
      "rentInterval ('monthly' or 'yearly') is required for rental listings",
    );
  }
  if (spec.listingType === "sale" && spec.rentInterval !== null) {
    throw Errors.validation("rentInterval must be null for sale listings");
  }

  const hasPlotVal = spec.plotAreaValue !== null;
  const hasPlotUnit = spec.plotAreaUnit !== null;
  if (hasPlotVal !== hasPlotUnit) {
    throw Errors.validation(
      "plotAreaValue and plotAreaUnit must either both be provided or both be null",
    );
  }

  const plotAreaSqft =
    spec.plotAreaValue !== null && spec.plotAreaUnit !== null
      ? computePlotAreaSqft(spec.plotAreaValue, spec.plotAreaUnit)
      : null;

  if (spec.category === "land") {
    if (
      spec.builtAreaSqft !== null ||
      spec.bedrooms !== null ||
      spec.bathrooms !== null
    ) {
      throw Errors.validation(
        "Land listings cannot specify builtAreaSqft, bedrooms, or bathrooms",
      );
    }
    if (plotAreaSqft === null) {
      throw Errors.validation(
        "Land listings require plotAreaValue and plotAreaUnit",
      );
    }
    return {
      rentInterval: spec.listingType === "rent" ? spec.rentInterval : null,
      bedrooms: null,
      bathrooms: null,
      parkingSpaces: spec.parkingSpaces,
      builtAreaSqft: null,
      plotAreaValue: spec.plotAreaValue,
      plotAreaUnit: spec.plotAreaUnit,
      plotAreaSqft,
    };
  }

  // 'home' | 'apartment'
  if (spec.builtAreaSqft === null) {
    throw Errors.validation(
      `${spec.category} listings require builtAreaSqft > 0`,
    );
  }

  return {
    rentInterval: spec.listingType === "rent" ? spec.rentInterval : null,
    bedrooms: spec.bedrooms,
    bathrooms: spec.bathrooms,
    parkingSpaces: spec.parkingSpaces,
    builtAreaSqft: spec.builtAreaSqft,
    plotAreaValue: spec.plotAreaValue,
    plotAreaUnit: spec.plotAreaUnit,
    plotAreaSqft,
  };
}

export class PropertiesService {
  private readonly ctx: ResolvedServiceContext;

  constructor(ctx?: ServiceContext) {
    this.ctx = resolveServiceContext(ctx);
  }

  /**
   * Creates a property listing with >=1 media items in an atomic transaction.
   * Any unified `'user'` can list properties (becoming `sellerId`).
   */
  async createListing(
    actor: Actor,
    input: CreateListingInput,
  ): Promise<PropertyDetailResult> {
    const data = validateSchema(CreateListingInputSchema, input);

    let sellerId = actor.id;
    if (data.sellerId && data.sellerId !== actor.id) {
      if (actor.role !== "admin") {
        throw Errors.forbidden("Only admins can create listings on behalf of another user");
      }
      sellerId = data.sellerId;
    }

    const [seller] = await this.ctx.db
      .select()
      .from(users)
      .where(and(eq(users.id, sellerId), isNull(users.deletedAt)))
      .limit(1);

    if (!seller) {
      throw Errors.notFound("Listing owner account not found");
    }

    const specs = validateAndComputeSpecs({
      category: data.category,
      listingType: data.listingType,
      rentInterval: data.rentInterval ?? null,
      price: data.price,
      bookingFeeAmount: data.bookingFeeAmount,
      bedrooms: data.bedrooms ?? null,
      bathrooms: data.bathrooms ?? null,
      parkingSpaces: data.parkingSpaces ?? null,
      builtAreaSqft: data.builtAreaSqft ?? null,
      plotAreaValue: data.plotAreaValue ?? null,
      plotAreaUnit: data.plotAreaUnit ?? null,
    });

    const preparedMedia = await prepareMediaItems(data.media, this.ctx, {
      requirePrimaryPhotoIfAnyPhoto: true,
    });

    const now = this.ctx.clock();
    const baseSlug = slugify(data.title);
    const moderationStatus: ModerationStatus =
      actor.role === "admin" ? "approved" : "pending";

    let createdProperty: Property | undefined;
    let createdMedia: PropertyMedia[] = [];

    for (let attempt = 0; attempt < 5; attempt++) {
      const listingCode = generateListingCode();
      const slug =
        attempt === 0 ? baseSlug : appendSlugSuffix(baseSlug, 160);
      try {
        await this.ctx.db.transaction(async (tx) => {
          const [inserted] = await tx
            .insert(properties)
            .values({
              listingCode,
              slug,
              sellerId,
              moderatedBy: actor.role === "admin" ? actor.id : null,
              title: data.title.trim(),
              description: data.description.trim(),
              category: data.category,
              subtypeLabel: data.subtypeLabel ?? null,
              listingType: data.listingType,
              rentInterval: specs.rentInterval,
              currencyCode: data.currencyCode ?? "NPR",
              price: data.price,
              bookingFeeAmount: data.bookingFeeAmount,
              bedrooms: specs.bedrooms,
              bathrooms: specs.bathrooms,
              parkingSpaces: specs.parkingSpaces,
              builtAreaSqft: specs.builtAreaSqft,
              plotAreaValue: specs.plotAreaValue,
              plotAreaUnit: specs.plotAreaUnit,
              plotAreaSqft: specs.plotAreaSqft,
              addressLine: data.addressLine.trim(),
              locality: data.locality.trim(),
              city: data.city.trim(),
              region: data.region ?? null,
              postalCode: data.postalCode ?? null,
              latitude: data.latitude,
              longitude: data.longitude,
              isTitleVerified: false,
              isFeatured: false,
              moderationStatus,
              availabilityStatus: "available",
              moderatedAt: actor.role === "admin" ? now : null,
              createdAt: now,
              updatedAt: now,
            })
            .returning();

          if (!inserted) {
            throw new Error("Failed to insert property listing");
          }

          const insertedMedia = await tx
            .insert(propertyMedia)
            .values(
              preparedMedia.map((m) => ({
                propertyId: inserted.id,
                mediaType: m.mediaType,
                url: m.url,
                thumbnailUrl: m.thumbnailUrl,
                altText: m.altText,
                fileSizeBytes: m.fileSizeBytes,
                sortOrder: m.sortOrder,
                isPrimary: m.isPrimary,
                createdAt: now,
              })),
            )
            .returning();

          createdProperty = inserted;
          createdMedia = insertedMedia.sort(
            (a, b) => a.sortOrder - b.sortOrder,
          );
        });
        break;
      } catch (err) {
        if (isPgErrorCode(err, "23505")) {
          const constraint = getPgConstraintName(err);
          if (
            (constraint === "uq_properties_slug" ||
              constraint === "uq_properties_listing_code") &&
            attempt < 4
          ) {
            continue;
          }
        }
        throw err;
      }
    }

    if (!createdProperty) {
      throw Errors.conflict("Unable to allocate unique listing code or slug");
    }

    return this.buildDetailResult(createdProperty, createdMedia, seller, true, false);
  }

  /**
   * Public directory search supporting location FTS/text matching, price range,
   * category, buy/rent, room counts, area range, and map viewport bounds.
   */
  async searchListings(
    filters?: SearchListingsFilter,
    viewer?: Actor | null,
  ): Promise<PaginatedResult<PropertyListItem>> {
    const parsed = validateSchema(SearchListingsFilterSchema, filters ?? {});
    const { page, pageSize, offset } = normalizePagination(parsed);

    if (
      parsed.minPrice &&
      parsed.maxPrice &&
      compareMoney(parsed.minPrice, parsed.maxPrice) > 0
    ) {
      throw Errors.validation("minPrice cannot be greater than maxPrice");
    }

    const conditions: SQL[] = [
      isNull(properties.deletedAt),
      eq(properties.moderationStatus, "approved"),
      parsed.includeReserved
        ? inArray(properties.availabilityStatus, ["available", "reserved"])
        : eq(properties.availabilityStatus, "available"),
    ];

    if (parsed.category) {
      conditions.push(eq(properties.category, parsed.category));
    }
    if (parsed.listingType) {
      conditions.push(eq(properties.listingType, parsed.listingType));
    }
    if (parsed.rentInterval) {
      conditions.push(eq(properties.rentInterval, parsed.rentInterval));
    }
    if (parsed.currencyCode) {
      conditions.push(eq(properties.currencyCode, parsed.currencyCode));
    }
    if (parsed.minPrice) {
      conditions.push(gte(properties.price, parsed.minPrice));
    }
    if (parsed.maxPrice) {
      conditions.push(lte(properties.price, parsed.maxPrice));
    }
    if (parsed.minBedrooms !== undefined) {
      conditions.push(gte(properties.bedrooms, parsed.minBedrooms));
    }
    if (parsed.minBathrooms !== undefined) {
      conditions.push(gte(properties.bathrooms, parsed.minBathrooms));
    }
    if (parsed.minAreaSqft) {
      conditions.push(
        sql`COALESCE(${properties.builtAreaSqft}, ${properties.plotAreaSqft}) >= ${parsed.minAreaSqft}::numeric`,
      );
    }
    if (parsed.maxAreaSqft) {
      conditions.push(
        sql`COALESCE(${properties.builtAreaSqft}, ${properties.plotAreaSqft}) <= ${parsed.maxAreaSqft}::numeric`,
      );
    }
    if (parsed.isFeatured !== undefined) {
      conditions.push(eq(properties.isFeatured, parsed.isFeatured));
    }
    if (parsed.isTitleVerified !== undefined) {
      conditions.push(eq(properties.isTitleVerified, parsed.isTitleVerified));
    }
    if (parsed.mapBounds) {
      conditions.push(
        gte(properties.latitude, parsed.mapBounds.minLat),
        lte(properties.latitude, parsed.mapBounds.maxLat),
        gte(properties.longitude, parsed.mapBounds.minLng),
        lte(properties.longitude, parsed.mapBounds.maxLng),
      );
    }
    if (parsed.location && parsed.location.trim().length > 0) {
      const q = parsed.location.trim();
      const pattern = `%${q}%`;
      conditions.push(
        or(
          sql`to_tsvector('simple', coalesce(${properties.title}, '') || ' ' || coalesce(${properties.locality}, '') || ' ' || coalesce(${properties.city}, '') || ' ' || coalesce(${properties.addressLine}, '')) @@ plainto_tsquery('simple', ${q})`,
          ilike(properties.title, pattern),
          ilike(properties.locality, pattern),
          ilike(properties.city, pattern),
          ilike(properties.region, pattern),
          ilike(properties.addressLine, pattern),
        )!,
      );
    }

    const whereClause = and(...conditions);

    const orderByClause =
      parsed.sortBy === "price_asc"
        ? [asc(properties.price), desc(properties.createdAt)]
        : parsed.sortBy === "price_desc"
          ? [desc(properties.price), desc(properties.createdAt)]
          : [desc(properties.createdAt)];

    const [countRow] = await this.ctx.db
      .select({ count: sql<number>`count(*)::int` })
      .from(properties)
      .where(whereClause);

    const total = countRow?.count ?? 0;
    if (total === 0) {
      return buildPaginatedResult([], 0, page, pageSize);
    }

    const rows = await this.ctx.db
      .select({
        property: properties,
        seller: {
          id: users.id,
          accountCode: users.accountCode,
          fullName: users.fullName,
          isVerified: users.isVerified,
        },
      })
      .from(properties)
      .innerJoin(users, eq(properties.sellerId, users.id))
      .where(whereClause)
      .orderBy(...orderByClause)
      .limit(pageSize)
      .offset(offset);

    const propertyIds = rows.map((r) => r.property.id);
    const primaryMediaMap = await this.fetchPrimaryMediaMap(propertyIds);
    const wishlistedIds = viewer
      ? await this.fetchWishlistedSet(viewer.id, propertyIds)
      : new Set<string>();

    const items: PropertyListItem[] = rows.map((r) => ({
      property: r.property,
      primaryMedia: primaryMediaMap.get(r.property.id) ?? null,
      ownerSummary: r.seller,
      isWishlisted: wishlistedIds.has(r.property.id),
    }));

    return buildPaginatedResult(items, total, page, pageSize);
  }

  /**
   * Returns full listing details, sorted media gallery, embedded map coordinates,
   * and owner details with contact/WhatsApp strictly gated behind verified booking fee
   * (unless the viewer is the listing owner or an admin).
   */
  async getListingDetail(
    idOrSlug: string,
    viewer?: Actor | null,
  ): Promise<PropertyDetailResult> {
    const key = idOrSlug.trim();
    if (!key) {
      throw Errors.validation("Property identifier is required");
    }

    const condition = isUuid(key)
      ? eq(properties.id, key)
      : eq(properties.slug, key);

    const [row] = await this.ctx.db
      .select({
        property: properties,
        seller: users,
      })
      .from(properties)
      .innerJoin(users, eq(properties.sellerId, users.id))
      .where(and(condition, isNull(properties.deletedAt)))
      .limit(1);

    if (!row) {
      throw Errors.notFound("Property listing not found");
    }

    const { property, seller } = row;
    const isOwnerOrAdmin =
      viewer !== undefined &&
      viewer !== null &&
      (viewer.role === "admin" || viewer.id === property.sellerId);

    if (property.moderationStatus !== "approved" && !isOwnerOrAdmin) {
      throw Errors.notFound("Property listing not found");
    }

    const media = await this.ctx.db
      .select()
      .from(propertyMedia)
      .where(eq(propertyMedia.propertyId, property.id))
      .orderBy(asc(propertyMedia.sortOrder), asc(propertyMedia.createdAt));

    let isContactUnlocked = isOwnerOrAdmin;
    if (!isContactUnlocked && viewer) {
      const verifiedBookings = await this.ctx.db
        .select({ id: bookingReservations.id })
        .from(bookingReservations)
        .where(
          and(
            eq(bookingReservations.propertyId, property.id),
            eq(bookingReservations.buyerId, viewer.id),
            eq(bookingReservations.transferStatus, "verified"),
          ),
        )
        .limit(1);
      isContactUnlocked = verifiedBookings.length > 0;
    }

    let isWishlisted = false;
    if (viewer) {
      const saved = await this.ctx.db
        .select({ propertyId: wishlists.propertyId })
        .from(wishlists)
        .where(
          and(
            eq(wishlists.buyerId, viewer.id),
            eq(wishlists.propertyId, property.id),
          ),
        )
        .limit(1);
      isWishlisted = saved.length > 0;
    }

    return this.buildDetailResult(
      property,
      media,
      seller,
      isContactUnlocked,
      isWishlisted,
    );
  }

  async listSellerListings(
    actor: Actor,
    filters?: SellerListingsFilter,
  ): Promise<PaginatedResult<PropertyListItem>> {
    const parsed = validateSchema(SellerListingsFilterSchema, filters ?? {});
    const { page, pageSize, offset } = normalizePagination(parsed);

    const targetSellerId =
      actor.role === "admin" && parsed.sellerId ? parsed.sellerId : actor.id;

    if (parsed.sellerId && parsed.sellerId !== actor.id && actor.role !== "admin") {
      throw Errors.forbidden("Cannot inspect another user's seller listings");
    }

    const conditions: SQL[] = [
      eq(properties.sellerId, targetSellerId),
      isNull(properties.deletedAt),
    ];
    if (parsed.moderationStatus) {
      conditions.push(eq(properties.moderationStatus, parsed.moderationStatus));
    }
    if (parsed.availabilityStatus) {
      conditions.push(
        eq(properties.availabilityStatus, parsed.availabilityStatus),
      );
    }

    const whereClause = and(...conditions);

    const [countRow] = await this.ctx.db
      .select({ count: sql<number>`count(*)::int` })
      .from(properties)
      .where(whereClause);

    const total = countRow?.count ?? 0;
    if (total === 0) {
      return buildPaginatedResult([], 0, page, pageSize);
    }

    const rows = await this.ctx.db
      .select({
        property: properties,
        seller: {
          id: users.id,
          accountCode: users.accountCode,
          fullName: users.fullName,
          isVerified: users.isVerified,
        },
      })
      .from(properties)
      .innerJoin(users, eq(properties.sellerId, users.id))
      .where(whereClause)
      .orderBy(desc(properties.createdAt))
      .limit(pageSize)
      .offset(offset);

    const propertyIds = rows.map((r) => r.property.id);
    const primaryMediaMap = await this.fetchPrimaryMediaMap(propertyIds);

    const items: PropertyListItem[] = rows.map((r) => ({
      property: r.property,
      primaryMedia: primaryMediaMap.get(r.property.id) ?? null,
      ownerSummary: r.seller,
      isWishlisted: false,
    }));

    return buildPaginatedResult(items, total, page, pageSize);
  }

  /**
   * Updates listing fields. Owner edits on an approved/rejected listing reset
   * `moderationStatus` back to `'pending'`; Admin edits preserve moderation state.
   */
  async updateListing(
    actor: Actor,
    propertyId: string,
    input: UpdateListingInput,
  ): Promise<PropertyDetailResult> {
    validateSchema(UuidSchema, propertyId);
    const patch = validateSchema(UpdateListingInputSchema, input);

    const [existingRow] = await this.ctx.db
      .select({ property: properties, seller: users })
      .from(properties)
      .innerJoin(users, eq(properties.sellerId, users.id))
      .where(and(eq(properties.id, propertyId), isNull(properties.deletedAt)))
      .limit(1);

    if (!existingRow) {
      throw Errors.notFound("Property listing not found");
    }

    const { property, seller } = existingRow;
    if (actor.role !== "admin" && actor.id !== property.sellerId) {
      throw Errors.forbidden("Only the property owner or an admin can update this listing");
    }

    const locksTerms =
      patch.price !== undefined ||
      patch.bookingFeeAmount !== undefined ||
      patch.currencyCode !== undefined ||
      patch.listingType !== undefined ||
      patch.rentInterval !== undefined ||
      patch.category !== undefined;

    if (locksTerms) {
      if (property.availabilityStatus !== "available") {
        throw Errors.conflict(
          `Cannot modify pricing or core terms while property is '${property.availabilityStatus}'`,
        );
      }
      const activeBookings = await this.ctx.db
        .select({ id: bookingReservations.id })
        .from(bookingReservations)
        .where(
          and(
            eq(bookingReservations.propertyId, property.id),
            eq(bookingReservations.dealStatus, "active"),
          ),
        )
        .limit(1);
      if (activeBookings.length > 0) {
        throw Errors.conflict(
          "Cannot modify pricing or core terms while an active escrow reservation exists",
        );
      }
    }

    const nextCategory = patch.category ?? property.category;
    const nextListingType = patch.listingType ?? property.listingType;
    const nextRentInterval =
      patch.rentInterval !== undefined
        ? patch.rentInterval
        : nextListingType === "sale"
          ? null
          : property.rentInterval;

    const specs = validateAndComputeSpecs({
      category: nextCategory,
      listingType: nextListingType,
      rentInterval: nextRentInterval,
      price: patch.price ?? property.price,
      bookingFeeAmount: patch.bookingFeeAmount ?? property.bookingFeeAmount,
      bedrooms:
        patch.bedrooms !== undefined
          ? patch.bedrooms
          : nextCategory === "land"
            ? null
            : property.bedrooms,
      bathrooms:
        patch.bathrooms !== undefined
          ? patch.bathrooms
          : nextCategory === "land"
            ? null
            : property.bathrooms,
      parkingSpaces:
        patch.parkingSpaces !== undefined
          ? patch.parkingSpaces
          : property.parkingSpaces,
      builtAreaSqft:
        patch.builtAreaSqft !== undefined
          ? patch.builtAreaSqft
          : nextCategory === "land"
            ? null
            : property.builtAreaSqft,
      plotAreaValue:
        patch.plotAreaValue !== undefined
          ? patch.plotAreaValue
          : property.plotAreaValue,
      plotAreaUnit:
        patch.plotAreaUnit !== undefined
          ? patch.plotAreaUnit
          : property.plotAreaUnit,
    });

    const now = this.ctx.clock();
    const shouldResetModeration =
      actor.role !== "admin" && property.moderationStatus !== "pending";

    const [updated] = await this.ctx.db
      .update(properties)
      .set({
        title: patch.title !== undefined ? patch.title.trim() : property.title,
        description:
          patch.description !== undefined
            ? patch.description.trim()
            : property.description,
        category: nextCategory,
        subtypeLabel:
          patch.subtypeLabel !== undefined
            ? patch.subtypeLabel
            : property.subtypeLabel,
        listingType: nextListingType,
        rentInterval: specs.rentInterval,
        currencyCode: patch.currencyCode ?? property.currencyCode,
        price: patch.price ?? property.price,
        bookingFeeAmount: patch.bookingFeeAmount ?? property.bookingFeeAmount,
        bedrooms: specs.bedrooms,
        bathrooms: specs.bathrooms,
        parkingSpaces: specs.parkingSpaces,
        builtAreaSqft: specs.builtAreaSqft,
        plotAreaValue: specs.plotAreaValue,
        plotAreaUnit: specs.plotAreaUnit,
        plotAreaSqft: specs.plotAreaSqft,
        addressLine:
          patch.addressLine !== undefined
            ? patch.addressLine.trim()
            : property.addressLine,
        locality:
          patch.locality !== undefined
            ? patch.locality.trim()
            : property.locality,
        city: patch.city !== undefined ? patch.city.trim() : property.city,
        region: patch.region !== undefined ? patch.region : property.region,
        postalCode:
          patch.postalCode !== undefined
            ? patch.postalCode
            : property.postalCode,
        latitude: patch.latitude ?? property.latitude,
        longitude: patch.longitude ?? property.longitude,
        moderationStatus: shouldResetModeration
          ? "pending"
          : property.moderationStatus,
        moderatedBy: shouldResetModeration ? null : property.moderatedBy,
        moderatedAt: shouldResetModeration ? null : property.moderatedAt,
        updatedAt: now,
      })
      .where(and(eq(properties.id, property.id), isNull(properties.deletedAt)))
      .returning();

    if (!updated) {
      throw Errors.notFound("Property listing not found");
    }

    const media = await this.ctx.db
      .select()
      .from(propertyMedia)
      .where(eq(propertyMedia.propertyId, updated.id))
      .orderBy(asc(propertyMedia.sortOrder), asc(propertyMedia.createdAt));

    return this.buildDetailResult(updated, media, seller, true, false);
  }

  async softDeleteListing(
    actor: Actor,
    propertyId: string,
  ): Promise<{ deleted: true; deletedAt: Date }> {
    validateSchema(UuidSchema, propertyId);

    const now = this.ctx.clock();

    await this.ctx.db.transaction(async (tx) => {
      const [property] = await tx
        .select()
        .from(properties)
        .where(and(eq(properties.id, propertyId), isNull(properties.deletedAt)))
        .limit(1);

      if (!property) {
        throw Errors.notFound("Property listing not found");
      }

      if (actor.role !== "admin" && actor.id !== property.sellerId) {
        throw Errors.forbidden("Only the listing owner or an admin can delete this listing");
      }

      if (property.availabilityStatus === "reserved") {
        throw Errors.precondition(
          "Cannot delete a listing while it is reserved in escrow",
        );
      }

      const activeBookings = await tx
        .select({ id: bookingReservations.id })
        .from(bookingReservations)
        .where(
          and(
            eq(bookingReservations.propertyId, propertyId),
            eq(bookingReservations.dealStatus, "active"),
          ),
        )
        .limit(1);

      if (activeBookings.length > 0) {
        throw Errors.precondition(
          "Cannot delete a listing with an active booking reservation",
        );
      }

      await tx
        .update(appointments)
        .set({ status: "cancelled", updatedAt: now })
        .where(
          and(
            eq(appointments.propertyId, propertyId),
            inArray(appointments.status, ["pending", "approved"]),
          ),
        );

      await tx
        .update(properties)
        .set({ deletedAt: now, updatedAt: now })
        .where(eq(properties.id, propertyId));
    });

    return { deleted: true, deletedAt: now };
  }

  private async fetchPrimaryMediaMap(
    propertyIds: string[],
  ): Promise<Map<string, PropertyMedia>> {
    const result = new Map<string, PropertyMedia>();
    if (propertyIds.length === 0) return result;

    const rows = await this.ctx.db
      .select()
      .from(propertyMedia)
      .where(inArray(propertyMedia.propertyId, propertyIds))
      .orderBy(
        desc(propertyMedia.isPrimary),
        asc(propertyMedia.sortOrder),
        asc(propertyMedia.createdAt),
      );

    for (const row of rows) {
      if (!result.has(row.propertyId)) {
        result.set(row.propertyId, row);
      }
    }
    return result;
  }

  private async fetchWishlistedSet(
    buyerId: string,
    propertyIds: string[],
  ): Promise<Set<string>> {
    if (propertyIds.length === 0) return new Set();
    const rows = await this.ctx.db
      .select({ propertyId: wishlists.propertyId })
      .from(wishlists)
      .where(
        and(
          eq(wishlists.buyerId, buyerId),
          inArray(wishlists.propertyId, propertyIds),
        ),
      );
    return new Set(rows.map((r) => r.propertyId));
  }

  private buildDetailResult(
    property: Property,
    media: PropertyMedia[],
    seller: {
      id: string;
      accountCode: string;
      fullName: string;
      email: string;
      whatsappNumber: string | null;
      isVerified: boolean;
    },
    isContactUnlocked: boolean,
    isWishlisted: boolean,
  ): PropertyDetailResult {
    return {
      property,
      media,
      map: {
        addressLine: property.addressLine,
        locality: property.locality,
        city: property.city,
        region: property.region,
        postalCode: property.postalCode,
        latitude: property.latitude,
        longitude: property.longitude,
      },
      owner: {
        id: seller.id,
        accountCode: seller.accountCode,
        fullName: seller.fullName,
        isVerified: seller.isVerified,
        isContactUnlocked,
        email: isContactUnlocked ? seller.email : null,
        whatsappNumber: isContactUnlocked ? seller.whatsappNumber : null,
        whatsappDirectUrl:
          isContactUnlocked && seller.whatsappNumber
            ? buildWhatsappDirectUrl(seller.whatsappNumber, {
                listingCode: property.listingCode,
                title: property.title,
              })
            : null,
      },
      isWishlisted,
    };
  }
}

export function createPropertiesService(
  ctx?: ServiceContext,
): PropertiesService {
  return new PropertiesService(ctx);
}
