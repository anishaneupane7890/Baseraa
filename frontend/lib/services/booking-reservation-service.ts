import { getEden } from "@api/client";
import { emptySearchData } from "@consts";
import {
	zBookingReservationSearchField,
	zBookingReservationSearchFilter,
	zBookingReservationSortField,
} from "@models";
import { normalizeSearchFilters, type SearchParamsInput } from "@utils/url-helper";
import { notFound } from "next/navigation";
import { cache } from "react";

export const BookingReservationsService = {
	async search(searchFilters: BookingReservationSearchFilter) {
		const eden = await getEden();
		return await eden["booking-reservations"].get({
			query: searchFilters,
		});
	},

	async getById(id: string) {
		const eden = await getEden();
		return await eden["booking-reservations"]({
			id,
		}).get();
	},

	async create(data: BookingReservationInsertBody) {
		const eden = await getEden();
		return await eden["booking-reservations"].post(data);
	},

	async update(id: string, data: BookingReservationUpdateBody) {
		const eden = await getEden();
		return await eden["booking-reservations"]({
			id,
		}).patch(data);
	},

	async cancel(id: string) {
		const eden = await getEden();
		return await eden["booking-reservations"]({
			id,
		}).cancel.patch();
	},

	async delete(id: string) {
		const eden = await getEden();
		return await eden["booking-reservations"]({
			id,
		}).delete();
	},
};

export const bookingReservationSearchFieldOptions = zBookingReservationSearchField.unwrap().options;
export const bookingReservationOrderByOptions = zBookingReservationSortField.unwrap().options;

export { sortDirectionOptions } from "@consts";

export async function normalizeBookingReservationSearchFilters(
	searchParamsInput: SearchParamsInput,
): Promise<BookingReservationSearchFilter> {
	const parsed = await normalizeSearchFilters(searchParamsInput, zBookingReservationSearchFilter);

	return {
		page: Math.max(1, parsed.page),
		limit: parsed.limit,
		searchQuery: parsed.searchQuery ?? undefined,
		searchField: parsed.searchField ?? undefined,
		SortField: parsed.SortField ?? undefined,
		orderByDirection: parsed.orderByDirection ?? undefined,
		bookingStatus: parsed.bookingStatus ?? undefined,
		propertyId: parsed.propertyId ?? undefined,
		timeRange: parsed.timeRange
			? {
					start: new Date(parsed.timeRange.start),
					end: new Date(parsed.timeRange.end),
				}
			: undefined,
	};
}

export const fetchBookingReservationById = cache(async (id: string) => {
	const { data, error } = await BookingReservationsService.getById(id);
	if (error) {
		console.error("Error when fetching booking reservation by id: " + id, error);
		notFound();
	}

	if (!data) {
		console.error("No data found for booking reservation with id: " + id);
		notFound();
	}

	return data;
});

export const searchBookingReservations = cache(
	async (searchFilters: BookingReservationSearchFilter) => {
		const { data, error } = await BookingReservationsService.search(searchFilters);
		if (error) {
			console.error(
				"Error when searching booking reservations with filters: " +
					JSON.stringify(searchFilters) +
					": ",
				error,
			);
			return emptySearchData;
		}

		if (!data) {
			console.error(
				"No data found for searched booking reservations with filters: " +
					JSON.stringify(searchFilters) +
					": ",
			);
			return emptySearchData;
		}

		return data;
	},
);
