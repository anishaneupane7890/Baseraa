import { getEden } from "@api/client";
import { emptySearchData } from "@consts";
import { cache } from "react";

export const SellerService = {
	async listProperties(searchFilters: PropertySearchFilter) {
		const eden = await getEden();
		return await eden.seller.properties.get({
			query: searchFilters,
		});
	},

	async updateProperty(id: string, data: PropertyUpdateBody) {
		const eden = await getEden();
		return await eden.seller
			.properties({
				id,
			})
			.patch(data);
	},

	async listReservations(searchFilters: BookingReservationSearchFilter) {
		const eden = await getEden();
		return await eden.seller.reservations.get({
			query: searchFilters,
		});
	},

	async listBookings(searchFilters: PropertyBookingSearchFilter) {
		const eden = await getEden();
		return await eden.seller.bookings.get({
			query: searchFilters,
		});
	},

	async listTransfers(searchFilters: OwnershipTransferSearchFilter) {
		const eden = await getEden();
		return await eden.seller.transfers.get({
			query: searchFilters,
		});
	},

	async showTransfer(data: OwnershipTransferInsertBody) {
		const eden = await getEden();
		return await eden.seller.transfers.post(data);
	},

	async listAppointments(searchFilters: AppointmentSearchFilter) {
		const eden = await getEden();
		return await eden.seller.appointments.get({
			query: searchFilters,
		});
	},

	async decideAppointment(id: string, data: AppointmentDecisionBody) {
		const eden = await getEden();
		return await eden.seller
			.appointments({
				id,
			})
			.decision.patch(data);
	},
};

export const fetchSellerProperties = cache(async (searchFilters: PropertySearchFilter) => {
	const { data, error } = await SellerService.listProperties(searchFilters);
	if (error || !data) {
		console.error("Error when fetching seller properties:", error);
		return emptySearchData;
	}
	return data;
});

export const fetchSellerReservations = cache(
	async (searchFilters: BookingReservationSearchFilter) => {
		const { data, error } = await SellerService.listReservations(searchFilters);
		if (error || !data) {
			console.error("Error when fetching seller reservations:", error);
			return emptySearchData;
		}
		return data;
	},
);

export const fetchSellerBookings = cache(async (searchFilters: PropertyBookingSearchFilter) => {
	const { data, error } = await SellerService.listBookings(searchFilters);
	if (error || !data) {
		console.error("Error when fetching seller bookings:", error);
		return emptySearchData;
	}
	return data;
});

export const fetchSellerTransfers = cache(async (searchFilters: OwnershipTransferSearchFilter) => {
	const { data, error } = await SellerService.listTransfers(searchFilters);
	if (error || !data) {
		console.error("Error when fetching seller transfers:", error);
		return emptySearchData;
	}
	return data;
});

export const fetchSellerAppointments = cache(async (searchFilters: AppointmentSearchFilter) => {
	const { data, error } = await SellerService.listAppointments(searchFilters);
	if (error || !data) {
		console.error("Error when fetching seller appointments:", error);
		return emptySearchData;
	}
	return data;
});
