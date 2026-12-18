import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import {
  createHttpTestContext,
  extractSessionCookiePair,
  type HttpTestContext,
} from "./test-app";

describe("HTTP Health, CORS, Error Envelope, Auth & Users routes", () => {
  let ctx: HttpTestContext;

  beforeEach(async () => {
    ctx = await createHttpTestContext();
  });

  afterEach(async () => {
    await ctx.close();
  });

  it("serves health checks, CORS preflight, and structured 400/404/422 error responses", async () => {
    const h1 = await ctx.request<{ status: string; service: string }>(
      "GET",
      "/health",
    );
    expect(h1.status).toBe(200);
    expect(h1.body.status).toBe("ok");
    expect(h1.body.service).toBe("baseraa-backend");

    const h2 = await ctx.request<{ status: string }>("GET", "/api/v1/health");
    expect(h2.status).toBe(200);
    expect(h2.body.status).toBe("ok");

    const preflight = await ctx.rawRequest("OPTIONS", "/api/v1/properties", {
      headers: { origin: "http://localhost:3000" },
    });
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get("access-control-allow-origin")).toBe(
      "http://localhost:3000",
    );
    expect(preflight.headers.get("access-control-allow-credentials")).toBe(
      "true",
    );

    const notFound = await ctx.request<{ error: { code: string } }>(
      "GET",
      "/api/v1/does-not-exist",
    );
    expect(notFound.status).toBe(404);
    expect(notFound.body.error.code).toBe("NOT_FOUND");

    const badJson = await ctx.request<{ error: { code: string } }>(
      "POST",
      "/api/v1/auth/login",
      { body: "{not-json" },
    );
    expect(badJson.status).toBe(400);
    expect(badJson.body.error.code).toBe("PARSE_ERROR");

    const badValidation = await ctx.request<{
      error: { code: string; details?: { on: string } };
    }>("POST", "/api/v1/auth/register", {
      body: { fullName: "A", email: "not-an-email", password: "short" },
    });
    expect(badValidation.status).toBe(422);
    expect(badValidation.body.error.code).toBe("VALIDATION_ERROR");
    expect(badValidation.body.error.details?.on).toBe("body");
  });

  it("supports registration with HttpOnly cookie + Bearer auth, redacts tokenHash, and handles admin bootstrap", async () => {
    const reg = await ctx.request<{
      user: { id: string; role: string; accountCode: string };
      sessionToken: string | null;
      session: Record<string, unknown> | null;
    }>("POST", "/api/v1/auth/register", {
      body: {
        fullName: "Aarav Sharma",
        email: "Aarav@Baseraa.Test",
        password: "Password123!",
        whatsappNumber: "+9779800001001",
      },
    });
    expect(reg.status).toBe(201);
    expect(reg.body.user.role).toBe("user");
    expect(reg.body.user.accountCode).toMatch(/^BSR-ACC-/);
    expect(reg.body.sessionToken).toBeTruthy();
    expect(reg.body.session).toBeTruthy();
    expect("tokenHash" in reg.body.session!).toBe(false);

    const cookiePair = extractSessionCookiePair(reg.setCookie);
    expect(cookiePair).toBeTruthy();
    expect(reg.setCookie).toContain("HttpOnly");

    // Cookie auth works on /auth/me and /users/me
    const meCookie = await ctx.request<{
      user: { id: string; email: string };
      session: Record<string, unknown>;
    }>("GET", "/api/v1/auth/me", { cookie: cookiePair! });
    expect(meCookie.status).toBe(200);
    expect(meCookie.body.user.email).toBe("aarav@baseraa.test");
    expect("tokenHash" in meCookie.body.session).toBe(false);

    // Bearer auth works on /users/me
    const meBearer = await ctx.request<{ id: string }>(
      "GET",
      "/api/v1/users/me",
      { token: reg.body.sessionToken! },
    );
    expect(meBearer.status).toBe(200);
    expect(meBearer.body.id).toBe(reg.body.user.id);

    // First admin bootstrap succeeds unauthenticated
    const admin1 = await ctx.request<{ id: string; role: string; accountCode: string }>(
      "POST",
      "/api/v1/auth/admin/bootstrap",
      {
        body: {
          fullName: "Root Admin",
          email: "admin@baseraa.test",
          password: "AdminPassword123!",
        },
      },
    );
    expect(admin1.status).toBe(201);
    expect(admin1.body.role).toBe("admin");
    expect(admin1.body.accountCode).toMatch(/^BSR-ADM-/);

    // Second unauthenticated or non-admin bootstrap is forbidden (403)
    const secondAnon = await ctx.request<{ error: { code: string } }>(
      "POST",
      "/api/v1/auth/admin/bootstrap",
      {
        body: {
          fullName: "Rogue Admin",
          email: "rogue@baseraa.test",
          password: "AdminPassword123!",
        },
      },
    );
    expect(secondAnon.status).toBe(403);
    expect(secondAnon.body.error.code).toBe("FORBIDDEN");

    const secondUser = await ctx.request<{ error: { code: string } }>(
      "POST",
      "/api/v1/admin/accounts",
      {
        token: reg.body.sessionToken!,
        body: {
          fullName: "User Attempt",
          email: "userattempt@baseraa.test",
          password: "AdminPassword123!",
        },
      },
    );
    expect(secondUser.status).toBe(403);

    // Admin login + creating second admin succeeds
    const adminLogin = await ctx.request<{ sessionToken: string }>(
      "POST",
      "/api/v1/auth/login",
      {
        body: {
          email: "admin@baseraa.test",
          password: "AdminPassword123!",
        },
      },
    );
    expect(adminLogin.status).toBe(200);

    const admin2 = await ctx.request<{ role: string }>(
      "POST",
      "/api/v1/admin/accounts",
      {
        token: adminLogin.body.sessionToken,
        body: {
          fullName: "Second Admin",
          email: "admin2@baseraa.test",
          password: "AdminPassword123!",
        },
      },
    );
    expect(admin2.status).toBe(201);
    expect(admin2.body.role).toBe("admin");
  });

  it("handles profile redaction, password change & reset expiry, logout, and soft delete", async () => {
    const u1 = await ctx.request<{
      user: { id: string };
      sessionToken: string;
    }>("POST", "/api/v1/auth/register", {
      body: {
        fullName: "Maya Gurung",
        email: "maya@baseraa.test",
        password: "Password123!",
        whatsappNumber: "+9779800001002",
      },
    });
    const u2 = await ctx.request<{
      user: { id: string };
      sessionToken: string;
    }>("POST", "/api/v1/auth/register", {
      body: {
        fullName: "Nabin Rai",
        email: "nabin@baseraa.test",
        password: "Password123!",
      },
    });

    // Stranger (or stale cookie!) gets redacted PublicOwnerSummary
    const strangerLookup = await ctx.request<Record<string, unknown>>(
      "GET",
      `/api/v1/users/${u1.body.user.id}`,
      { cookie: "baseraa_session=stale-invalid-token" },
    );
    expect(strangerLookup.status).toBe(200);
    expect("email" in strangerLookup.body).toBe(false);
    expect("whatsappNumber" in strangerLookup.body).toBe(false);

    // Self gets full UserPublic and can update profile
    const updated = await ctx.request<{ fullName: string; email: string }>(
      "PATCH",
      "/api/v1/users/me",
      {
        token: u1.body.sessionToken,
        body: { fullName: "Maya Thapa Gurung" },
      },
    );
    expect(updated.status).toBe(200);
    expect(updated.body.fullName).toBe("Maya Thapa Gurung");
    expect(updated.body.email).toBe("maya@baseraa.test");

    // Second session for u1
    const secondLogin = await ctx.request<{ sessionToken: string }>(
      "POST",
      "/api/v1/auth/login",
      {
        body: { email: "maya@baseraa.test", password: "Password123!" },
      },
    );
    expect(secondLogin.status).toBe(200);

    // Password change keeps current session (secondLogin) and revokes u1.sessionToken
    const pwdChange = await ctx.request<{ updated: boolean }>(
      "POST",
      "/api/v1/auth/password/change",
      {
        token: secondLogin.body.sessionToken,
        body: {
          currentPassword: "Password123!",
          newPassword: "NewPassword123!",
          keepCurrentSession: true,
        },
      },
    );
    expect(pwdChange.status).toBe(200);
    expect(pwdChange.body.updated).toBe(true);

    const oldSessionCheck = await ctx.request(
      "GET",
      "/api/v1/auth/me",
      { token: u1.body.sessionToken },
    );
    expect(oldSessionCheck.status).toBe(401);

    const keptSessionCheck = await ctx.request(
      "GET",
      "/api/v1/auth/me",
      { token: secondLogin.body.sessionToken },
    );
    expect(keptSessionCheck.status).toBe(200);

    // Password reset expiry (410) & fresh reset (200)
    const forgot1 = await ctx.request<{ accepted: boolean }>(
      "POST",
      "/api/v1/auth/password/forgot",
      { body: { email: "maya@baseraa.test" } },
    );
    expect(forgot1.status).toBe(200);
    expect(ctx.mailer.sentPasswordResets.length).toBe(1);

    ctx.advanceMs(61 * 60 * 1000);
    const expiredReset = await ctx.request<{ error: { code: string } }>(
      "POST",
      "/api/v1/auth/password/reset",
      {
        body: {
          token: ctx.mailer.sentPasswordResets[0]!.resetToken,
          newPassword: "ResetPassword123!",
        },
      },
    );
    expect(expiredReset.status).toBe(410);
    expect(expiredReset.body.error.code).toBe("EXPIRED");

    await ctx.request("POST", "/api/v1/auth/password/forgot", {
      body: { email: "maya@baseraa.test" },
    });
    const okReset = await ctx.request<{ reset: boolean }>(
      "POST",
      "/api/v1/auth/password/reset",
      {
        body: {
          token: ctx.mailer.sentPasswordResets[1]!.resetToken,
          newPassword: "FinalPassword123!",
        },
      },
    );
    expect(okReset.status).toBe(200);
    expect(okReset.body.reset).toBe(true);

    // Logout + soft delete on u2
    const logout = await ctx.request<{ revoked: boolean }>(
      "POST",
      "/api/v1/auth/logout",
      { token: u2.body.sessionToken },
    );
    expect(logout.status).toBe(200);
    expect(logout.body.revoked).toBe(true);

    const reloginU2 = await ctx.request<{ sessionToken: string }>(
      "POST",
      "/api/v1/auth/login",
      { body: { email: "nabin@baseraa.test", password: "Password123!" } },
    );
    const deleted = await ctx.request<{ deleted: boolean }>(
      "DELETE",
      "/api/v1/users/me",
      { token: reloginU2.body.sessionToken },
    );
    expect(deleted.status).toBe(200);
    expect(deleted.body.deleted).toBe(true);

    const afterDelete = await ctx.request("GET", "/api/v1/auth/me", {
      token: reloginU2.body.sessionToken,
    });
    expect(afterDelete.status).toBe(401);
  });
});
