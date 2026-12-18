import { Elysia } from "elysia";
import { UserPublicSchema } from "../../db/typebox";
import { clearSessionCookie, type HttpDependencies } from "../plugins";
import {
  IdParamSchema,
  RevokeSessionsResponseSchema,
  SoftDeleteResponseSchema,
  StandardErrorResponses,
  UpdateProfileInputSchema,
  UserProfileLookupResponseSchema,
} from "../schemas";

export function createUsersRoutes(deps: HttpDependencies) {
  return new Elysia({ name: "baseraa.routes.users", prefix: "/api/v1/users" })
    .use(deps.authPlugin)
    .get("/me", ({ actor }) => deps.services.users.getMe(actor), {
      requireAuth: true,
      response: {
        200: UserPublicSchema,
        ...StandardErrorResponses,
      },
      detail: { tags: ["Users"], summary: "Get current user profile" },
    })
    .patch(
      "/me",
      ({ actor, body }) =>
        deps.services.users.updateProfile(actor, actor.id, body),
      {
        requireAuth: true,
        body: UpdateProfileInputSchema,
        response: {
          200: UserPublicSchema,
          ...StandardErrorResponses,
        },
        detail: { tags: ["Users"], summary: "Update current user profile" },
      },
    )
    .delete(
      "/me",
      async ({ actor, cookie }) => {
        const result = await deps.services.users.softDeleteAccount(
          actor,
          actor.id,
        );
        clearSessionCookie(cookie, deps.sessionCookieName, deps.isProduction);
        return result;
      },
      {
        requireAuth: true,
        response: {
          200: SoftDeleteResponseSchema,
          ...StandardErrorResponses,
        },
        detail: { tags: ["Users"], summary: "Soft-delete current user account" },
      },
    )
    .get(
      "/:id",
      ({ actor, params }) => deps.services.users.getById(actor, params.id),
      {
        optionalAuth: true,
        params: IdParamSchema,
        response: {
          200: UserProfileLookupResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Users"],
          summary:
            "Get user profile (full for self/admin, redacted owner summary otherwise)",
        },
      },
    )
    .patch(
      "/:id",
      ({ actor, params, body }) =>
        deps.services.users.updateProfile(actor, params.id, body),
      {
        requireAuth: true,
        params: IdParamSchema,
        body: UpdateProfileInputSchema,
        response: {
          200: UserPublicSchema,
          ...StandardErrorResponses,
        },
        detail: { tags: ["Users"], summary: "Update user profile by ID" },
      },
    )
    .delete(
      "/:id",
      async ({ actor, params, cookie }) => {
        const result = await deps.services.users.softDeleteAccount(
          actor,
          params.id,
        );
        if (actor.id === params.id) {
          clearSessionCookie(cookie, deps.sessionCookieName, deps.isProduction);
        }
        return result;
      },
      {
        requireAuth: true,
        params: IdParamSchema,
        response: {
          200: SoftDeleteResponseSchema,
          ...StandardErrorResponses,
        },
        detail: { tags: ["Users"], summary: "Soft-delete user account by ID" },
      },
    )
    .post(
      "/:id/sessions/revoke-all",
      async ({ actor, params, cookie }) => {
        const result = await deps.services.auth.revokeAllUserSessions(
          actor,
          params.id,
        );
        if (actor.id === params.id) {
          clearSessionCookie(cookie, deps.sessionCookieName, deps.isProduction);
        }
        return result;
      },
      {
        requireAuth: true,
        params: IdParamSchema,
        response: {
          200: RevokeSessionsResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Users", "Auth"],
          summary: "Revoke all active sessions for a user",
        },
      },
    );
}
