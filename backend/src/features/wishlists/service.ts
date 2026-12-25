import { properties, wishlists } from "@database/tables";
import { db } from "@orm/client";
import type { PaginationMeta } from "@schemas/utility_types";
import type {
	WishlistSearchFilter,
	WishlistSearchResult,
	WishlistToggleResponse,
} from "@schemas/wishlist_models";
import { and, asc, desc, eq } from "drizzle-orm";

import type { AppUser } from "@/auth/user_class";
import { NotFoundError } from "@/error_handler";

import { checkIdExists } from "../base_service";
import { getPropertyExtraFields, mapPropertyRow } from "../properties/service";

class _WishlistService {
	async toggle(propertyId: string, user: AppUser): Promise<WishlistToggleResponse> {
		user.ensureLoggedIn();

		const exists = await checkIdExists(properties, propertyId);
		if (!exists) {
			throw NotFoundError(`Property ${propertyId} does not exist`, {
				user: user.errorContext,
				operation: "toggle wishlist",
			});
		}

		return await db.transaction(async (tx) => {
			const deleted = await tx
				.delete(wishlists)
				.where(and(eq(wishlists.buyerId, user.id), eq(wishlists.propertyId, propertyId)))
				.returning({ propertyId: wishlists.propertyId });

			if (deleted.length > 0) {
				return { isWishlisted: false };
			}

			await tx.insert(wishlists).values({ buyerId: user.id, propertyId });
			return { isWishlisted: true };
		});
	}

	async listMine(filters: WishlistSearchFilter, user: AppUser): Promise<WishlistSearchResult> {
		user.ensureLoggedIn();

		const where = eq(wishlists.buyerId, user.id);
		const orderBy =
			filters.orderByDirection === "ascending"
				? asc(wishlists.createdAt)
				: desc(wishlists.createdAt);

		const [rows, totalItems] = await Promise.all([
			db.query.wishlists.findMany({
				where,
				orderBy,
				offset: (filters.page - 1) * filters.limit,
				limit: filters.limit,
				with: {
					property: {
						extras: (fields) => getPropertyExtraFields(user, fields.id),
						with: {
							seller: true,
						},
					},
				},
			}),
			db.$count(wishlists, where),
		]);

		const totalPages = Math.max(1, Math.ceil(totalItems / filters.limit));
		const page = Math.min(filters.page, totalPages);
		const meta: PaginationMeta = {
			page,
			limit: filters.limit,
			totalItems,
			totalPages,
			hasNextPage: page < totalPages,
			hasPreviousPage: page > 1,
		};

		const data = rows.map((row) => ({
			...row,
			property: mapPropertyRow(row.property),
		}));

		return { data, meta };
	}
}

export const WishlistService = new _WishlistService();
