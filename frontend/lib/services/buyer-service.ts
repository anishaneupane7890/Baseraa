import { getEden } from "@api/client";
import { emptySearchData } from "@consts";
import { zWishlistSearchFilter } from "@models";
import { normalizeSearchFilters, type SearchParamsInput } from "@utils/url-helper";
import { cache } from "react";

import type { DashboardListResult } from "./seller-service";

export const BuyerService = {
	async listWishlists(searchFilters: WishlistSearchFilter) {
		const eden = await getEden();
		return await eden.buyer.wishlists.get({
			query: searchFilters,
		});
	},

	async listReservations(searchFilters: BookingReservationSearchFilter) {
		const eden = await getEden();
		return await eden.buyer.reservations.get({
			query: searchFilters,
		});
	},

	async listBookings(searchFilters: PropertyBookingSearchFilter) {
		const eden = await getEden();
		return await eden.buyer.bookings.get({
			query: searchFilters,
		});
	},

	async listTransfers(searchFilters: OwnershipTransferSearchFilter) {
		const eden = await getEden();
		return await eden.buyer.transfers.get({
			query: searchFilters,
		});
	},

	async listAppointments(searchFilters: AppointmentSearchFilter) {
		const eden = await getEden();
		return await eden.buyer.appointments.get({
			query: searchFilters,
		});
	},

	async cancelAppointment(id: string) {
		const eden = await getEden();
		return await eden.buyer
			.appointments({
				id,
			})
			.cancel.patch();
	},

	async cancelReservation(id: string) {
		const eden = await getEden();
		return await eden.buyer
			.reservations({
				id,
			})
			.cancel.patch();
	},

	async requestCancelBooking(id: string, data: BookingCancelRequestBody) {
		const eden = await getEden();
		return await eden.buyer
			.bookings({
				id,
			})
			["request-cancel"].patch(data);
	},

	async approveTransfer(id: string, data: BuyerTransferApprovalBody) {
		const eden = await getEden();
		return await eden.buyer
			.transfers({
				id,
			})
			.approve.patch(data);
	},
};

export async function normalizeWishlistSearchFilters(
	searchParamsInput: SearchParamsInput,
): Promise<WishlistSearchFilter> {
	const parsed = await normalizeSearchFilters(searchParamsInput, zWishlistSearchFilter);
	return {
		page: Math.max(1, parsed.page),
		limit: parsed.limit,
		searchQuery: parsed.searchQuery ?? undefined,
	};
}

export const fetchBuyerWishlists = cache(
	async (
		searchFilters: WishlistSearchFilter,
	): Promise<DashboardListResult<WishlistSearchResult>> => {
		const { data, error } = await BuyerService.listWishlists(searchFilters);
		if (error || !data) {
			console.error("Error when fetching buyer wishlists:", error);
			return { ...emptySearchData, data: [], hasError: true };
		}
		return { ...data, hasError: false };
	},
);

export const fetchBuyerReservations = cache(
	async (
		searchFilters: BookingReservationSearchFilter,
	): Promise<DashboardListResult<BookingReservationSearchResult>> => {
		const { data, error } = await BuyerService.listReservations(searchFilters);
		if (error || !data) {
			console.error("Error when fetching buyer reservations:", error);
			return { ...emptySearchData, data: [], hasError: true };
		}
		return { ...data, hasError: false };
	},
);

export const fetchBuyerBookings = cache(
	async (
		searchFilters: PropertyBookingSearchFilter,
	): Promise<DashboardListResult<PropertyBookingSearchResult>> => {
		const { data, error } = await BuyerService.listBookings(searchFilters);
		if (error || !data) {
			console.error("Error when fetching buyer bookings:", error);
			return { ...emptySearchData, data: [], hasError: true };
		}
		return { ...data, hasError: false };
	},
);

export const fetchBuyerTransfers = cache(
	async (
		searchFilters: OwnershipTransferSearchFilter,
	): Promise<DashboardListResult<OwnershipTransferSearchResult>> => {
		const { data, error } = await BuyerService.listTransfers(searchFilters);
		if (error || !data) {
			console.error("Error when fetching buyer transfers:", error);
			return { ...emptySearchData, data: [], hasError: true };
		}
		return { ...data, hasError: false };
	},
);

export const fetchBuyerAppointments = cache(
	async (
		searchFilters: AppointmentSearchFilter,
	): Promise<DashboardListResult<AppointmentSearchResult>> => {
		const { data, error } = await BuyerService.listAppointments(searchFilters);
		if (error || !data) {
			console.error("Error when fetching buyer appointments:", error);
			return { ...emptySearchData, data: [], hasError: true };
		}
		return { ...data, hasError: false };
	},
);
