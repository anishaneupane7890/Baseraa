import { Elysia } from "elysia";

export interface CorsPluginOptions {
  origins?: string[];
  allowCredentials?: boolean;
}

const DEFAULT_ORIGINS = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:3001",
  "http://127.0.0.1:3001",
];

export function resolveCorsOrigins(raw?: string): string[] {
  if (!raw || raw.trim().length === 0) {
    return DEFAULT_ORIGINS;
  }
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function createCorsPlugin(options?: CorsPluginOptions) {
  const allowedOrigins =
    options?.origins ?? resolveCorsOrigins(process.env.CORS_ORIGINS);
  const allowCredentials = options?.allowCredentials ?? true;
  const allowAll = allowedOrigins.includes("*");

  function computeCorsHeaders(
    requestOrigin: string | null,
  ): Record<string, string> {
    const headers: Record<string, string> = {
      "access-control-allow-methods":
        "GET, POST, PUT, PATCH, DELETE, OPTIONS",
      "access-control-allow-headers":
        "Content-Type, Authorization, X-Requested-With",
      "access-control-max-age": "86400",
    };

    if (!requestOrigin) {
      if (allowAll && !allowCredentials) {
        headers["access-control-allow-origin"] = "*";
      }
      return headers;
    }

    if (allowAll) {
      headers["access-control-allow-origin"] = allowCredentials
        ? requestOrigin
        : "*";
      if (allowCredentials) {
        headers["access-control-allow-credentials"] = "true";
        headers["vary"] = "Origin";
      }
      return headers;
    }

    if (allowedOrigins.includes(requestOrigin)) {
      headers["access-control-allow-origin"] = requestOrigin;
      if (allowCredentials) {
        headers["access-control-allow-credentials"] = "true";
      }
      headers["vary"] = "Origin";
    }

    return headers;
  }

  return new Elysia({ name: "baseraa.cors" }).onRequest(
    ({ request, set }) => {
      const origin = request.headers.get("origin");
      const corsHeaders = computeCorsHeaders(origin);

      if (request.method === "OPTIONS") {
        return new Response(null, {
          status: 204,
          headers: corsHeaders,
        });
      }

      for (const [key, value] of Object.entries(corsHeaders)) {
        set.headers[key] = value;
      }
    },
  );
}
