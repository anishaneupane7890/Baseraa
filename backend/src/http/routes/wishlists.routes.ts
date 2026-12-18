import { Elysia } from "elysia";
import { PaginationQuerySchema } from "../../services/shared";
import type { HttpDependencies } from "../plugins";
import {
  PaginatedWishlistResponseSchema,
  PropertyIdParamSchema,
  StandardErrorResponses,
  WishlistRemoveResponseSchema,
  WishlistStatusResponseSchema,
  WishlistStrictSavedResponseSchema,
  WishlistToggleResponseSchema,
} from "../schemas";

export function createWishlistsRoutes(deps: HttpDependencies) {
  return new Elysia({
    name: "baseraa.routes.wishlists",
    prefix: "/api/v1/wishlists",
  })
    .use(deps.authPlugin)
    .get(
      "/",
      ({ actor, query }) => deps.services.wishlists.listMine(actor, query),
      {
        requireAuth: true,
        query: PaginationQuerySchema,
        response: {
          200: PaginatedWishlistResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Wishlists"],
          summary: "List saved wishlist properties for the current user",
        },
      },
    )
    .get(
      "/:propertyId/status",
      async ({ actor, params }) => ({
        propertyId: params.propertyId,
        saved: await deps.services.wishlists.isSaved(actor, params.propertyId),
      }),
      {
        requireAuth: true,
        params: PropertyIdParamSchema,
        response: {
          200: WishlistStatusResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Wishlists"],
          summary: "Check if a property is in the current user's wishlist",
        },
      },
    )
    .put(
      "/:propertyId",
      ({ actor, params }) =>
        deps.services.wishlists.add(actor, params.propertyId),
      {
        requireAuth: true,
        params: PropertyIdParamSchema,
        response: {
          200: WishlistStrictSavedResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Wishlists"],
          summary: "Add a property to the current user's wishlist",
        },
      },
    )
    .post(
      "/:propertyId/toggle",
      ({ actor, params }) =>
        deps.services.wishlists.toggle(actor, params.propertyId),
      {
        requireAuth: true,
        params: PropertyIdParamSchema,
        response: {
          200: WishlistToggleResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Wishlists"],
          summary: "Toggle a property in the current user's wishlist",
        },
      },
    )
    .delete(
      "/:propertyId",
      ({ actor, params }) =>
        deps.services.wishlists.remove(actor, params.propertyId),
      {
        requireAuth: true,
        params: PropertyIdParamSchema,
        response: {
          200: WishlistRemoveResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Wishlists"],
          summary: "Remove a property from the current user's wishlist",
        },
      },
    );
}
