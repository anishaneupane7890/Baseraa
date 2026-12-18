import { Elysia } from "elysia";
import type { HttpDependencies } from "../plugins";
import { HealthResponseSchema } from "../schemas";

export function createHealthRoutes(deps: HttpDependencies) {
  const buildHealth = () => ({
    status: "ok" as const,
    service: "baseraa-backend" as const,
    timestamp: deps.clock(),
  });

  return new Elysia({ name: "baseraa.routes.health" })
    .get("/health", buildHealth, {
      response: { 200: HealthResponseSchema },
      detail: { tags: ["Health"], summary: "Health check" },
    })
    .get("/api/v1/health", buildHealth, {
      response: { 200: HealthResponseSchema },
      detail: { tags: ["Health"], summary: "API v1 health check" },
    });
}
