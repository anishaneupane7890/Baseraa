import { getEden } from "@api/client";
import { emptySearchData } from "@consts";
import { cache } from "react";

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

export const fetchBuyerWishlists = cache(async (searchFilters: WishlistSearchFilter) => {
	const { data, error } = await BuyerService.listWishlists(searchFilters);
	if (error || !data) {
		console.error("Error when fetching buyer wishlists:", error);
		return emptySearchData;
	}
	return data;
});

export const fetchBuyerReservations = cache(
	async (searchFilters: BookingReservationSearchFilter) => {
		const { data, error } = await BuyerService.listReservations(searchFilters);
		if (error || !data) {
			console.error("Error when fetching buyer reservations:", error);
			return emptySearchData;
		}
		return data;
	},
);

export const fetchBuyerBookings = cache(async (searchFilters: PropertyBookingSearchFilter) => {
	const { data, error } = await BuyerService.listBookings(searchFilters);
	if (error || !data) {
		console.error("Error when fetching buyer bookings:", error);
		return emptySearchData;
	}
	return data;
});

export const fetchBuyerTransfers = cache(async (searchFilters: OwnershipTransferSearchFilter) => {
	const { data, error } = await BuyerService.listTransfers(searchFilters);
	if (error || !data) {
		console.error("Error when fetching buyer transfers:", error);
		return emptySearchData;
	}
	return data;
});

export const fetchBuyerAppointments = cache(async (searchFilters: AppointmentSearchFilter) => {
	const { data, error } = await BuyerService.listAppointments(searchFilters);
	if (error || !data) {
		console.error("Error when fetching buyer appointments:", error);
		return emptySearchData;
	}
	return data;
});
