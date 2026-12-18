import { Elysia } from "elysia";
import { UserPublicSchema } from "../../db/typebox";
import {
  clearSessionCookie,
  extractClientMeta,
  extractSessionToken,
  setSessionCookie,
  type HttpDependencies,
} from "../plugins";
import {
  AuthSessionResponseSchema,
  ChangePasswordBodySchema,
  CreateAdminInputSchema,
  CurrentAuthResponseSchema,
  LoginBodySchema,
  LogoutResponseSchema,
  PasswordChangedResponseSchema,
  PasswordResetCompletedResponseSchema,
  PasswordResetRequestedResponseSchema,
  RegisterBodySchema,
  RegisterResponseSchema,
  RequestPasswordResetInputSchema,
  ResetPasswordInputSchema,
  RevokeSessionsResponseSchema,
  StandardErrorResponses,
  toPublicSession,
} from "../schemas";

export function createAuthRoutes(deps: HttpDependencies) {
  return new Elysia({ name: "baseraa.routes.auth", prefix: "/api/v1/auth" })
    .use(deps.authPlugin)
    .post(
      "/register",
      async ({ body, request, server, cookie, set }) => {
        const meta = extractClientMeta(request, server);
        const result = await deps.services.auth.register({
          ...body,
          ...meta,
        });

        if (result.sessionToken && result.session) {
          setSessionCookie(
            cookie,
            deps.sessionCookieName,
            result.sessionToken,
            result.session.expiresAt,
            deps.isProduction,
          );
        }

        set.status = 201;
        return {
          user: result.user,
          sessionToken: result.sessionToken,
          session: result.session ? toPublicSession(result.session) : null,
        };
      },
      {
        body: RegisterBodySchema,
        response: {
          201: RegisterResponseSchema,
          ...StandardErrorResponses,
        },
        detail: { tags: ["Auth"], summary: "Register a unified Baseraa user" },
      },
    )
    .post(
      "/login",
      async ({ body, request, server, cookie }) => {
        const meta = extractClientMeta(request, server);
        const result = await deps.services.auth.login({
          ...body,
          ...meta,
        });

        setSessionCookie(
          cookie,
          deps.sessionCookieName,
          result.sessionToken,
          result.session.expiresAt,
          deps.isProduction,
        );

        return {
          user: result.user,
          sessionToken: result.sessionToken,
          session: toPublicSession(result.session),
        };
      },
      {
        body: LoginBodySchema,
        response: {
          200: AuthSessionResponseSchema,
          ...StandardErrorResponses,
        },
        detail: { tags: ["Auth"], summary: "Login with email and password" },
      },
    )
    .post(
      "/logout",
      async ({ request, cookie }) => {
        const token = extractSessionToken(
          request,
          cookie,
          deps.sessionCookieName,
        );
        const result = await deps.services.auth.logout(token ?? "");
        clearSessionCookie(cookie, deps.sessionCookieName, deps.isProduction);
        return result;
      },
      {
        response: {
          200: LogoutResponseSchema,
          ...StandardErrorResponses,
        },
        detail: { tags: ["Auth"], summary: "Revoke the active session" },
      },
    )
    .get(
      "/me",
      ({ authUser, authSession }) => ({
        user: authUser,
        session: toPublicSession(authSession),
      }),
      {
        requireAuth: true,
        response: {
          200: CurrentAuthResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Auth"],
          summary: "Get the currently authenticated user and session",
        },
      },
    )
    .post(
      "/sessions/revoke-all",
      async ({ actor, cookie }) => {
        const result = await deps.services.auth.revokeAllUserSessions(
          actor,
          actor.id,
        );
        clearSessionCookie(cookie, deps.sessionCookieName, deps.isProduction);
        return result;
      },
      {
        requireAuth: true,
        response: {
          200: RevokeSessionsResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Auth"],
          summary: "Revoke all active sessions for the current user",
        },
      },
    )
    .post(
      "/password/change",
      async ({ actor, sessionToken, body, cookie }) => {
        const keepCurrent = body.keepCurrentSession !== false;
        const result = await deps.services.auth.changePassword(actor, {
          currentPassword: body.currentPassword,
          newPassword: body.newPassword,
          ...(keepCurrent ? { keepCurrentSessionToken: sessionToken } : {}),
        });

        if (!keepCurrent) {
          clearSessionCookie(cookie, deps.sessionCookieName, deps.isProduction);
        }

        return result;
      },
      {
        requireAuth: true,
        body: ChangePasswordBodySchema,
        response: {
          200: PasswordChangedResponseSchema,
          ...StandardErrorResponses,
        },
        detail: { tags: ["Auth"], summary: "Change password for current user" },
      },
    )
    .post(
      "/password/forgot",
      ({ body }) => deps.services.auth.requestPasswordReset(body),
      {
        body: RequestPasswordResetInputSchema,
        response: {
          200: PasswordResetRequestedResponseSchema,
          ...StandardErrorResponses,
        },
        detail: { tags: ["Auth"], summary: "Request a password reset email" },
      },
    )
    .post(
      "/password/reset",
      ({ body }) => deps.services.auth.resetPassword(body),
      {
        body: ResetPasswordInputSchema,
        response: {
          200: PasswordResetCompletedResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Auth"],
          summary: "Complete a password reset using a reset token",
        },
      },
    )
    .post(
      "/admin/bootstrap",
      async ({ actor, body, set }) => {
        const admin = await deps.services.auth.createAdminAccount(actor, body);
        set.status = 201;
        return admin;
      },
      {
        optionalAuth: true,
        body: CreateAdminInputSchema,
        response: {
          201: UserPublicSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Auth", "Admin"],
          summary:
            "Bootstrap the initial admin account (or create another admin when authenticated as admin)",
        },
      },
    );
}
