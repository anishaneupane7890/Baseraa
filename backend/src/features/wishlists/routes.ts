import { elysiaModels } from "@schemas/elysia_models";
import Elysia from "elysia";

import { globalErrorHandler } from "@/error_handler";
import { optionalAuthPlugin } from "@/route-macros/auth-macro";

import { getDetails } from "../open_api_helper";
import { WishlistService } from "./service";

const openApiDetails = getDetails("wishlists");

export const wishlistRoutes = new Elysia({
	name: "wishlist-routes",
	prefix: "/wishlists",
})
	.use(optionalAuthPlugin)
	.use(elysiaModels)
	.use(globalErrorHandler)
	.get(
		"/",
		async ({ query, user, status }) => {
			const data = await WishlistService.listMine(query, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSearch,
			query: "WishlistSearchFilter",
			response: {
				200: "WishlistSearchResult",
			},
		},
	)
	.patch(
		"/:id",
		async ({ params, user, status }) => {
			const data = await WishlistService.toggle(params.id, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forToggleLike,
			response: {
				200: "WishlistToggleResponse",
			},
		},
	);
