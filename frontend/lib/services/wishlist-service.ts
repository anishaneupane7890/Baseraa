import { getEden } from "@api/client";
import { emptySearchData } from "@consts";
import { zWishlistSearchField, zWishlistSearchFilter, zWishlistSortField } from "@models";
import { normalizeSearchFilters, type SearchParamsInput } from "@utils/url-helper";
import { cache } from "react";

export const WishlistsService = {
	async listMine(searchFilters: WishlistSearchFilter) {
		const eden = await getEden();
		return await eden.wishlists.get({
			query: searchFilters,
		});
	},

	async toggle(propertyId: string) {
		const eden = await getEden();
		return await eden
			.wishlists({
				id: propertyId,
			})
			.patch();
	},
};

export const wishlistSearchFieldOptions = zWishlistSearchField.unwrap().options;
export const wishlistOrderByOptions = zWishlistSortField.unwrap().options;

export { sortDirectionOptions } from "@consts";

export async function normalizeWishlistSearchFilters(
	searchParamsInput: SearchParamsInput,
): Promise<WishlistSearchFilter> {
	const parsed = await normalizeSearchFilters(searchParamsInput, zWishlistSearchFilter);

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

export const fetchMyWishlists = cache(async (searchFilters: WishlistSearchFilter) => {
	const { data, error } = await WishlistsService.listMine(searchFilters);
	if (error) {
		console.error(
			"Error when fetching wishlists with filters: " + JSON.stringify(searchFilters) + ": ",
			error,
		);
		return emptySearchData;
	}

	if (!data) {
		console.error(
			"No data found for wishlists with filters: " + JSON.stringify(searchFilters) + ": ",
		);
		return emptySearchData;
	}

	return data;
});
