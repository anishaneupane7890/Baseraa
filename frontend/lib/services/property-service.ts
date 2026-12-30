import { getEden } from "@api/client";
import { emptySearchData } from "@consts";
import {
	zPropertyCategory,
	zPropertySearchField,
	zPropertySearchFilter,
	zPropertySortField,
} from "@models";
import { normalizeSearchFilters, type SearchParamsInput } from "@utils/url-helper";
import { notFound } from "next/navigation";
import { cache } from "react";

export const PropertiesService = {
	/**
	 * Searching with no query returns all result
	 * pair it with limit and  no query you get featured items,
	 * since isFeatured is removed for good
	 *
	 */
	async search(searchFilters: PropertySearchFilter) {
		const eden = await getEden();
		return await eden.properties.get({
			query: searchFilters,
		});
	},

	async getById(id: string) {
		const eden = await getEden();
		return await eden
			.properties({
				id,
			})
			.get();
	},

	async create(data: PropertyInsertBody) {
		const eden = await getEden();
		return await eden.properties.post(data);
	},

	async update(id: string, data: PropertyUpdateBody) {
		const eden = await getEden();
		return await eden
			.properties({
				id,
			})
			.patch(data);
	},

	async delete(id: string) {
		const eden = await getEden();
		return await eden
			.properties({
				id,
			})
			.delete();
	},
};

export const propertyCategoryOptions = zPropertyCategory.unwrap().options;
export const propertySearchFieldOptions = zPropertySearchField.unwrap().options;
export const propertyOrderByOptions = zPropertySortField.unwrap().options;

export { sortDirectionOptions } from "@consts";

export async function normalizePropertySearchFilters(
	searchParamsInput: SearchParamsInput,
): Promise<PropertySearchFilter> {
	const parsed = await normalizeSearchFilters(searchParamsInput, zPropertySearchFilter);

	let minPrice = parsed.minPrice ?? undefined;
	let maxPrice = parsed.maxPrice ?? undefined;
	if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
		[minPrice, maxPrice] = [maxPrice, minPrice];
	}

	return {
		page: Math.max(1, parsed.page),
		limit: parsed.limit,
		searchQuery: parsed.searchQuery ?? undefined,
		searchField: parsed.searchField ?? undefined,
		SortField: parsed.SortField ?? undefined,
		orderByDirection: parsed.orderByDirection ?? undefined,
		category: parsed.category ?? undefined,
		status: parsed.status ?? undefined,
		minPrice,
		maxPrice,
		city: parsed.city ?? undefined,
		location: parsed.location ?? undefined,
		bedrooms: parsed.bedrooms ?? undefined,
		bathrooms: parsed.bathrooms ?? undefined,
		timeRange: parsed.timeRange
			? {
					start: new Date(parsed.timeRange.start),
					end: new Date(parsed.timeRange.end),
				}
			: undefined,
	};
}

export const fetchPropertyById = cache(async (id: string) => {
	const { data, error } = await PropertiesService.getById(id);
	if (error) {
		console.error("Error when fetching property by id: " + id, error);
		notFound();
	}

	if (!data) {
		console.error("No data found for property with id: " + id);
		notFound();
	}

	return data;
});

export const searchProperties = cache(async (searchFilters: PropertySearchFilter) => {
	const { data, error } = await PropertiesService.search(searchFilters);
	if (error) {
		console.error(
			"Error when searching properties with filters: " + JSON.stringify(searchFilters) + ": ",
			error,
		);
		return emptySearchData;
	}

	if (!data) {
		console.error(
			"No data found for searched properties with filters: " +
				JSON.stringify(searchFilters) +
				": ",
		);
		return emptySearchData;
	}

	return data;
});
