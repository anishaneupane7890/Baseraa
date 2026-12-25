import type { ApiErrorCode, ApiErrorEnvelope } from "../types";

const SESSION_TOKEN_KEY = "baseraa_session_token";
~!
export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode | "NETWORK_ERROR";
  readonly details?: Record<string, unknown>;

  constructor(
    status: number,
    code: ApiErrorCode | "NETWORK_ERROR",
    message: string,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isForbidden(): boolean {
    return this.status === 403;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }

  get isNetworkError(): boolean {
    return this.code === "NETWORK_ERROR";
  }
}

export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  // Empty string uses Next.js same-origin rewrites (/api/v1/* -> backend).
  return "";
}

export function getStoredSessionToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(SESSION_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredSessionToken(token: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (token) {
      window.sessionStorage.setItem(SESSION_TOKEN_KEY, token);
    } else {
      window.sessionStorage.removeItem(SESSION_TOKEN_KEY);
    }
  } catch {
    // Ignore storage restriction errors.
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  isMultipart?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${baseUrl}${normalizedPath}`;

  const headers = new Headers(options.headers);
  const token = getStoredSessionToken();
  if (token && !headers.has("authorization")) {
    headers.set("authorization", `Bearer ${token}`);
  }

  let body: BodyInit | undefined;
  if (options.isMultipart && options.body instanceof FormData) {
    body = options.body;
  } else if (options.body !== undefined) {
    if (!headers.has("content-type")) {
      headers.set("content-type", "application/json");
    }
    body = JSON.stringify(options.body);
  }

  let res: Response;
  try {
    res = await fetch(url, {
      ...options,
      headers,
      body,
      credentials: "include",
    });
  } catch {
    throw new ApiError(
      0,
      "NETWORK_ERROR",
      "Unable to reach the Baseraa API server. Please ensure the backend is running on port 3001.",
    );
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const contentType = res.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await res.json().catch(() => null) : null;

  if (!res.ok) {
    const errPayload = payload as Partial<ApiErrorEnvelope> | null;
    if (errPayload?.error?.code && errPayload?.error?.message) {
      throw new ApiError(
        res.status,
        errPayload.error.code,
        errPayload.error.message,
        errPayload.error.details,
      );
    }
    throw new ApiError(
      res.status,
      "INTERNAL_ERROR",
      `Request failed with status ${res.status}`,
    );
  }

  return payload as T;
}

export const api = {
  get: <T>(path: string, init?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...init, method: "GET" }),
  post: <T>(
    path: string,
    body?: unknown,
    init?: Omit<RequestOptions, "method" | "body">,
  ) => apiRequest<T>(path, { ...init, method: "POST", body }),
  put: <T>(
    path: string,
    body?: unknown,
    init?: Omit<RequestOptions, "method" | "body">,
  ) => apiRequest<T>(path, { ...init, method: "PUT", body }),
  patch: <T>(
    path: string,
    body?: unknown,
    init?: Omit<RequestOptions, "method" | "body">,
  ) => apiRequest<T>(path, { ...init, method: "PATCH", body }),
  del: <T>(path: string, init?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...init, method: "DELETE" }),
  upload: <T>(path: string, formData: FormData) =>
    apiRequest<T>(path, { method: "POST", body: formData, isMultipart: true }),
};
