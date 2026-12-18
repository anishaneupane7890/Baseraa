import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { createHttpTestContext, type HttpTestContext } from "./test-app";

describe("HTTP Wishlists, Appointments, Mortgage & Escrow routes", () => {
  let ctx: HttpTestContext;

  beforeEach(async () => {
    ctx = await createHttpTestContext();
  });

  afterEach(async () => {
    await ctx.close();
  });

  async function seedPropertyAndActors() {
    await ctx.request("POST", "/api/v1/auth/admin/bootstrap", {
      body: {
        fullName: "Escrow Admin",
        email: "admin@baseraa.test",
        password: "AdminPassword123!",
      },
    });
    const adminToken = (
      await ctx.request<{ sessionToken: string }>("POST", "/api/v1/auth/login", {
        body: { email: "admin@baseraa.test", password: "AdminPassword123!" },
      })
    ).body.sessionToken;

    const sellerToken = (
      await ctx.request<{ sessionToken: string }>(
        "POST",
        "/api/v1/auth/register",
        {
          body: {
            fullName: "Sita Seller",
            email: "sita@baseraa.test",
            password: "Password123!",
            whatsappNumber: "+9779800003333",
          },
        },
      )
    ).body.sessionToken;

    const buyer1Token = (
      await ctx.request<{ sessionToken: string }>(
        "POST",
        "/api/v1/auth/register",
        {
          body: {
            fullName: "Buyer One",
            email: "buyer1@baseraa.test",
            password: "Password123!",
          },
        },
      )
    ).body.sessionToken;

    const buyer2Token = (
      await ctx.request<{ sessionToken: string }>(
        "POST",
        "/api/v1/auth/register",
        {
          body: {
            fullName: "Buyer Two",
            email: "buyer2@baseraa.test",
            password: "Password123!",
          },
        },
      )
    ).body.sessionToken;

    const listing = await ctx.request<{ property: { id: string } }>(
      "POST",
      "/api/v1/properties",
      {
        token: sellerToken,
        body: {
          title: "Chakupat Heritage Residence",
          description: "Escrow test residence",
          category: "home",
          listingType: "sale",
          price: "10000000.00",
          bookingFeeAmount: "500000.00",
          bedrooms: 3,
          bathrooms: 3,
          builtAreaSqft: "2200.00",
          addressLine: "Chakupat Road",
          locality: "Chakupat",
          city: "Lalitpur",
          latitude: "27.681000",
          longitude: "85.321000",
          media: [
            {
              mediaType: "photo",
              url: "https://cdn.baseraa.test/chakupat.jpg",
              fileSizeBytes: 150000,
            },
          ],
        },
      },
    );
    const propertyId = listing.body.property.id;

    await ctx.request(
      "PATCH",
      `/api/v1/admin/properties/${propertyId}/moderation`,
      { token: adminToken, body: { status: "approved" } },
    );

    return { propertyId, adminToken, sellerToken, buyer1Token, buyer2Token };
  }

  it("handles wishlists, appointments (with overlap conflict), and mortgage quotes & saved analyses", async () => {
    const { propertyId, sellerToken, buyer1Token, buyer2Token } =
      await seedPropertyAndActors();

    // Wishlists
    const addW = await ctx.request<{ saved: boolean }>(
      "PUT",
      `/api/v1/wishlists/${propertyId}`,
      { token: buyer1Token },
    );
    expect(addW.status).toBe(200);
    expect(addW.body.saved).toBe(true);

    const statusW = await ctx.request<{ saved: boolean }>(
      "GET",
      `/api/v1/wishlists/${propertyId}/status`,
      { token: buyer1Token },
    );
    expect(statusW.status).toBe(200);
    expect(statusW.body.saved).toBe(true);

    const listW = await ctx.request<{ total: number }>(
      "GET",
      "/api/v1/wishlists",
      { token: buyer1Token },
    );
    expect(listW.status).toBe(200);
    expect(listW.body.total).toBe(1);

    const toggleW = await ctx.request<{ saved: boolean }>(
      "POST",
      `/api/v1/wishlists/${propertyId}/toggle`,
      { token: buyer1Token },
    );
    expect(toggleW.status).toBe(200);
    expect(toggleW.body.saved).toBe(false);

    // Appointments before paying any booking fee
    const appt1 = await ctx.request<{ id: string; status: string }>(
      "POST",
      "/api/v1/appointments",
      {
        token: buyer1Token,
        body: {
          propertyId,
          requesterName: "Buyer One",
          requesterContact: "+9779800001111",
          preferredDate: "2026-12-25",
          slotStart: "10:00",
          slotEnd: "11:00",
        },
      },
    );
    expect(appt1.status).toBe(201);
    expect(appt1.body.status).toBe("pending");

    const approve1 = await ctx.request<{ status: string }>(
      "PATCH",
      `/api/v1/appointments/${appt1.body.id}/decision`,
      { token: sellerToken, body: { status: "approved" } },
    );
    expect(approve1.status).toBe(200);
    expect(approve1.body.status).toBe("approved");

    // Overlapping slot blocked (409)
    const apptOverlap = await ctx.request<{ error: { code: string } }>(
      "POST",
      "/api/v1/appointments",
      {
        token: buyer2Token,
        body: {
          propertyId,
          requesterName: "Buyer Two",
          requesterContact: "+9779800002222",
          preferredDate: "2026-12-25",
          slotStart: "10:30",
          slotEnd: "11:30",
        },
      },
    );
    expect(apptOverlap.status).toBe(409);
    expect(apptOverlap.body.error.code).toBe("CONFLICT");

    const cancel1 = await ctx.request<{ status: string }>(
      "POST",
      `/api/v1/appointments/${appt1.body.id}/cancel`,
      { token: buyer1Token },
    );
    expect(cancel1.status).toBe(200);
    expect(cancel1.body.status).toBe("cancelled");

    // Public mortgage quote & saved analyses CRUD
    const quote = await ctx.request<{
      loanPrincipal: string;
      monthlyEmi: string;
      yearlySchedule?: unknown[];
    }>("POST", "/api/v1/mortgage/quote", {
      body: {
        propertyPrice: "10000000.00",
        downPaymentMode: "percent",
        downPaymentValue: "20.00",
        annualInterestRate: "10.50",
        loanTenureYears: 20,
        includeSchedule: true,
      },
    });
    expect(quote.status).toBe(200);
    expect(quote.body.loanPrincipal).toBe("8000000.00");
    expect(quote.body.yearlySchedule?.length).toBe(20);

    const saved = await ctx.request<{ analysis: { id: string } }>(
      "POST",
      "/api/v1/mortgage/analyses",
      {
        token: buyer1Token,
        body: {
          propertyId,
          label: "Chakupat Plan",
          propertyPrice: "10000000.00",
          downPaymentMode: "percent",
          downPaymentValue: "20.00",
          annualInterestRate: "10.50",
          loanTenureYears: 20,
        },
      },
    );
    expect(saved.status).toBe(201);

    const updatedAnalysis = await ctx.request<{ analysis: { label: string } }>(
      "PATCH",
      `/api/v1/mortgage/analyses/${saved.body.analysis.id}`,
      { token: buyer1Token, body: { label: "Updated Plan" } },
    );
    expect(updatedAnalysis.status).toBe(200);
    expect(updatedAnalysis.body.analysis.label).toBe("Updated Plan");

    const delAnalysis = await ctx.request<{ deleted: boolean }>(
      "DELETE",
      `/api/v1/mortgage/analyses/${saved.body.analysis.id}`,
      { token: buyer1Token },
    );
    expect(delAnalysis.status).toBe(200);
    expect(delAnalysis.body.deleted).toBe(true);
  });

  it("executes the full 7-stage escrow workflow over HTTP and handles expired ultimatums & refunds", async () => {
    const { propertyId, adminToken, sellerToken, buyer1Token, buyer2Token } =
      await seedPropertyAndActors();

    // Stage 1: Buyer 1 books property
    const booking1 = await ctx.request<{
      id: string;
      dealStatus: string;
      transferStatus: string;
      remainingAmount: string;
    }>("POST", "/api/v1/escrow/bookings", {
      token: buyer1Token,
      body: { propertyId },
    });
    expect(booking1.status).toBe(201);
    expect(booking1.body.remainingAmount).toBe("9500000.00");

    // Stage 2: Admin verifies booking fee -> contact unlocked for buyer1
    const verifiedFee = await ctx.request<{ transferStatus: string }>(
      "POST",
      `/api/v1/escrow/bookings/${booking1.body.id}/verify-fee`,
      { token: adminToken, body: { status: "verified" } },
    );
    expect(verifiedFee.status).toBe(200);
    expect(verifiedFee.body.transferStatus).toBe("verified");

    const detailAfterFee = await ctx.request<{
      owner: {
        isContactUnlocked: boolean;
        email: string | null;
        whatsappDirectUrl: string | null;
      };
    }>("GET", `/api/v1/properties/${propertyId}`, { token: buyer1Token });
    expect(detailAfterFee.status).toBe(200);
    expect(detailAfterFee.body.owner.isContactUnlocked).toBe(true);
    expect(detailAfterFee.body.owner.email).toBe("sita@baseraa.test");
    expect(detailAfterFee.body.owner.whatsappDirectUrl).toContain(
      "https://wa.me/9779800003333",
    );

    // Stage 3: Seller approves with future ultimatum deadline -> property reserved
    const deadline1 = new Date(
      ctx.now().getTime() + 48 * 60 * 60 * 1000,
    ).toISOString();
    const sellerApprove = await ctx.request<{ sellerStatus: string }>(
      "POST",
      `/api/v1/escrow/bookings/${booking1.body.id}/seller-decision`,
      {
        token: sellerToken,
        body: { decision: "approved", ultimatumDeadlineAt: deadline1 },
      },
    );
    expect(sellerApprove.status).toBe(200);
    expect(sellerApprove.body.sellerStatus).toBe("approved");

    // Advance past ultimatum deadline -> full-payment returns 410 EXPIRED & releases property
    ctx.advanceMs(49 * 60 * 60 * 1000);
    const expiredPay = await ctx.request<{ error: { code: string } }>(
      "POST",
      `/api/v1/escrow/bookings/${booking1.body.id}/full-payment`,
      { token: buyer1Token, body: { fullPaymentReference: "LATE-TXN-1" } },
    );
    expect(expiredPay.status).toBe(410);
    expect(expiredPay.body.error.code).toBe("EXPIRED");

    // Admin refunds buyer 1's verified booking fee
    const refunded = await ctx.request<{ transferStatus: string }>(
      "POST",
      `/api/v1/escrow/bookings/${booking1.body.id}/refund`,
      { token: adminToken },
    );
    expect(refunded.status).toBe(200);
    expect(refunded.body.transferStatus).toBe("refunded");

    // Buyer 2 now completes all 7 stages on the released property
    const booking2 = await ctx.request<{ id: string }>(
      "POST",
      "/api/v1/escrow/bookings",
      { token: buyer2Token, body: { propertyId } },
    );
    expect(booking2.status).toBe(201);
    const b2Id = booking2.body.id;

    expect(
      (
        await ctx.request(
          "POST",
          `/api/v1/escrow/bookings/${b2Id}/verify-fee`,
          { token: adminToken, body: { status: "verified" } },
        )
      ).status,
    ).toBe(200);

    const deadline2 = new Date(
      ctx.now().getTime() + 72 * 60 * 60 * 1000,
    ).toISOString();
    expect(
      (
        await ctx.request(
          "POST",
          `/api/v1/escrow/bookings/${b2Id}/seller-decision`,
          {
            token: sellerToken,
            body: { decision: "approved", ultimatumDeadlineAt: deadline2 },
          },
        )
      ).status,
    ).toBe(200);

    expect(
      (
        await ctx.request(
          "POST",
          `/api/v1/escrow/bookings/${b2Id}/full-payment`,
          { token: buyer2Token, body: { fullPaymentReference: "FULL-TXN-99" } },
        )
      ).status,
    ).toBe(200);

    expect(
      (
        await ctx.request(
          "POST",
          `/api/v1/escrow/bookings/${b2Id}/verify-full-payment`,
          { token: adminToken, body: { status: "verified" } },
        )
      ).status,
    ).toBe(200);

    expect(
      (
        await ctx.request(
          "POST",
          `/api/v1/escrow/bookings/${b2Id}/confirm-transfer`,
          {
            token: sellerToken,
            body: { transferNote: "Malpot deed registered" },
          },
        )
      ).status,
    ).toBe(200);

    const released = await ctx.request<{ dealStatus: string }>(
      "POST",
      `/api/v1/escrow/bookings/${b2Id}/release-payout`,
      { token: adminToken, body: { payoutReference: "PAYOUT-777" } },
    );
    expect(released.status).toBe(200);
    expect(released.body.dealStatus).toBe("completed");

    const finalProp = await ctx.request<{
      property: { availabilityStatus: string };
    }>("GET", `/api/v1/properties/${propertyId}`, { token: buyer2Token });
    expect(finalProp.status).toBe(200);
    expect(finalProp.body.property.availabilityStatus).toBe("sold");
  });
});
