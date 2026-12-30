import Elysia, { t } from "elysia";

import { areaMeasureSchema, propertyCategorySchema, propertyStatusSchema } from "./enums";
import { propertyCommentDetailsListSchema } from "./property_comment_models";
import {
	buildOrderByFieldEnum,
	buildSearchFieldEnum,
	buildSearchFilterSchema,
} from "./search_filters";
import {
	baseInsertSchemaProperties,
	baseSelectSchemaProperties,
	booleanIndicator,
	buildUpdateSchema,
	dateTime,
	latLongSchema,
	listOfObject,
	multipleImageInsert,
	multipleImageSelect,
	multiPointGisSchema,
	numericValue,
	optional,
	positiveNumericValue,
	Ref,
	userProfileSchema,
	uuid,
	videoInsert,
	videoSelect,
	withPagination,
	type Infer,
} from "./utility_types";

const basePropertySchema = t.Object({
	title: t.String({
		minLength: 3,
		maxLength: 160,
		description: "The title of the property listing",
		examples: ["Modern 3BHK House in Budhanilkantha"],
	}),
	description: t.String({
		minLength: 20,
		description: "Detailed description of the property",
		examples: ["Spacious modern home with garden, solar backup, and 2-car parking."],
		error: "The property description must be at least 20 characters long",
	}),
	category: Ref(propertyCategorySchema),
	currencyCode: optional(
		t.String({
			minLength: 3,
			maxLength: 3,
			default: "NPR",
			description: "ISO 4217 3-letter currency code",
			examples: ["NPR"],
		}),
	),
	price: positiveNumericValue({
		description: "Total asking price of the property",
	}),
	bookingFeeAmount: positiveNumericValue({
		description: "Booking fee amount required to reserve the property",
	}),
	bedrooms: optional(
		positiveNumericValue({
			description: "Number of bedrooms (null for land)",
		}),
	),
	bathrooms: optional(
		positiveNumericValue({
			description: "Number of bathrooms (null for land)",
		}),
	),
	parkingSpaces: optional(
		positiveNumericValue({
			description: "Number of parking spaces",
		}),
	),
	builtAreaSqft: optional(
		positiveNumericValue({
			description:
				"Built-up area in square feet (required for home/apartment, null for land)",
		}),
	),
	plotAreaValue: optional(
		positiveNumericValue({
			description: "Numeric plot area value in the chosen plotAreaUnit",
		}),
	),
	plotAreaUnit: optional(Ref(areaMeasureSchema)),
	plotAreaSqft: optional(
		positiveNumericValue({
			description: "Normalized plot area in square feet",
		}),
	),
	addressLine: t.String({
		minLength: 1,
		maxLength: 255,
		description: "Street address of the property",
		examples: ["Ward 4, Budhanilkantha Road"],
	}),
	locality: t.String({
		minLength: 1,
		maxLength: 120,
		description: "Neighborhood or locality name",
		examples: ["Budhanilkantha"],
	}),
	city: t.String({
		minLength: 1,
		maxLength: 100,
		description: "City where the property is located",
		examples: ["Kathmandu"],
	}),
	region: optional(
		t.String({
			maxLength: 100,
			description: "Province, state, or region",
			examples: ["Bagmati"],
		}),
	),
	postalCode: optional(
		t.String({
			maxLength: 20,
			description: "Postal or ZIP code",
			examples: ["44600"],
		}),
	),
	location: Ref(latLongSchema),
});

export const propertyInsertSchema = t.Object(
	{
		...baseInsertSchemaProperties,
		...basePropertySchema.properties,
		photos: multipleImageInsert("property", 5),
		video: optional(videoInsert("property")),
	},
	{
		$id: "PropertyInsertBody",
		description: "The payload to create a new property listing",
	},
);

export type PropertyInsertBody = Infer<typeof propertyInsertSchema>;

export const propertyUpdateSchema = buildUpdateSchema(
	t.Object(
		{
			...baseInsertSchemaProperties,
			...basePropertySchema.properties,
			photos: multipleImageInsert("property", 1),
			removedPhotos: optional(
				t.Union([t.Array(t.String({ minLength: 1 })), t.String({ minLength: 1 })], {
					description: "Storage keys of existing property photos to remove",
				}),
			),
			video: optional(videoInsert("property")),
			removeVideo: optional(
				booleanIndicator("whether to remove the existing property video"),
			),
		},
		{ $id: "PropertyEditable" },
	),
	{ $id: "PropertyUpdateBody", title: "PropertyUpdateBody" },
);
export type PropertyUpdateBody = Infer<typeof propertyUpdateSchema>;

export const propertySchema = t.Object(
	{
		...baseSelectSchemaProperties,
		...basePropertySchema.properties,
		currencyCode: t.String({
			minLength: 3,
			maxLength: 3,
			description: "ISO 4217 3-letter currency code",
		}),
		sellerId: uuid("seller"),
		status: Ref(propertyStatusSchema),
		photos: optional(multipleImageSelect("property")),
		video: optional(videoSelect("property")),
		deletedAt: optional(dateTime("soft deletion")),
		commentsCount: numericValue({
			description: "The total number of comments on this property",
		}),
		isWishlisted: booleanIndicator("whether the current user has wishlisted this property"),
		seller: Ref(userProfileSchema),
	},
	{
		$id: "Property",
		description: "A property listing available on Baseraa",
	},
);

export type Property = Infer<typeof propertySchema>;

export const propertyListSchema = listOfObject(propertySchema);

export const propertySearchResultSchema = withPagination(propertySchema);
export type PropertySearchResult = Infer<typeof propertySearchResultSchema>;

export const propertyDetailsSchema = t.Object(
	{
		...propertySchema.properties,
		comments: Ref(propertyCommentDetailsListSchema),
	},
	{
		$id: "PropertyDetails",
		description: "Full details of a property listing including comments",
	},
);

export type PropertyDetails = Infer<typeof propertyDetailsSchema>;

export const propertySearchFields = [
	"title",
	"description",
	"addressLine",
	"locality",
	"city",
] as const;
export type PropertySearchFields = (typeof propertySearchFields)[number];

export const propertyOrderByFields = ["created_at", "price", "title"] as const;
export type PropertyOrderByFields = (typeof propertyOrderByFields)[number];

export const propertySearchFieldSchema = buildSearchFieldEnum(propertySearchFields, {
	itemName: "property",
});

export const propertyOrderByFieldSchema = buildOrderByFieldEnum(propertyOrderByFields, {
	itemName: "property",
});

const _propertySearchFilterSchema = buildSearchFilterSchema({
	itemName: "property",
	searchFields: propertySearchFieldSchema,
	orderByFields: propertyOrderByFieldSchema,
	queryExamples: ["Kathmandu", "3BHK"],
});

export const propertySearchFilterSchema = t.Object(
	{
		..._propertySearchFilterSchema.properties,
		category: optional(Ref(propertyCategorySchema)),
		status: optional(Ref(propertyStatusSchema)),
		minPrice: optional(
			positiveNumericValue({
				description: "Minimum property price filter",
			}),
		),
		maxPrice: optional(
			positiveNumericValue({
				description: "Maximum property price filter",
			}),
		),
		city: optional(
			t.String({
				description: "Filter properties by city",
			}),
		),
		location: optional(
			Ref(multiPointGisSchema, {
				description:
					"Filter properties whose location falls within the given bounding points",
			}),
		),
		bedrooms: optional(
			positiveNumericValue({
				description: "Minimum number of bedrooms",
			}),
		),
		bathrooms: optional(
			positiveNumericValue({
				description: "Minimum number of bathrooms",
			}),
		),
	},
	{
		$id: "PropertySearchFilter",
		title: "PropertySearchFilter",
		description: "The search filter for Property",
	},
);

export type PropertySearchFilter = Infer<typeof propertySearchFilterSchema>;
export type PropertySearchFilterTSchema = typeof propertySearchFilterSchema;

export const propertyElysiaModels = new Elysia({
	name: "property-models",
}).model({
	PropertyInsertBody: propertyInsertSchema,
	PropertyUpdateBody: propertyUpdateSchema,
	Property: propertySchema,
	PropertyList: propertyListSchema,
	PropertyDetails: propertyDetailsSchema,
	PropertySearchResult: propertySearchResultSchema,
	PropertySearchFilter: propertySearchFilterSchema,
	PropertySearchField: propertySearchFieldSchema,
	PropertySortField: propertyOrderByFieldSchema,
});
