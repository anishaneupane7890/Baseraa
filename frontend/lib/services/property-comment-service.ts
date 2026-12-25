import { getEden } from "@api/client";
import { emptySearchData } from "@consts";
import {
	zPropertyCommentSearchField,
	zPropertyCommentSearchFilter,
	zPropertyCommentSortField,
} from "@models";
import { normalizeSearchFilters, type SearchParamsInput } from "@utils/url-helper";
import { notFound } from "next/navigation";
import { cache } from "react";

export const PropertyCommentsService = {
	async search(searchFilters: PropertyCommentSearchFilter) {
		const eden = await getEden();
		return await eden["property-comments"].get({
			query: searchFilters,
		});
	},

	async getById(id: string) {
		const eden = await getEden();
		return await eden["property-comments"]({
			id,
		}).get();
	},

	async create(data: PropertyCommentInsertBody) {
		const eden = await getEden();
		return await eden["property-comments"].post(data);
	},

	async update(id: string, data: PropertyCommentUpdateBody) {
		const eden = await getEden();
		return await eden["property-comments"]({
			id,
		}).patch(data);
	},

	async delete(id: string) {
		const eden = await getEden();
		return await eden["property-comments"]({
			id,
		}).delete();
	},

	async toggleLike(id: string) {
		const eden = await getEden();
		return await eden["property-comments"]({
			id,
		}).like.patch();
	},
};

export const propertyCommentSearchFieldOptions = zPropertyCommentSearchField.unwrap().options;
export const propertyCommentOrderByOptions = zPropertyCommentSortField.unwrap().options;

export { sortDirectionOptions } from "@consts";

export async function normalizePropertyCommentSearchFilters(
	searchParamsInput: SearchParamsInput,
): Promise<PropertyCommentSearchFilter> {
	const parsed = await normalizeSearchFilters(searchParamsInput, zPropertyCommentSearchFilter);

	return {
		page: Math.max(1, parsed.page),
		limit: parsed.limit,
		searchQuery: parsed.searchQuery ?? undefined,
		searchField: parsed.searchField ?? undefined,
		SortField: parsed.SortField ?? undefined,
		orderByDirection: parsed.orderByDirection ?? undefined,
		timeRange: parsed.timeRange
			? {
					start: new Date(parsed.timeRange.start),
					end: new Date(parsed.timeRange.end),
				}
			: undefined,
	};
}

export const fetchPropertyCommentById = cache(async (id: string) => {
	const { data, error } = await PropertyCommentsService.getById(id);
	if (error) {
		console.error("Error when fetching property comment by id: " + id, error);
		notFound();
	}

	if (!data) {
		console.error("No data found for property comment with id: " + id);
		notFound();
	}

	return data;
});

export const searchPropertyComments = cache(async (searchFilters: PropertyCommentSearchFilter) => {
	const { data, error } = await PropertyCommentsService.search(searchFilters);
	if (error) {
		console.error(
			"Error when searching property comments with filters: " +
				JSON.stringify(searchFilters) +
				": ",
			error,
		);
		return emptySearchData;
	}

	if (!data) {
		console.error(
			"No data found for searched property comments with filters: " +
				JSON.stringify(searchFilters) +
				": ",
		);
		return emptySearchData;
	}

	return data;
});
