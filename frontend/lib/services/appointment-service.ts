import { getEden } from "@api/client";
import { emptySearchData } from "@consts";
import { zAppointmentSearchField, zAppointmentSearchFilter, zAppointmentSortField } from "@models";
import { normalizeSearchFilters, type SearchParamsInput } from "@utils/url-helper";
import { notFound } from "next/navigation";
import { cache } from "react";

export const AppointmentsService = {
	async search(searchFilters: AppointmentSearchFilter) {
		const eden = await getEden();
		return await eden.appointments.get({
			query: searchFilters,
		});
	},

	async selectById(id: string) {
		const eden = await getEden();
		return await eden
			.appointments({
				id,
			})
			.get();
	},

	async insert(data: AppointmentInsertBody) {
		const eden = await getEden();
		return await eden.appointments.post(data);
	},

	async cancel(id: string) {
		const eden = await getEden();
		return await eden
			.appointments({
				id,
			})
			.cancel.patch();
	},

	async decide(id: string, data: AppointmentDecisionBody) {
		const eden = await getEden();
		return await eden
			.appointments({
				id,
			})
			.decision.patch(data);
	},

	async delete(id: string) {
		const eden = await getEden();
		return await eden
			.appointments({
				id,
			})
			.delete();
	},
};

export const appointmentSearchFieldOptions = zAppointmentSearchField.unwrap().options;
export const appointmentOrderByOptions = zAppointmentSortField.unwrap().options;

export { sortDirectionOptions } from "@consts";

export async function normalizeAppointmentSearchFilters(
	searchParamsInput: SearchParamsInput,
): Promise<AppointmentSearchFilter> {
	const parsed = await normalizeSearchFilters(searchParamsInput, zAppointmentSearchFilter);

	return {
		page: Math.max(1, parsed.page),
		limit: parsed.limit,
		searchQuery: parsed.searchQuery ?? undefined,
		searchField: parsed.searchField ?? undefined,
		SortField: parsed.SortField ?? undefined,
		orderByDirection: parsed.orderByDirection ?? undefined,
		propertyId: parsed.propertyId ?? undefined,
		buyerId: parsed.buyerId ?? undefined,
		status: parsed.status ?? undefined,
		timeRange: parsed.timeRange
			? {
					start: new Date(parsed.timeRange.start),
					end: new Date(parsed.timeRange.end),
				}
			: undefined,
	};
}

export const fetchAppointmentById = cache(async (id: string) => {
	const { data, error } = await AppointmentsService.selectById(id);
	if (error) {
		console.error("Error when fetching appointment by id: " + id, error);
		notFound();
	}

	if (!data) {
		console.error("No data found for appointment with id: " + id);
		notFound();
	}

	return data;
});

export const searchAppointments = cache(async (searchFilters: AppointmentSearchFilter) => {
	const { data, error } = await AppointmentsService.search(searchFilters);
	if (error) {
		console.error(
			"Error when searching appointments with filters: " +
				JSON.stringify(searchFilters) +
				": ",
			error,
		);
		return emptySearchData;
	}

	if (!data) {
		console.error(
			"No data found for searched appointments with filters: " +
				JSON.stringify(searchFilters) +
				": ",
		);
		return emptySearchData;
	}

	return data;
});
