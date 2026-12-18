import { Elysia } from "elysia";
import { PaginationQuerySchema } from "../../services/shared";
import type { HttpDependencies } from "../plugins";
import {
  DeletedOnlyResponseSchema,
  IdParamSchema,
  MortgageQuoteInputSchema,
  MortgageQuoteResponseSchema,
  PaginatedMortgageAnalysesResponseSchema,
  SaveMortgageAnalysisInputSchema,
  SavedMortgageWithQuoteSchema,
  StandardErrorResponses,
  UpdateMortgageAnalysisInputSchema,
} from "../schemas";

export function createMortgageRoutes(deps: HttpDependencies) {
  return new Elysia({
    name: "baseraa.routes.mortgage",
    prefix: "/api/v1/mortgage",
  })
    .use(deps.authPlugin)
    .post(
      "/quote",
      ({ body }) => deps.services.mortgage.calculateQuote(body),
      {
        body: MortgageQuoteInputSchema,
        response: {
          200: MortgageQuoteResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Mortgage"],
          summary: "Calculate a mortgage EMI quote and optional yearly schedule",
        },
      },
    )
    .get(
      "/analyses",
      ({ actor, query }) => deps.services.mortgage.listMine(actor, query),
      {
        requireAuth: true,
        query: PaginationQuerySchema,
        response: {
          200: PaginatedMortgageAnalysesResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Mortgage"],
          summary: "List saved mortgage analyses for the current user",
        },
      },
    )
    .post(
      "/analyses",
      async ({ actor, body, set }) => {
        const saved = await deps.services.mortgage.saveAnalysis(actor, body);
        set.status = 201;
        return saved;
      },
      {
        requireAuth: true,
        body: SaveMortgageAnalysisInputSchema,
        response: {
          201: SavedMortgageWithQuoteSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Mortgage"],
          summary: "Save a mortgage analysis snapshot",
        },
      },
    )
    .get(
      "/analyses/:id",
      ({ actor, params }) => deps.services.mortgage.getById(actor, params.id),
      {
        requireAuth: true,
        params: IdParamSchema,
        response: {
          200: SavedMortgageWithQuoteSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Mortgage"],
          summary: "Get a saved mortgage analysis with calculated quote",
        },
      },
    )
    .patch(
      "/analyses/:id",
      ({ actor, params, body }) =>
        deps.services.mortgage.update(actor, params.id, body),
      {
        requireAuth: true,
        params: IdParamSchema,
        body: UpdateMortgageAnalysisInputSchema,
        response: {
          200: SavedMortgageWithQuoteSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Mortgage"],
          summary: "Update a saved mortgage analysis",
        },
      },
    )
    .delete(
      "/analyses/:id",
      ({ actor, params }) => deps.services.mortgage.remove(actor, params.id),
      {
        requireAuth: true,
        params: IdParamSchema,
        response: {
          200: DeletedOnlyResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Mortgage"],
          summary: "Delete a saved mortgage analysis",
        },
      },
    );
}
