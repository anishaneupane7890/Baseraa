import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { ServiceError } from "../shared";
import { createTestContext, type TestContext } from "./test-db";

describe("AuthService & UsersService", () => {
  let ctx: TestContext;

  beforeEach(async () => {
    ctx = await createTestContext();
  });

  afterEach(async () => {
    await ctx.close();
  });

  it("registers unified 'user' accounts with BSR-ACC-* codes, hashes passwords, and manages sessions", async () => {
    const reg = await ctx.services.auth.register({
      fullName: "Aarav Sharma",
      email: "Aarav.Sharma@Example.com",
      password: "Password123!",
      whatsappNumber: "+9779801112233",
      userAgent: "BunTest/1.0",
      ipAddress: "127.0.0.1",
    });

    expect(reg.user.role).toBe("user");
    expect(reg.user.accountCode).toMatch(/^BSR-ACC-\d{6}$/);
    expect(reg.user.email).toBe("aarav.sharma@example.com");
    expect("passwordHash" in reg.user).toBe(false);
    expect(reg.sessionToken).toBeString();

    const auth = await ctx.services.auth.authenticateSession(reg.sessionToken!);
    expect(auth.actor).toEqual({ id: reg.user.id, role: "user" });
    expect(auth.user.id).toBe(reg.user.id);

    // Duplicate email rejected case-insensitively
    await expect(
      ctx.services.auth.register({
        fullName: "Duplicate User",
        email: "aarav.sharma@example.com",
        password: "Password123!",
      }),
    ).rejects.toMatchObject({ code: "CONFLICT" });

    // Wrong password rejected
    await expect(
      ctx.services.auth.login({
        email: "aarav.sharma@example.com",
        password: "WrongPassword!",
      }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });

    // Logout revokes token
    const logoutRes = await ctx.services.auth.logout(reg.sessionToken!);
    expect(logoutRes.revoked).toBe(true);
    await expect(
      ctx.services.auth.authenticateSession(reg.sessionToken!),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });

    // Login issues new session; expiration invalidates it
    const loggedIn = await ctx.services.auth.login({
      email: "AARAV.SHARMA@example.com",
      password: "Password123!",
    });
    expect(loggedIn.user.id).toBe(reg.user.id);
    ctx.advanceMs(31 * 24 * 60 * 60 * 1000);
    await expect(
      ctx.services.auth.authenticateSession(loggedIn.sessionToken),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("supports admin bootstrap once and enforces admin authorization thereafter", async () => {
    const admin1 = await ctx.services.auth.createAdminAccount(null, {
      fullName: "Root Admin",
      email: "admin@baseraa.test",
      password: "AdminPassword123!",
    });
    expect(admin1.role).toBe("admin");
    expect(admin1.accountCode).toMatch(/^BSR-ADM-\d{6}$/);

    // Second unauthenticated bootstrap attempt must fail
    await expect(
      ctx.services.auth.createAdminAccount(null, {
        fullName: "Rogue Admin",
        email: "rogue@baseraa.test",
        password: "AdminPassword123!",
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    // Non-admin user cannot create admin account
    const user = await ctx.services.auth.register({
      fullName: "Normal User",
      email: "user@baseraa.test",
      password: "Password123!",
    });
    await expect(
      ctx.services.auth.createAdminAccount(
        { id: user.user.id, role: "user" },
        {
          fullName: "Unauthorized Admin",
          email: "unauth@baseraa.test",
          password: "AdminPassword123!",
        },
      ),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    // Existing admin can create another admin
    const admin2 = await ctx.services.auth.createAdminAccount(
      { id: admin1.id, role: "admin" },
      {
        fullName: "Ops Admin",
        email: "ops@baseraa.test",
        password: "AdminPassword123!",
      },
    );
    expect(admin2.role).toBe("admin");
  });

  it("handles password change and single-use expiring password resets", async () => {
    const reg = await ctx.services.auth.register({
      fullName: "Sita Thapa",
      email: "sita@baseraa.test",
      password: "OldPassword123!",
    });
    const session2 = await ctx.services.auth.login({
      email: "sita@baseraa.test",
      password: "OldPassword123!",
    });

    await ctx.services.auth.changePassword(
      { id: reg.user.id, role: "user" },
      {
        currentPassword: "OldPassword123!",
        newPassword: "NewPassword123!",
        keepCurrentSessionToken: reg.sessionToken!,
      },
    );

    // Current session preserved; session2 revoked
    await expect(
      ctx.services.auth.authenticateSession(reg.sessionToken!),
    ).resolves.toMatchObject({ actor: { id: reg.user.id } });
    await expect(
      ctx.services.auth.authenticateSession(session2.sessionToken),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });

    // Request password reset
    await ctx.services.auth.requestPasswordReset({
      email: "sita@baseraa.test",
    });
    expect(ctx.mailer.sentPasswordResets.length).toBe(1);
    const resetToken1 = ctx.mailer.sentPasswordResets[0]!.resetToken;

    // Requesting a second reset invalidates the first token
    await ctx.services.auth.requestPasswordReset({
      email: "sita@baseraa.test",
    });
    const resetToken2 = ctx.mailer.sentPasswordResets[1]!.resetToken;

    await expect(
      ctx.services.auth.resetPassword({
        token: resetToken1,
        newPassword: "ResetPassword123!",
      }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });

    // Expired reset token is rejected
    ctx.advanceMs(61 * 60 * 1000);
    await expect(
      ctx.services.auth.resetPassword({
        token: resetToken2,
        newPassword: "ResetPassword123!",
      }),
    ).rejects.toMatchObject({ code: "EXPIRED" });

    // Fresh reset succeeds, revokes all active sessions, and cannot be reused
    await ctx.services.auth.requestPasswordReset({
      email: "sita@baseraa.test",
    });
    const resetToken3 = ctx.mailer.sentPasswordResets[2]!.resetToken;

    const resetRes = await ctx.services.auth.resetPassword({
      token: resetToken3,
      newPassword: "FinalPassword123!",
    });
    expect(resetRes.reset).toBe(true);

    await expect(
      ctx.services.auth.authenticateSession(reg.sessionToken!),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });

    await expect(
      ctx.services.auth.resetPassword({
        token: resetToken3,
        newPassword: "FinalPassword123!",
      }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });

    const finalLogin = await ctx.services.auth.login({
      email: "sita@baseraa.test",
      password: "FinalPassword123!",
    });
    expect(finalLogin.user.id).toBe(reg.user.id);
  });

  it("redacts profile contact fields for strangers and blocks soft-delete during active escrow", async () => {
    const admin = await ctx.services.auth.createAdminAccount(null, {
      fullName: "Admin",
      email: "admin@baseraa.test",
      password: "AdminPassword123!",
    });
    const seller = await ctx.services.auth.register({
      fullName: "Owner User",
      email: "owner@baseraa.test",
      password: "Password123!",
      whatsappNumber: "+9779800000001",
    });
    const buyer = await ctx.services.auth.register({
      fullName: "Buyer User",
      email: "buyer@baseraa.test",
      password: "Password123!",
    });

    // Stranger gets redacted summary; self & admin get full UserPublic
    const strangerView = await ctx.services.users.getById(
      { id: buyer.user.id, role: "user" },
      seller.user.id,
    );
    expect("email" in strangerView).toBe(false);
    expect("whatsappNumber" in strangerView).toBe(false);

    const selfView = await ctx.services.users.getMe({
      id: seller.user.id,
      role: "user",
    });
    expect(selfView.email).toBe("owner@baseraa.test");
    expect(selfView.whatsappNumber).toBe("+9779800000001");

    const updated = await ctx.services.users.updateProfile(
      { id: seller.user.id, role: "user" },
      seller.user.id,
      { fullName: "Owner Updated" },
    );
    expect(updated.fullName).toBe("Owner Updated");

    // Create approved listing & active booking reservation
    const listing = await ctx.services.properties.createListing(
      { id: seller.user.id, role: "user" },
      {
        title: "Patan Courtyard Villa",
        description: "Heritage home",
        category: "home",
        listingType: "sale",
        price: "25000000.00",
        bookingFeeAmount: "50000.00",
        builtAreaSqft: "2400.00",
        addressLine: "Mangal Bazar 4",
        locality: "Patan",
        city: "Lalitpur",
        latitude: "27.672700",
        longitude: "85.325300",
        media: [
          {
            mediaType: "photo",
            url: "https://cdn.baseraa.test/villa.jpg",
            fileSizeBytes: 120000,
          },
        ],
      },
    );
    await ctx.services.admin.moderateListing(
      { id: admin.id, role: "admin" },
      listing.property.id,
      { status: "approved" },
    );
    const booking = await ctx.services.escrow.createBookingReservation(
      { id: buyer.user.id, role: "user" },
      { propertyId: listing.property.id },
    );

    // Neither buyer nor seller can soft-delete while escrow is active
    try {
      await ctx.services.users.softDeleteAccount(
        { id: buyer.user.id, role: "user" },
        buyer.user.id,
      );
      expect.unreachable();
    } catch (err) {
      expect(err).toBeInstanceOf(ServiceError);
      expect((err as ServiceError).code).toBe("PRECONDITION_FAILED");
    }

    await expect(
      ctx.services.users.softDeleteAccount(
        { id: seller.user.id, role: "user" },
        seller.user.id,
      ),
    ).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });

    // Once cancelled, soft-delete succeeds and invalidates login/sessions
    await ctx.services.escrow.cancelByBuyer(
      { id: buyer.user.id, role: "user" },
      booking.id,
    );
    const delSeller = await ctx.services.users.softDeleteAccount(
      { id: seller.user.id, role: "user" },
      seller.user.id,
    );
    expect(delSeller.deleted).toBe(true);

    await expect(
      ctx.services.auth.authenticateSession(seller.sessionToken!),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(
      ctx.services.auth.login({
        email: "owner@baseraa.test",
        password: "Password123!",
      }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});
