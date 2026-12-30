import { getEden } from "@api/client";
import { emptySearchData } from "@consts";
import {
	zBlogCategory,
	zBlogPostSearchField,
	zBlogPostSearchFilter,
	zBlogPostSortField,
} from "@models";
import { normalizeSearchFilters, type SearchParamsInput } from "@utils/url-helper";
import { notFound } from "next/navigation";
import { cache } from "react";

export const BlogPostsService = {
	async search(searchFilters: BlogPostSearchFilter) {
		const eden = await getEden();
		return await eden["blog-posts"].get({
			query: searchFilters,
		});
	},

	async getById(id: string) {
		const eden = await getEden();
		return await eden["blog-posts"]({
			id,
		}).get();
	},

	async create(data: BlogPostInsertBody) {
		const eden = await getEden();
		return await eden["blog-posts"].post(data);
	},

	async update(id: string, data: BlogPostUpdateBody) {
		const eden = await getEden();
		return await eden["blog-posts"]({
			id,
		}).patch(data);
	},

	async delete(id: string) {
		const eden = await getEden();
		return await eden["blog-posts"]({
			id,
		}).delete();
	},

	async toggleLike(id: string) {
		const eden = await getEden();
		return await eden["blog-posts"]({
			id,
		}).like.patch();
	},
};

export const blogCategoryOptions = zBlogCategory.unwrap().options;
export const blogPostSearchFieldOptions = zBlogPostSearchField.unwrap().options;
export const blogPostOrderByOptions = zBlogPostSortField.unwrap().options;

export { sortDirectionOptions } from "@consts";

export async function normalizeBlogPostSearchFilters(
	searchParamsInput: SearchParamsInput,
): Promise<BlogPostSearchFilter> {
	const parsed = await normalizeSearchFilters(searchParamsInput, zBlogPostSearchFilter);

	return {
		page: Math.max(1, parsed.page),
		limit: parsed.limit,
		searchQuery: parsed.searchQuery ?? undefined,
		searchField: parsed.searchField ?? undefined,
		SortField: parsed.SortField ?? undefined,
		orderByDirection: parsed.orderByDirection ?? undefined,
		category: parsed.category ?? undefined,
		status: parsed.status ?? undefined,
		isFeatured: parsed.isFeatured ?? undefined,
		timeRange: parsed.timeRange
			? {
					start: new Date(parsed.timeRange.start),
					end: new Date(parsed.timeRange.end),
				}
			: undefined,
	};
}

export const fetchBlogPostById = cache(async (id: string) => {
	const { data, error } = await BlogPostsService.getById(id);
	if (error) {
		console.error("Error when fetching blog post by id: " + id, error);
		notFound();
	}

	if (!data) {
		console.error("No data found for blog post with id: " + id);
		notFound();
	}

	return data;
});

export const searchBlogPosts = cache(async (searchFilters: BlogPostSearchFilter) => {
	const { data, error } = await BlogPostsService.search(searchFilters);
	if (error) {
		console.error(
			"Error when searching blog posts with filters: " + JSON.stringify(searchFilters) + ": ",
			error,
		);
		return emptySearchData;
	}

	if (!data) {
		console.error(
			"No data found for searched blog posts with filters: " +
				JSON.stringify(searchFilters) +
				": ",
		);
		return emptySearchData;
	}

	return data;
});
