import { Elysia } from "elysia";
import type { HttpDependencies } from "../plugins";
import {
  CreateListingBodySchema,
  IdOrSlugParamSchema,
  IdParamSchema,
  PaginatedPropertyListResponseSchema,
  PropertyDetailResponseSchema,
  SearchListingsQuerySchema,
  SellerListingsFilterSchema,
  SoftDeleteResponseSchema,
  StandardErrorResponses,
  UpdateListingInputSchema,
  toSearchListingsFilter,
} from "../schemas";

export function createPropertiesRoutes(deps: HttpDependencies) {
  return new Elysia({
    name: "baseraa.routes.properties",
    prefix: "/api/v1/properties",
  })
    .use(deps.authPlugin)
    .get(
      "/",
      ({ query, actor }) =>
        deps.services.properties.searchListings(
          toSearchListingsFilter(query),
          actor,
        ),
      {
        optionalAuth: true,
        query: SearchListingsQuerySchema,
        response: {
          200: PaginatedPropertyListResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Properties"],
          summary: "Search approved property listings",
        },
      },
    )
    .get(
      "/mine",
      ({ actor, query }) =>
        deps.services.properties.listSellerListings(actor, query),
      {
        requireAuth: true,
        query: SellerListingsFilterSchema,
        response: {
          200: PaginatedPropertyListResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Properties"],
          summary: "List property listings owned by the authenticated seller",
        },
      },
    )
    .post(
      "/",
      async ({ actor, body, set }) => {
        const created = await deps.services.properties.createListing(
          actor,
          body,
        );
        set.status = 201;
        return created;
      },
      {
        requireAuth: true,
        body: CreateListingBodySchema,
        response: {
          201: PropertyDetailResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Properties"],
          summary: "Create a new property listing with initial media",
        },
      },
    )
    .get(
      "/:id",
      ({ params, actor }) =>
        deps.services.properties.getListingDetail(params.id, actor),
      {
        optionalAuth: true,
        params: IdOrSlugParamSchema,
        response: {
          200: PropertyDetailResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Properties"],
          summary:
            "Get property details, map, media, and booking-gated owner contact",
        },
      },
    )
    .patch(
      "/:id",
      ({ actor, params, body }) =>
        deps.services.properties.updateListing(actor, params.id, body),
      {
        requireAuth: true,
        params: IdParamSchema,
        body: UpdateListingInputSchema,
        response: {
          200: PropertyDetailResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Properties"],
          summary: "Update a property listing",
        },
      },
    )
    .delete(
      "/:id",
      ({ actor, params }) =>
        deps.services.properties.softDeleteListing(actor, params.id),
      {
        requireAuth: true,
        params: IdParamSchema,
        response: {
          200: SoftDeleteResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Properties"],
          summary: "Soft-delete a property listing",
        },
      },
    );
}
