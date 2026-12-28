import Elysia, { t } from "elysia";

import { blogCategorySchema, blogStatusSchema } from "./enums";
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
	listOfObject,
	multipleImageInsert,
	multipleImageSelect,
	numericValue,
	optional,
	positiveNumericValue,
	Ref,
	toggleLikeResponseSchema,
	userProfileSchema,
	uuid,
	withPagination,
	type Infer,
} from "./utility_types";

const baseBlogPostSchema = t.Object({
	title: t.String({
		minLength: 1,
		maxLength: 200,
		description: "The title of the blog post",
		examples: ["Kathmandu Real Estate Trends 2026"],
	}),
	content: t.String({
		default: "",
		description: "The markdown or text body of the blog post",
		examples: ["Property demand in the valley continues to grow..."],
	}),
});

export const blogPostInsertSchema = t.Object(
	{
		...baseInsertSchemaProperties,
		...baseBlogPostSchema.properties,
		category: optional(Ref(blogCategorySchema)),
		excerpt: optional(
			t.String({
				maxLength: 500,
				description: "Short summary excerpt of the blog post (auto-derived if omitted)",
				examples: ["Property demand in the valley continues to grow..."],
			}),
		),
		readTimeMinutes: optional(
			positiveNumericValue({
				description: "Estimated reading time in minutes (auto-derived if omitted)",
			}),
		),
		isFeatured: optional(booleanIndicator("whether this blog post is featured")),
		status: optional(Ref(blogStatusSchema)),
		images: optional(multipleImageInsert("blog post", 0)),
	},
	{
		$id: "BlogPostInsertBody",
		description: "The payload to create a new blog post",
	},
);

export type BlogPostInsertBody = Infer<typeof blogPostInsertSchema>;

export const blogPostUpdateSchema = buildUpdateSchema(blogPostInsertSchema);
export type BlogPostUpdateBody = Infer<typeof blogPostUpdateSchema>;

export const blogPostSchema = t.Object(
	{
		...baseSelectSchemaProperties,
		...baseBlogPostSchema.properties,
		authorId: uuid("author"),
		category: Ref(blogCategorySchema),
		excerpt: t.String({
			description: "Short summary excerpt of the blog post",
		}),
		readTimeMinutes: positiveNumericValue({
			description: "Estimated reading time in minutes",
		}),
		isFeatured: booleanIndicator("whether this blog post is featured"),
		status: Ref(blogStatusSchema),
		publishedAt: optional(dateTime("blog post publication")),
		images: multipleImageSelect("blog post"),
		likesCount: numericValue({
			description: "The total number of likes on this blog post",
		}),
		isLiked: booleanIndicator("whether the current user has liked this blog post"),
		author: Ref(userProfileSchema),
	},
	{
		$id: "BlogPost",
		description: "A blog post covering property market trends and news",
	},
);

export type BlogPost = Infer<typeof blogPostSchema>;

export const blogPostListSchema = listOfObject(blogPostSchema);

export const blogPostDetailsSchema = t.Object(
	{
		...blogPostSchema.properties,
	},
	{
		$id: "BlogPostDetails",
		description: "Full details of a blog post",
	},
);

export type BlogPostDetails = Infer<typeof blogPostDetailsSchema>;

export const blogPostSearchResultSchema = withPagination(blogPostSchema);
export type BlogPostSearchResult = Infer<typeof blogPostSearchResultSchema>;

export const blogPostSearchFields = ["title", "content"] as const;
export type BlogPostSearchFields = (typeof blogPostSearchFields)[number];

export const blogPostOrderByFields = ["created_at", "title"] as const;
export type BlogPostOrderByFields = (typeof blogPostOrderByFields)[number];

export const blogPostSearchFieldSchema = buildSearchFieldEnum(blogPostSearchFields, {
	itemName: "blogPost",
});

export const blogPostOrderByFieldSchema = buildOrderByFieldEnum(blogPostOrderByFields, {
	itemName: "blogPost",
});

const _blogPostSearchFilterSchema = buildSearchFilterSchema({
	itemName: "blogPost",
	searchFields: blogPostSearchFieldSchema,
	orderByFields: blogPostOrderByFieldSchema,
	queryExamples: ["Kathmandu market", "mortgage"],
});

export const blogPostSearchFilterSchema = t.Object(
	{
		..._blogPostSearchFilterSchema.properties,
		category: optional(Ref(blogCategorySchema)),
		status: optional(Ref(blogStatusSchema)),
		isFeatured: optional(booleanIndicator("filter blog posts by featured status")),
	},
	{
		$id: "BlogPostSearchFilter",
		title: "BlogPostSearchFilter",
		description: "The search filter for BlogPost",
	},
);

export type BlogPostSearchFilter = Infer<typeof blogPostSearchFilterSchema>;
export type BlogPostSearchFilterTSchema = typeof blogPostSearchFilterSchema;

export const blogPostElysiaModels = new Elysia({
	name: "blog-post-models",
}).model({
	BlogPostInsertBody: blogPostInsertSchema,
	BlogPostUpdateBody: blogPostUpdateSchema,
	BlogPost: blogPostSchema,
	BlogPostList: blogPostListSchema,
	BlogPostDetails: blogPostDetailsSchema,
	BlogPostSearchResult: blogPostSearchResultSchema,
	BlogPostSearchFilter: blogPostSearchFilterSchema,
	BlogPostSearchField: blogPostSearchFieldSchema,
	BlogPostSortField: blogPostOrderByFieldSchema,
	BlogPostLikeResponse: toggleLikeResponseSchema,
});
