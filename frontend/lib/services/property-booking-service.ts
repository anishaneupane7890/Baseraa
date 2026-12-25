import { getEden } from "@api/client";
import { emptySearchData } from "@consts";
import {
	zPropertyBookingSearchField,
	zPropertyBookingSearchFilter,
	zPropertyBookingSortField,
} from "@models";
import { normalizeSearchFilters, type SearchParamsInput } from "@utils/url-helper";
import { notFound } from "next/navigation";
import { cache } from "react";

export const PropertyBookingsService = {
	async search(searchFilters: PropertyBookingSearchFilter) {
		const eden = await getEden();
		return await eden["property-bookings"].get({
			query: searchFilters,
		});
	},

	async getById(id: string) {
		const eden = await getEden();
		return await eden["property-bookings"]({
			id,
		}).get();
	},

	async create(data: PropertyBookingInsertBody) {
		const eden = await getEden();
		return await eden["property-bookings"].post(data);
	},

	async requestCancel(id: string, data: BookingCancelRequestBody) {
		const eden = await getEden();
		return await eden["property-bookings"]({
			id,
		})["request-cancel"].patch(data);
	},

	async approveCancel(id: string) {
		const eden = await getEden();
		return await eden["property-bookings"]({
			id,
		})["approve-cancel"].patch();
	},

	async delete(id: string) {
		const eden = await getEden();
		return await eden["property-bookings"]({
			id,
		}).delete();
	},
};

export const propertyBookingSearchFieldOptions = zPropertyBookingSearchField.unwrap().options;
export const propertyBookingOrderByOptions = zPropertyBookingSortField.unwrap().options;

export { sortDirectionOptions } from "@consts";

export async function normalizePropertyBookingSearchFilters(
	searchParamsInput: SearchParamsInput,
): Promise<PropertyBookingSearchFilter> {
	const parsed = await normalizeSearchFilters(searchParamsInput, zPropertyBookingSearchFilter);

	return {
		page: Math.max(1, parsed.page),
		limit: parsed.limit,
		searchQuery: parsed.searchQuery ?? undefined,
		searchField: parsed.searchField ?? undefined,
		SortField: parsed.SortField ?? undefined,
		orderByDirection: parsed.orderByDirection ?? undefined,
		propertyId: parsed.propertyId ?? undefined,
		timeRange: parsed.timeRange
			? {
					start: new Date(parsed.timeRange.start),
					end: new Date(parsed.timeRange.end),
				}
			: undefined,
	};
}

export const fetchPropertyBookingById = cache(async (id: string) => {
	const { data, error } = await PropertyBookingsService.getById(id);
	if (error) {
		console.error("Error when fetching property booking by id: " + id, error);
		notFound();
	}

	if (!data) {
		console.error("No data found for property booking with id: " + id);
		notFound();
	}

	return data;
});

export const searchPropertyBookings = cache(async (searchFilters: PropertyBookingSearchFilter) => {
	const { data, error } = await PropertyBookingsService.search(searchFilters);
	if (error) {
		console.error(
			"Error when searching property bookings with filters: " +
				JSON.stringify(searchFilters) +
				": ",
			error,
		);
		return emptySearchData;
	}

	if (!data) {
		console.error(
			"No data found for searched property bookings with filters: " +
				JSON.stringify(searchFilters) +
				": ",
		);
		return emptySearchData;
	}

	return data;
});
