import { Elysia, type Cookie } from "elysia";
import { TypeCompiler } from "elysia/type-system";
import type { Session } from "../../db/schema";
import { IpAddressSchema, type UserPublic } from "../../db/typebox";
import type { AuthService } from "../../services/auth.service";
import type { BaseraaServices } from "../../services";
import {
  Errors,
  ServiceError,
  type Actor,
  type StorageAdapter,
} from "../../services/shared";

export const DEFAULT_SESSION_COOKIE_NAME = "baseraa_session";

const ipCompiler = TypeCompiler.Compile(IpAddressSchema);

export function extractSessionToken(
  request: Request,
  cookie: Record<string, Cookie<unknown> | undefined>,
  cookieName = DEFAULT_SESSION_COOKIE_NAME,
): string | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader) {
    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (match && match[1] && match[1].trim().length > 0) {
      return match[1].trim();
    }
  }

  const cookieVal = cookie[cookieName]?.value;
  if (typeof cookieVal === "string" && cookieVal.trim().length > 0) {
    return cookieVal.trim();
  }

  return null;
}

export function setSessionCookie(
  cookie: Record<string, Cookie<unknown> | undefined>,
  cookieName: string,
  token: string,
  expiresAt: Date,
  isProduction: boolean,
): void {
  const target = cookie[cookieName];
  if (!target) return;
  target.set({
    value: token,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
    secure: isProduction,
  });
}

export function clearSessionCookie(
  cookie: Record<string, Cookie<unknown> | undefined>,
  cookieName: string,
  isProduction: boolean,
): void {
  const target = cookie[cookieName];
  if (!target) return;
  target.set({
    value: "",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
    secure: isProduction,
  });
  target.remove();
}

export function extractClientMeta(
  request: Request,
  server?: { requestIP?: (req: Request) => { address: string } | null } | null,
): { userAgent: string | null; ipAddress: string | null } {
  const rawUa = request.headers.get("user-agent")?.trim() ?? "";
  const userAgent = rawUa.length > 0 ? rawUa.slice(0, 255) : null;

  const forwardedFor = request.headers.get("x-forwarded-for");
  const candidateIp = forwardedFor
    ? forwardedFor.split(",")[0]?.trim()
    : server?.requestIP?.(request)?.address?.trim();

  const ipAddress =
    candidateIp && ipCompiler.Check(candidateIp) ? candidateIp : null;

  return { userAgent, ipAddress };
}

export type AuthContextValues = {
  actor: Actor;
  authUser: UserPublic;
  authSession: Session;
  sessionToken: string;
};

export type OptionalAuthContextValues = {
  actor: Actor | null;
  authUser: UserPublic | null;
  authSession: Session | null;
  sessionToken: string | null;
};

export function createAuthPlugin(
  authService: AuthService,
  cookieName = DEFAULT_SESSION_COOKIE_NAME,
) {
  return new Elysia({ name: "baseraa.auth" })
    .macro("requireAuth", {
      async resolve({ request, cookie }): Promise<AuthContextValues> {
        const token = extractSessionToken(request, cookie, cookieName);
        if (!token) {
          throw Errors.unauthorized("Authentication required");
        }
        const ctx = await authService.authenticateSession(token);
        return {
          actor: ctx.actor,
          authUser: ctx.user,
          authSession: ctx.session,
          sessionToken: token,
        };
      },
    })
    .macro("optionalAuth", {
      async resolve({ request, cookie }): Promise<OptionalAuthContextValues> {
        const token = extractSessionToken(request, cookie, cookieName);
        if (!token) {
          return {
            actor: null,
            authUser: null,
            authSession: null,
            sessionToken: null,
          };
        }
        try {
          const ctx = await authService.authenticateSession(token);
          return {
            actor: ctx.actor,
            authUser: ctx.user,
            authSession: ctx.session,
            sessionToken: token,
          };
        } catch (err) {
          if (err instanceof ServiceError && err.code === "UNAUTHORIZED") {
            return {
              actor: null,
              authUser: null,
              authSession: null,
              sessionToken: null,
            };
          }
          throw err;
        }
      },
    })
    .macro("requireAdmin", {
      async resolve({ request, cookie }): Promise<AuthContextValues> {
        const token = extractSessionToken(request, cookie, cookieName);
        if (!token) {
          throw Errors.unauthorized("Authentication required");
        }
        const ctx = await authService.authenticateSession(token);
        if (ctx.actor.role !== "admin") {
          throw Errors.forbidden("Admin privileges are required");
        }
        return {
          actor: ctx.actor,
          authUser: ctx.user,
          authSession: ctx.session,
          sessionToken: token,
        };
      },
    });
}

export type AuthPlugin = ReturnType<typeof createAuthPlugin>;

export interface HttpDependencies {
  services: BaseraaServices;
  storage: StorageAdapter;
  clock: () => Date;
  authPlugin: AuthPlugin;
  sessionCookieName: string;
  isProduction: boolean;
}
