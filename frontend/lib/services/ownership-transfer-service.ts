import { getEden } from "@api/client";
import { emptySearchData } from "@consts";
import {
	zOwnershipTransferSearchField,
	zOwnershipTransferSearchFilter,
	zOwnershipTransferSortField,
} from "@models";
import { normalizeSearchFilters, type SearchParamsInput } from "@utils/url-helper";
import { notFound } from "next/navigation";
import { cache } from "react";

export const OwnershipTransfersService = {
	async search(searchFilters: OwnershipTransferSearchFilter) {
		const eden = await getEden();
		return await eden["ownership-transfers"].get({
			query: searchFilters,
		});
	},

	async getById(id: string) {
		const eden = await getEden();
		return await eden["ownership-transfers"]({
			id,
		}).get();
	},

	async create(data: OwnershipTransferInsertBody) {
		const eden = await getEden();
		return await eden["ownership-transfers"].post(data);
	},

	async adminReview(id: string, data: AdminTransferReviewBody) {
		const eden = await getEden();
		return await eden["ownership-transfers"]({
			id,
		})["admin-review"].patch(data);
	},

	async approveByAdmin(id: string, note?: string) {
		return await OwnershipTransfersService.adminReview(id, {
			status: "approved",
			note,
		});
	},

	async rejectByAdmin(id: string, note?: string) {
		return await OwnershipTransfersService.adminReview(id, {
			status: "rejected",
			note,
		});
	},

	async approveByBuyer(id: string, data: BuyerTransferApprovalBody) {
		const eden = await getEden();
		return await eden["ownership-transfers"]({
			id,
		})["buyer-approve"].patch(data);
	},

	async releasePayout(id: string, data: AdminPayoutReleaseBody) {
		const eden = await getEden();
		return await eden["ownership-transfers"]({
			id,
		})["release-payout"].patch(data);
	},

	async delete(id: string) {
		const eden = await getEden();
		return await eden["ownership-transfers"]({
			id,
		}).delete();
	},
};

export const ownershipTransferSearchFieldOptions = zOwnershipTransferSearchField.unwrap().options;
export const ownershipTransferOrderByOptions = zOwnershipTransferSortField.unwrap().options;

export { sortDirectionOptions } from "@consts";

export async function normalizeOwnershipTransferSearchFilters(
	searchParamsInput: SearchParamsInput,
): Promise<OwnershipTransferSearchFilter> {
	const parsed = await normalizeSearchFilters(searchParamsInput, zOwnershipTransferSearchFilter);

	return {
		page: Math.max(1, parsed.page),
		limit: parsed.limit,
		searchQuery: parsed.searchQuery ?? undefined,
		searchField: parsed.searchField ?? undefined,
		SortField: parsed.SortField ?? undefined,
		orderByDirection: parsed.orderByDirection ?? undefined,
		sellerVerified: parsed.sellerVerified ?? undefined,
		adminStatus: parsed.adminStatus ?? undefined,
		buyerVerified: parsed.buyerVerified ?? undefined,
		payoutReleased: parsed.payoutReleased ?? undefined,
		timeRange: parsed.timeRange
			? {
					start: new Date(parsed.timeRange.start),
					end: new Date(parsed.timeRange.end),
				}
			: undefined,
	};
}

export const fetchOwnershipTransferById = cache(async (id: string) => {
	const { data, error } = await OwnershipTransfersService.getById(id);
	if (error) {
		console.error("Error when fetching ownership transfer by id: " + id, error);
		notFound();
	}

	if (!data) {
		console.error("No data found for ownership transfer with id: " + id);
		notFound();
	}

	return data;
});

export const searchOwnershipTransfers = cache(
	async (searchFilters: OwnershipTransferSearchFilter) => {
		const { data, error } = await OwnershipTransfersService.search(searchFilters);
		if (error) {
			console.error(
				"Error when searching ownership transfers with filters: " +
					JSON.stringify(searchFilters) +
					": ",
				error,
			);
			return emptySearchData;
		}

		if (!data) {
			console.error(
				"No data found for searched ownership transfers with filters: " +
					JSON.stringify(searchFilters) +
					": ",
			);
			return emptySearchData;
		}

		return data;
	},
);
