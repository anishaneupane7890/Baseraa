import { getEden } from "@api/client";
import { emptySearchData } from "@consts";
import {
	zAppointmentSearchFilter,
	zBookingReservationSearchFilter,
	zOwnershipTransferSearchFilter,
	zPropertyBookingSearchFilter,
} from "@models";
import { normalizeSearchFilters, type SearchParamsInput } from "@utils/url-helper";
import { cache } from "react";

export type DashboardListResult<TData extends { data: unknown[]; meta: PaginationMeta }> = TData & {
	hasError: boolean;
};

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

export async function normalizeReservationSearchFilters(
	searchParamsInput: SearchParamsInput,
): Promise<BookingReservationSearchFilter> {
	const parsed = await normalizeSearchFilters(searchParamsInput, zBookingReservationSearchFilter);
	return {
		page: Math.max(1, parsed.page),
		limit: parsed.limit,
		searchQuery: parsed.searchQuery ?? undefined,
		bookingStatus: parsed.bookingStatus ?? undefined,
		propertyId: parsed.propertyId ?? undefined,
	};
}

export async function normalizeBookingSearchFilters(
	searchParamsInput: SearchParamsInput,
): Promise<PropertyBookingSearchFilter> {
	const parsed = await normalizeSearchFilters(searchParamsInput, zPropertyBookingSearchFilter);
	return {
		page: Math.max(1, parsed.page),
		limit: parsed.limit,
		searchQuery: parsed.searchQuery ?? undefined,
		propertyId: parsed.propertyId ?? undefined,
	};
}

export async function normalizeTransferSearchFilters(
	searchParamsInput: SearchParamsInput,
): Promise<OwnershipTransferSearchFilter> {
	const parsed = await normalizeSearchFilters(searchParamsInput, zOwnershipTransferSearchFilter);
	return {
		page: Math.max(1, parsed.page),
		limit: parsed.limit,
		searchQuery: parsed.searchQuery ?? undefined,
		adminStatus: parsed.adminStatus ?? undefined,
	};
}

export async function normalizeAppointmentSearchFilters(
	searchParamsInput: SearchParamsInput,
): Promise<AppointmentSearchFilter> {
	const parsed = await normalizeSearchFilters(searchParamsInput, zAppointmentSearchFilter);
	return {
		page: Math.max(1, parsed.page),
		limit: parsed.limit,
		searchQuery: parsed.searchQuery ?? undefined,
		status: parsed.status ?? undefined,
		propertyId: parsed.propertyId ?? undefined,
	};
}

export const fetchSellerProperties = cache(
	async (
		searchFilters: PropertySearchFilter,
	): Promise<DashboardListResult<PropertySearchResult>> => {
		const { data, error } = await SellerService.listProperties(searchFilters);
		if (error || !data) {
			console.error("Error when fetching seller properties:", error);
			return { ...emptySearchData, data: [], hasError: true };
		}
		return { ...data, hasError: false };
	},
);

export const fetchSellerReservations = cache(
	async (
		searchFilters: BookingReservationSearchFilter,
	): Promise<DashboardListResult<BookingReservationSearchResult>> => {
		const { data, error } = await SellerService.listReservations(searchFilters);
		if (error || !data) {
			console.error("Error when fetching seller reservations:", error);
			return { ...emptySearchData, data: [], hasError: true };
		}
		return { ...data, hasError: false };
	},
);

export const fetchSellerBookings = cache(
	async (
		searchFilters: PropertyBookingSearchFilter,
	): Promise<DashboardListResult<PropertyBookingSearchResult>> => {
		const { data, error } = await SellerService.listBookings(searchFilters);
		if (error || !data) {
			console.error("Error when fetching seller bookings:", error);
			return { ...emptySearchData, data: [], hasError: true };
		}
		return { ...data, hasError: false };
	},
);

export const fetchSellerTransfers = cache(
	async (
		searchFilters: OwnershipTransferSearchFilter,
	): Promise<DashboardListResult<OwnershipTransferSearchResult>> => {
		const { data, error } = await SellerService.listTransfers(searchFilters);
		if (error || !data) {
			console.error("Error when fetching seller transfers:", error);
			return { ...emptySearchData, data: [], hasError: true };
		}
		return { ...data, hasError: false };
	},
);

export const fetchSellerAppointments = cache(
	async (
		searchFilters: AppointmentSearchFilter,
	): Promise<DashboardListResult<AppointmentSearchResult>> => {
		const { data, error } = await SellerService.listAppointments(searchFilters);
		if (error || !data) {
			console.error("Error when fetching seller appointments:", error);
			return { ...emptySearchData, data: [], hasError: true };
		}
		return { ...data, hasError: false };
	},
);
