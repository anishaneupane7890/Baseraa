import { createApp, type BaseraaApp } from "../../app";
import {
  createTestContext,
  type TestContext,
} from "../../services/__tests__/test-db";

export interface HttpRequestOptions {
  body?: unknown;
  token?: string;
  cookie?: string;
  headers?: Record<string, string>;
}

export interface HttpJsonResponse<T = unknown> {
  status: number;
  headers: Headers;
  body: T;
  setCookie: string | null;
}

export interface HttpTestContext extends TestContext {
  app: BaseraaApp;
  request: <T = unknown>(
    method: string,
    path: string,
    options?: HttpRequestOptions,
  ) => Promise<HttpJsonResponse<T>>;
  formRequest: <T = unknown>(
    method: string,
    path: string,
    formData: FormData,
    options?: Omit<HttpRequestOptions, "body">,
  ) => Promise<HttpJsonResponse<T>>;
  rawRequest: (
    method: string,
    path: string,
    options?: HttpRequestOptions,
  ) => Promise<Response>;
}

export function extractSessionCookiePair(setCookieHeader: string | null): string | null {
  if (!setCookieHeader) return null;
  const match = /(baseraa_session=[^;]+)/.exec(setCookieHeader);
  return match?.[1] ?? null;
}

export async function createHttpTestContext(
  initialNow = new Date("2026-12-18T08:00:00.000Z"),
): Promise<HttpTestContext> {
  const ctx = await createTestContext(initialNow);
  const app = createApp({
    services: ctx.services,
    storage: ctx.storage,
    clock: ctx.now,
    corsOrigins: ["http://localhost:3000"],
    isProduction: false,
  });

  async function rawRequest(
    method: string,
    path: string,
    options?: HttpRequestOptions,
  ): Promise<Response> {
    const headers = new Headers(options?.headers);
    if (options?.token) {
      headers.set("authorization", `Bearer ${options.token}`);
    }
    if (options?.cookie) {
      headers.set("cookie", options.cookie);
    }

    let bodyInit: BodyInit | undefined;
    if (options?.body !== undefined) {
      if (typeof options.body === "string") {
        bodyInit = options.body;
        if (!headers.has("content-type")) {
          headers.set("content-type", "application/json");
        }
      } else {
        bodyInit = JSON.stringify(options.body);
        headers.set("content-type", "application/json");
      }
    }

    return app.handle(
      new Request(`http://localhost${path}`, {
        method,
        headers,
        body: bodyInit,
      }),
    );
  }

  async function request<T = unknown>(
    method: string,
    path: string,
    options?: HttpRequestOptions,
  ): Promise<HttpJsonResponse<T>> {
    const res = await rawRequest(method, path, options);
    const text = await res.text();
    const parsed = text.length > 0 ? (JSON.parse(text) as T) : (null as T);
    return {
      status: res.status,
      headers: res.headers,
      body: parsed,
      setCookie: res.headers.get("set-cookie"),
    };
  }

  async function formRequest<T = unknown>(
    method: string,
    path: string,
    formData: FormData,
    options?: Omit<HttpRequestOptions, "body">,
  ): Promise<HttpJsonResponse<T>> {
    const headers = new Headers(options?.headers);
    if (options?.token) {
      headers.set("authorization", `Bearer ${options.token}`);
    }
    if (options?.cookie) {
      headers.set("cookie", options.cookie);
    }

    const res = await app.handle(
      new Request(`http://localhost${path}`, {
        method,
        headers,
        body: formData,
      }),
    );
    const text = await res.text();
    const parsed = text.length > 0 ? (JSON.parse(text) as T) : (null as T);
    return {
      status: res.status,
      headers: res.headers,
      body: parsed,
      setCookie: res.headers.get("set-cookie"),
    };
  }

  return {
    ...ctx,
    app,
    request,
    formRequest,
    rawRequest,
  };
}
