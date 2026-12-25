import {
	boolean,
	char,
	check,
	foreignKey,
	getBaseColumns,
	getTimeStampColumns,
	index,
	json,
	numeric,
	pgTable,
	primaryKey,
	smallint,
	text,
	timestamp,
	uuid,
	varchar,
	type AnyColumn,
} from "@orm/core";
import { geometry, geometrySql } from "@orm/geometry-types";
import { sql } from "drizzle-orm";

import { user } from "./auth";
import { areaMeasureEnum, availabilityStatusEnum, propertyCategoryEnum } from "./enums";

export const properties = pgTable(
	"properties",
	{
		...getBaseColumns(),

		/// removed for now for good
		// listingCode: varchar("listing_code", { length: 24 }).notNull(),
		// slug: varchar("slug", { length: 160 }).notNull(),
		sellerId: uuid("seller_id").notNull(),

		// no moderation storing, when user reports anyone can see
		// moderatedBy: uuid("moderated_by"),

		title: varchar("title", { length: 160 }).notNull(),
		description: text("description").notNull(),

		category: propertyCategoryEnum("category").notNull(),

		// subtypeLabel: varchar("subtype_label", { length: 80 }),

		/**@deprecated no rent is allowed, it is just for selling property */
		// listingType: listingTypeEnum("listing_type").notNull(),
		// rentInterval: rentIntervalEnum("rent_interval"),

		currencyCode: char("currency_code", { length: 3 }).notNull().default("NPR"),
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
		plotAreaUnit: areaMeasureEnum("plot_area_unit"),

		plotAreaSqft: numeric("plot_area_sqft", { precision: 14, scale: 2 }),

		addressLine: varchar("address_line", { length: 255 }).notNull(),
		locality: varchar("locality", { length: 120 }).notNull(),
		city: varchar("city", { length: 100 }).notNull(),
		region: varchar("region", { length: 100 }),
		postalCode: varchar("postal_code", { length: 20 }),

		location: geometry("location").notNull(),

		/**@deprecated title it auto verified we cant verify it */
		// isTitleVerified: boolean("is_title_verified").notNull().default(false),
		// moderationStatus: moderationStatusEnum("moderation_status").notNull().default("pending"),

		isFeatured: boolean("is_featured").notNull().default(false),
		availabilityStatus: availabilityStatusEnum("availability_status")
			.notNull()
			.default("available"),

		photos: json("photos").$type<string[]>(), // the storage keys of the photos in cdn or s3 at least 5 neeeded validated by service layer
		video: varchar("video", { length: 255 }), // the storage key of the video in cdn or s3

		// moderatedAt: timestamp("moderated_at", { withTimezone: true }),
		deletedAt: timestamp("deleted_at", { withTimezone: true }),
	},
	(t) => [
		foreignKey({
			name: "fk_properties_seller",
			columns: [t.sellerId],
			foreignColumns: [user.id],
		}).onDelete("restrict"),
		check(
			"ck_properties_prices",
			sql`${t.price} > 0 AND ${t.bookingFeeAmount} >= 0 AND ${t.bookingFeeAmount} <= ${t.price}`,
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
		check("ck_properties_location", geometrySql.validCheck("location")),
		index("idx_properties_directory_filter")
			.on(t.category, t.currencyCode, t.price)
			.where(sql`${t.availabilityStatus} = 'available' AND ${t.deletedAt} IS NULL`),
		index("idx_properties_newest")
			.on(t.createdAt)
			.where(sql`${t.availabilityStatus} = 'available' AND ${t.deletedAt} IS NULL`),
		index("idx_properties_featured")
			.on(t.createdAt)
			.where(sql`${t.isFeatured} = true AND ${t.deletedAt} IS NULL`),
		index("idx_properties_seller")
			.on(t.sellerId, t.createdAt)
			.where(sql`${t.deletedAt} IS NULL`),
	],
);

export type PropertyDbInsert = typeof properties.$inferInsert;
export type PropertyDbSelect = typeof properties.$inferSelect;
export type PropertyDbUpdate = Partial<PropertyDbInsert>;

/** `parentId` null → top-level comment, otherwise a reply. */
export const propertyComments = pgTable(
	"property_comments",
	{
		...getBaseColumns(),
		propertyId: uuid("property_id")
			.notNull()
			.references(() => properties.id, { onDelete: "cascade" }),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		parentId: uuid("parent_id").references((): AnyColumn => propertyComments.id, {
			onDelete: "cascade",
		}),
		body: text("body").notNull(),
	},
	(t) => [index("idx_property_comments_property").on(t.propertyId, t.parentId)],
);

export type PropertyCommentDbInsert = typeof propertyComments.$inferInsert;
export type PropertyCommentDbSelect = typeof propertyComments.$inferSelect;
export type PropertyCommentDbUpdate = Partial<PropertyCommentDbInsert>;

/** One like per user per comment. */
export const propertyCommentLikes = pgTable(
	"property_comment_likes",
	{
		commentId: uuid("comment_id")
			.notNull()
			.references(() => propertyComments.id, { onDelete: "cascade" }),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		createdAt: getTimeStampColumns().createdAt,
	},
	(t) => [primaryKey({ name: "pk_property_comment_likes", columns: [t.commentId, t.userId] })],
);

export type PropertyCommentLikeDbInsert = typeof propertyCommentLikes.$inferInsert;
export type PropertyCommentLikeDbSelect = typeof propertyCommentLikes.$inferSelect;
export type PropertyCommentLikeDbUpdate = Partial<PropertyCommentLikeDbInsert>;

/**@removed
 * Property media is not there,
 * the property is denormalized
 *
 * ### What changed
 * - the video is optional to give
 * - photo is mandatory to provide atleast 5 of them
 *
 */

// export const propertyMedia = pgTable(
// 	"property_media",
// 	{
// 		...getBaseColumns(),
// 		propertyId: uuid("property_id").notNull(),
// 		mediaType: mediaTypeEnum("media_type").notNull(),
// 		url: text("url").notNull(),
// 		thumbnailUrl: text("thumbnail_url"),
// 		altText: varchar("alt_text", { length: 255 }),
// 		fileSizeBytes: integer("file_size_bytes").notNull(),
// 		sortOrder: smallint("sort_order").notNull().default(0),
// 		isPrimary: boolean("is_primary").notNull().default(false),
// 	},
// 	(t) => [
// 		foreignKey({
// 			name: "fk_property_media_property",
// 			columns: [t.propertyId],
// 			foreignColumns: [properties.id],
// 		}).onDelete("cascade"),
// 		check(
// 			"ck_property_media_size",
// 			sql`${t.fileSizeBytes} > 0 AND (${t.mediaType} = 'video' OR ${t.fileSizeBytes} <= 10485760)`,
// 		),
// 		check(
// 			"ck_property_media_primary_photo",
// 			sql`NOT ${t.isPrimary} OR ${t.mediaType} = 'photo'`,
// 		),
// 		check("ck_property_media_sort", sql`${t.sortOrder} >= 0`),
// 		index("idx_property_media_gallery").on(t.propertyId, t.mediaType, t.sortOrder),
// 		uniqueIndex("uq_idx_property_media_primary")
// 			.on(t.propertyId)
// 			.where(sql`${t.isPrimary} = true`),
// 	],
// );

// export type PropertyMediaDbInsert = typeof propertyMedia.$inferInsert;
// export type PropertyMediaDbSelect = typeof propertyMedia.$inferSelect;
// export type PropertyMediaDbUpdate = Partial<PropertyMediaDbInsert>;

export const wishlists = pgTable(
	"wishlists",
	{
		buyerId: uuid("buyer_id").notNull(),
		propertyId: uuid("property_id").notNull(),
		...getTimeStampColumns(),
	},
	(t) => [
		primaryKey({ name: "pk_wishlists", columns: [t.buyerId, t.propertyId] }),
		foreignKey({
			name: "fk_wishlists_buyer",
			columns: [t.buyerId],
			foreignColumns: [user.id],
		}).onDelete("cascade"),
		foreignKey({
			name: "fk_wishlists_property",
			columns: [t.propertyId],
			foreignColumns: [properties.id],
		}).onDelete("cascade"),
		index("idx_wishlists_buyer_recent").on(t.buyerId, t.createdAt),
		index("idx_wishlists_property").on(t.propertyId),
	],
);

export type WishlistDbInsert = typeof wishlists.$inferInsert;
export type WishlistDbSelect = typeof wishlists.$inferSelect;
export type WishlistDbUpdate = Partial<WishlistDbInsert>;
