import { sql } from "drizzle-orm";
import {
  boolean,
  char,
  check,
  foreignKey,
  index,
  integer,
  numeric,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import {
  areaUnitEnum,
  availabilityStatusEnum,
  listingTypeEnum,
  mediaTypeEnum,
  moderationStatusEnum,
  propertyCategoryEnum,
  rentIntervalEnum,
} from "./enums";
import { users } from "./users";

export const properties = pgTable(
  "properties",
  {
    id: uuid("id")
      .notNull()
      .default(sql`uuidv7()`),
    listingCode: varchar("listing_code", { length: 24 }).notNull(),
    slug: varchar("slug", { length: 160 }).notNull(),
    sellerId: uuid("seller_id").notNull(),
    moderatedBy: uuid("moderated_by"),
    title: varchar("title", { length: 160 }).notNull(),
    description: text("description").notNull(),
    category: propertyCategoryEnum("category").notNull(),
    subtypeLabel: varchar("subtype_label", { length: 80 }),
    listingType: listingTypeEnum("listing_type").notNull(),
    rentInterval: rentIntervalEnum("rent_interval"),
    currencyCode: char("currency_code", { length: 3 })
      .notNull()
      .default("NPR"),
    price: numeric("price", { precision: 15, scale: 2 }).notNull(),
    bookingFeeAmount: numeric("booking_fee_amount", {
      precision: 15,
      scale: 2,
    }).notNull(),
    bedrooms: smallint("bedrooms"),
    bathrooms: smallint("bathrooms"),
    parkingSpaces: smallint("parking_spaces"),
    builtAreaSqft: numeric("built_area_sqft", { precision: 12, scale: 2 }),
    plotAreaValue: numeric("plot_area_value", { precision: 12, scale: 4 }),
    plotAreaUnit: areaUnitEnum("plot_area_unit"),
    plotAreaSqft: numeric("plot_area_sqft", { precision: 14, scale: 2 }),
    addressLine: varchar("address_line", { length: 255 }).notNull(),
    locality: varchar("locality", { length: 120 }).notNull(),
    city: varchar("city", { length: 100 }).notNull(),
    region: varchar("region", { length: 100 }),
    postalCode: varchar("postal_code", { length: 20 }),
    latitude: numeric("latitude", { precision: 9, scale: 6 }).notNull(),
    longitude: numeric("longitude", { precision: 9, scale: 6 }).notNull(),
    isTitleVerified: boolean("is_title_verified").notNull().default(false),
    isFeatured: boolean("is_featured").notNull().default(false),
    moderationStatus: moderationStatusEnum("moderation_status")
      .notNull()
      .default("pending"),
    availabilityStatus: availabilityStatusEnum("availability_status")
      .notNull()
      .default("available"),
    moderatedAt: timestamp("moderated_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    primaryKey({ name: "pk_properties", columns: [t.id] }),
    foreignKey({
      name: "fk_properties_seller",
      columns: [t.sellerId],
      foreignColumns: [users.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "fk_properties_moderator",
      columns: [t.moderatedBy],
      foreignColumns: [users.id],
    }).onDelete("set null"),
    unique("uq_properties_listing_code").on(t.listingCode),
    unique("uq_properties_slug").on(t.slug),
    check(
      "ck_properties_prices",
      sql`${t.price} > 0 AND ${t.bookingFeeAmount} >= 0 AND ${t.bookingFeeAmount} <= ${t.price}`,
    ),
    check("ck_properties_currency", sql`${t.currencyCode} ~ '^[A-Z]{3}$'`),
    check(
      "ck_properties_rent_interval",
      sql`(${t.listingType} = 'sale' AND ${t.rentInterval} IS NULL) OR (${t.listingType} = 'rent' AND ${t.rentInterval} IS NOT NULL)`,
    ),
    check(
      "ck_properties_category_specs",
      sql`(${t.category} = 'land' AND ${t.builtAreaSqft} IS NULL AND ${t.plotAreaSqft} IS NOT NULL AND ${t.bedrooms} IS NULL AND ${t.bathrooms} IS NULL) OR (${t.category} IN ('home', 'apartment') AND ${t.builtAreaSqft} > 0)`,
    ),
    check(
      "ck_properties_plot_area_consistency",
      sql`(${t.plotAreaValue} IS NULL AND ${t.plotAreaUnit} IS NULL AND ${t.plotAreaSqft} IS NULL) OR (${t.plotAreaValue} > 0 AND ${t.plotAreaUnit} IS NOT NULL AND ${t.plotAreaSqft} > 0)`,
    ),
    check(
      "ck_properties_room_counts",
      sql`(${t.bedrooms} IS NULL OR ${t.bedrooms} >= 0) AND (${t.bathrooms} IS NULL OR ${t.bathrooms} >= 0) AND (${t.parkingSpaces} IS NULL OR ${t.parkingSpaces} >= 0)`,
    ),
    check(
      "ck_properties_coords",
      sql`${t.latitude} BETWEEN -90 AND 90 AND ${t.longitude} BETWEEN -180 AND 180`,
    ),
    index("idx_properties_directory_filter")
      .on(t.listingType, t.category, t.currencyCode, t.price)
      .where(
        sql`${t.moderationStatus} = 'approved' AND ${t.availabilityStatus} = 'available' AND ${t.deletedAt} IS NULL`,
      ),
    index("idx_properties_newest")
      .on(t.createdAt.desc())
      .where(
        sql`${t.moderationStatus} = 'approved' AND ${t.availabilityStatus} = 'available' AND ${t.deletedAt} IS NULL`,
      ),
    index("idx_properties_featured")
      .on(t.createdAt.desc())
      .where(
        sql`${t.isFeatured} = true AND ${t.moderationStatus} = 'approved' AND ${t.deletedAt} IS NULL`,
      ),
    index("idx_properties_map_bounds")
      .on(t.latitude, t.longitude)
      .where(
        sql`${t.moderationStatus} = 'approved' AND ${t.deletedAt} IS NULL`,
      ),
    index("idx_properties_location_fts")
      .using(
        "gin",
        sql`to_tsvector('simple', coalesce(${t.title}, '') || ' ' || coalesce(${t.locality}, '') || ' ' || coalesce(${t.city}, '') || ' ' || coalesce(${t.addressLine}, ''))`,
      )
      .where(sql`${t.deletedAt} IS NULL`),
    index("idx_properties_seller")
      .on(t.sellerId, t.createdAt.desc())
      .where(sql`${t.deletedAt} IS NULL`),
    index("idx_properties_moderation")
      .on(t.moderationStatus, t.createdAt.desc())
      .where(sql`${t.deletedAt} IS NULL`),
  ],
);

export const propertyMedia = pgTable(
  "property_media",
  {
    id: uuid("id")
      .notNull()
      .default(sql`uuidv7()`),
    propertyId: uuid("property_id").notNull(),
    mediaType: mediaTypeEnum("media_type").notNull(),
    url: text("url").notNull(),
    thumbnailUrl: text("thumbnail_url"),
    altText: varchar("alt_text", { length: 255 }),
    fileSizeBytes: integer("file_size_bytes").notNull(),
    sortOrder: smallint("sort_order").notNull().default(0),
    isPrimary: boolean("is_primary").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ name: "pk_property_media", columns: [t.id] }),
    foreignKey({
      name: "fk_property_media_property",
      columns: [t.propertyId],
      foreignColumns: [properties.id],
    }).onDelete("cascade"),
    check(
      "ck_property_media_size",
      sql`${t.fileSizeBytes} > 0 AND (${t.mediaType} = 'video' OR ${t.fileSizeBytes} <= 10485760)`,
    ),
    check(
      "ck_property_media_primary_photo",
      sql`NOT ${t.isPrimary} OR ${t.mediaType} = 'photo'`,
    ),
    check("ck_property_media_sort", sql`${t.sortOrder} >= 0`),
    index("idx_property_media_gallery").on(
      t.propertyId,
      t.mediaType,
      t.sortOrder,
    ),
    uniqueIndex("uq_idx_property_media_primary")
      .on(t.propertyId)
      .where(sql`${t.isPrimary} = true`),
  ],
);

export const wishlists = pgTable(
  "wishlists",
  {
    buyerId: uuid("buyer_id").notNull(),
    propertyId: uuid("property_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ name: "pk_wishlists", columns: [t.buyerId, t.propertyId] }),
    foreignKey({
      name: "fk_wishlists_buyer",
      columns: [t.buyerId],
      foreignColumns: [users.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_wishlists_property",
      columns: [t.propertyId],
      foreignColumns: [properties.id],
    }).onDelete("cascade"),
    index("idx_wishlists_buyer_recent").on(t.buyerId, t.createdAt.desc()),
    index("idx_wishlists_property").on(t.propertyId),
  ],
);
