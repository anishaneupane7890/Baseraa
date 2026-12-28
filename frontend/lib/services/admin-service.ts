import { getEden } from "@api/client";
import { emptySearchData } from "@consts";
import { zAdminUserSearchField, zAdminUserSearchFilter, zAdminUserSortField } from "@models";
import { normalizeSearchFilters, type SearchParamsInput } from "@utils/url-helper";
import { cache } from "react";

export const AdminService = {
	async getStats() {
		const eden = await getEden();
		return await eden.admin.stats.get();
	},

	async listUsers(searchFilters: AdminUserSearchFilter) {
		const eden = await getEden();
		return await eden.admin.users.get({
			query: searchFilters,
		});
	},

	async setUserBan(id: string, data: AdminBanUserBody) {
		const eden = await getEden();
		return await eden.admin
			.users({
				id,
			})
			.ban.patch(data);
	},

	async setUserRole(id: string, data: AdminUpdateUserRoleBody) {
		const eden = await getEden();
		return await eden.admin
			.users({
				id,
			})
			.role.patch(data);
	},
};

export const adminUserSearchFieldOptions = zAdminUserSearchField.unwrap().options;
export const adminUserOrderByOptions = zAdminUserSortField.unwrap().options;

export { sortDirectionOptions } from "@consts";

export async function normalizeAdminUserSearchFilters(
	searchParamsInput: SearchParamsInput,
): Promise<AdminUserSearchFilter> {
	const parsed = await normalizeSearchFilters(searchParamsInput, zAdminUserSearchFilter);

	return {
		page: Math.max(1, parsed.page),
		limit: parsed.limit,
		searchQuery: parsed.searchQuery ?? undefined,
		searchField: parsed.searchField ?? undefined,
		SortField: parsed.SortField ?? undefined,
		orderByDirection: parsed.orderByDirection ?? undefined,
		role: parsed.role ?? undefined,
		banned: parsed.banned ?? undefined,
		timeRange: parsed.timeRange
			? {
					start: new Date(parsed.timeRange.start),
					end: new Date(parsed.timeRange.end),
				}
			: undefined,
	};
}

export const fetchAdminStats = cache(async () => {
	const { data, error } = await AdminService.getStats();
	if (error || !data) {
		console.error("Error when fetching admin stats:", error);
		return null;
	}
	return data;
});

export const searchAdminUsers = cache(async (searchFilters: AdminUserSearchFilter) => {
	const { data, error } = await AdminService.listUsers(searchFilters);
	if (error) {
		console.error(
			"Error when searching admin users with filters: " +
				JSON.stringify(searchFilters) +
				": ",
			error,
		);
		return emptySearchData;
	}

	if (!data) {
		console.error(
			"No data found for searched admin users with filters: " +
				JSON.stringify(searchFilters) +
				": ",
		);
		return emptySearchData;
	}

	return data;
});
