import { Elysia } from "elysia";
import type { HttpDependencies } from "../plugins";
import { StandardErrorResponses, UserDashboardResponseSchema } from "../schemas";

export function createDashboardsRoutes(deps: HttpDependencies) {
  return new Elysia({
    name: "baseraa.routes.dashboards",
    prefix: "/api/v1/dashboards",
  })
    .use(deps.authPlugin)
    .get(
      "/me",
      ({ actor }) => deps.services.dashboards.getUserDashboard(actor),
      {
        requireAuth: true,
        response: {
          200: UserDashboardResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Dashboards"],
          summary:
            "Get unified buyer and seller dashboard metrics for the current user",
        },
      },
    );
}
