import Elysia, { t } from "elysia";

import { propertySchema } from "./property_models";
import {
	buildOrderByFieldEnum,
	buildSearchFieldEnum,
	buildSearchFilterSchema,
} from "./search_filters";
import {
	baseInsertSchemaProperties,
	booleanIndicator,
	buildUpdateSchema,
	dateTime,
	listOfObject,
	Ref,
	userProfileSchema,
	uuid,
	withPagination,
	type Infer,
} from "./utility_types";

export const wishlistInsertSchema = t.Object(
	{
		...baseInsertSchemaProperties,
		propertyId: uuid("property to save to wishlist"),
	},
	{
		$id: "WishlistInsertBody",
		description: "The payload to save a property to the user's wishlist",
	},
);

export type WishlistInsertBody = Infer<typeof wishlistInsertSchema>;

export const wishlistUpdateSchema = buildUpdateSchema(wishlistInsertSchema);
export type WishlistUpdateBody = Infer<typeof wishlistUpdateSchema>;

export const wishlistSchema = t.Object(
	{
		buyerId: uuid("buyer who saved the property"),
		propertyId: uuid("saved property"),
		createdAt: dateTime("when the property was wishlisted"),
		updatedAt: dateTime("when the wishlist entry was updated"),
		property: Ref(propertySchema),
	},
	{
		$id: "Wishlist",
		description: "A property saved in a buyer's wishlist",
	},
);

export type Wishlist = Infer<typeof wishlistSchema>;

export const wishlistListSchema = listOfObject(wishlistSchema);

export const wishlistDetailsSchema = t.Object(
	{
		...wishlistSchema.properties,
		buyer: Ref(userProfileSchema),
	},
	{
		$id: "WishlistDetails",
		description: "Full details of a wishlist entry including buyer profile and property",
	},
);

export type WishlistDetails = Infer<typeof wishlistDetailsSchema>;

export const wishlistSearchResultSchema = withPagination(wishlistSchema);
export type WishlistSearchResult = Infer<typeof wishlistSearchResultSchema>;

export const wishlistSearchFields = ["propertyId"] as const;
export type WishlistSearchFields = (typeof wishlistSearchFields)[number];

export const wishlistOrderByFields = ["created_at"] as const;
export type WishlistOrderByFields = (typeof wishlistOrderByFields)[number];

export const wishlistSearchFieldSchema = buildSearchFieldEnum(wishlistSearchFields, {
	itemName: "wishlist",
});

export const wishlistOrderByFieldSchema = buildOrderByFieldEnum(wishlistOrderByFields, {
	itemName: "wishlist",
});

export const wishlistSearchFilterSchema = buildSearchFilterSchema({
	itemName: "wishlist",
	searchFields: wishlistSearchFieldSchema,
	orderByFields: wishlistOrderByFieldSchema,
});

export type WishlistSearchFilter = Infer<typeof wishlistSearchFilterSchema>;
export type WishlistSearchFilterTSchema = typeof wishlistSearchFilterSchema;

export const wishlistToggleResponseSchema = t.Object(
	{
		isWishlisted: booleanIndicator("whether the property is currently in the user's wishlist"),
	},
	{
		$id: "WishlistToggleResponse",
		description: "Result of toggling a property in the user's wishlist",
	},
);

export type WishlistToggleResponse = Infer<typeof wishlistToggleResponseSchema>;

export const wishlistElysiaModels = new Elysia({
	name: "wishlist-models",
}).model({
	WishlistInsertBody: wishlistInsertSchema,
	WishlistUpdateBody: wishlistUpdateSchema,
	Wishlist: wishlistSchema,
	WishlistList: wishlistListSchema,
	WishlistDetails: wishlistDetailsSchema,
	WishlistSearchResult: wishlistSearchResultSchema,
	WishlistSearchFilter: wishlistSearchFilterSchema,
	WishlistSearchField: wishlistSearchFieldSchema,
	WishlistSortField: wishlistOrderByFieldSchema,
	WishlistToggleResponse: wishlistToggleResponseSchema,
});
