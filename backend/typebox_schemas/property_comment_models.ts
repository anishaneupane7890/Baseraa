import Elysia, { t } from "elysia";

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
	listOfObject,
	numericValue,
	optional,
	Ref,
	toggleLikeResponseSchema,
	userProfileSchema,
	uuid,
	withPagination,
	type Infer,
} from "./utility_types";

const propertyCommentBodySchema = t.Object({
	body: t.String({
		minLength: 1,
		description: "The text of the comment",
		examples: ["Is the price negotiable and is parking covered?"],
	}),
});

export const propertyCommentInsertSchema = t.Object(
	{
		...baseInsertSchemaProperties,
		propertyId: uuid("property being commented on"),
		parentId: optional(uuid("parent comment, when this is a reply")),
		...propertyCommentBodySchema.properties,
	},
	{
		$id: "PropertyCommentInsertBody",
		description: "The payload to give when commenting on a property, give parentId for replies",
	},
);

export type PropertyCommentInsertBody = Infer<typeof propertyCommentInsertSchema>;

/// only the text is editable, so update is built from the body-only schema
export const propertyCommentUpdateSchema = buildUpdateSchema(
	t.Object(
		{ ...baseInsertSchemaProperties, ...propertyCommentBodySchema.properties },
		{ $id: "PropertyCommentBody" },
	),
	{ $id: "PropertyCommentUpdateBody", title: "PropertyCommentUpdateBody" },
);

export type PropertyCommentUpdateBody = Infer<typeof propertyCommentUpdateSchema>;

export const propertyCommentSchema = t.Object(
	{
		...baseSelectSchemaProperties,
		propertyId: uuid("property being commented on"),
		userId: uuid("commenter"),
		parentId: optional(uuid("parent comment")),
		...propertyCommentBodySchema.properties,
		totalLikes: numericValue({
			description: "The number of likes on this comment",
		}),
		isLiked: booleanIndicator("whether the current user has liked this comment or not"),
		author: Ref(userProfileSchema),
	},
	{ $id: "PropertyComment", description: "A comment or reply on a property listing" },
);

export type PropertyComment = Infer<typeof propertyCommentSchema>;

export const propertyCommentListSchema = listOfObject(propertyCommentSchema);

export const propertyCommentDetailsSchema = t.Object(
	{
		...propertyCommentSchema.properties,
		replies: Ref(propertyCommentListSchema),
	},
	{
		$id: "PropertyCommentDetails",
		description: "A property comment together with all of its replies",
	},
);

export type PropertyCommentDetails = Infer<typeof propertyCommentDetailsSchema>;

export const propertyCommentDetailsListSchema = listOfObject(propertyCommentDetailsSchema);

export const propertyCommentSearchResultSchema = withPagination(propertyCommentDetailsSchema);
export type PropertyCommentSearchResult = Infer<typeof propertyCommentSearchResultSchema>;

export const propertyCommentSearchFields = ["body"] as const;
export type PropertyCommentSearchFields = (typeof propertyCommentSearchFields)[number];

export const propertyCommentOrderByFields = ["created_at"] as const;
export type PropertyCommentOrderByFields = (typeof propertyCommentOrderByFields)[number];

export const propertyCommentSearchFieldSchema = buildSearchFieldEnum(propertyCommentSearchFields, {
	itemName: "propertyComment",
});

export const propertyCommentOrderByFieldSchema = buildOrderByFieldEnum(
	propertyCommentOrderByFields,
	{
		itemName: "propertyComment",
	},
);

export const propertyCommentSearchFilterSchema = buildSearchFilterSchema({
	itemName: "propertyComment",
	searchFields: propertyCommentSearchFieldSchema,
	orderByFields: propertyCommentOrderByFieldSchema,
	queryExamples: ["parking", "negotiable"],
});

export type PropertyCommentSearchFilter = Infer<typeof propertyCommentSearchFilterSchema>;
export type PropertyCommentSearchFilterTSchema = typeof propertyCommentSearchFilterSchema;

export const propertyCommentElysiaModels = new Elysia({
	name: "property-comment-models",
}).model({
	PropertyCommentInsertBody: propertyCommentInsertSchema,
	PropertyCommentUpdateBody: propertyCommentUpdateSchema,
	PropertyComment: propertyCommentSchema,
	PropertyCommentList: propertyCommentListSchema,
	PropertyCommentDetails: propertyCommentDetailsSchema,
	PropertyCommentDetailsList: propertyCommentDetailsListSchema,
	PropertyCommentDetailsSearchResult: propertyCommentSearchResultSchema,
	PropertyCommentSearchFilter: propertyCommentSearchFilterSchema,
	PropertyCommentSearchField: propertyCommentSearchFieldSchema,
	PropertyCommentSortField: propertyCommentOrderByFieldSchema,
	PropertyCommentLikeResponse: toggleLikeResponseSchema,
});
