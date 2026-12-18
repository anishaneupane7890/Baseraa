import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { createTestContext, type TestContext } from "./test-db";

describe("WishlistsService, AppointmentsService & MortgageService", () => {
  let ctx: TestContext;

  beforeEach(async () => {
    ctx = await createTestContext();
  });

  afterEach(async () => {
    await ctx.close();
  });

  async function seedApprovedListing() {
    const admin = await ctx.services.auth.createAdminAccount(null, {
      fullName: "Admin",
      email: "admin@baseraa.test",
      password: "AdminPassword123!",
    });
    const seller = await ctx.services.auth.register({
      fullName: "Seller",
      email: "seller@baseraa.test",
      password: "Password123!",
    });
    const buyer = await ctx.services.auth.register({
      fullName: "Buyer",
      email: "buyer@baseraa.test",
      password: "Password123!",
    });
    const buyer2 = await ctx.services.auth.register({
      fullName: "Buyer Two",
      email: "buyer2@baseraa.test",
      password: "Password123!",
    });

    const sellerActor = { id: seller.user.id, role: "user" as const };
    const buyerActor = { id: buyer.user.id, role: "user" as const };
    const buyer2Actor = { id: buyer2.user.id, role: "user" as const };
    const adminActor = { id: admin.id, role: "admin" as const };

    const detail = await ctx.services.properties.createListing(sellerActor, {
      title: "Bhaisepati Garden Home",
      description: "Spacious family home",
      category: "home",
      listingType: "sale",
      price: "35000000.00",
      bookingFeeAmount: "100000.00",
      bedrooms: 4,
      bathrooms: 3,
      builtAreaSqft: "2600.00",
      addressLine: "Bhaisepati Height",
      locality: "Bhaisepati",
      city: "Lalitpur",
      latitude: "27.648000",
      longitude: "85.302000",
      media: [
        {
          mediaType: "photo",
          url: "https://cdn.baseraa.test/garden.jpg",
          fileSizeBytes: 180000,
        },
      ],
    });
    await ctx.services.admin.moderateListing(adminActor, detail.property.id, {
      status: "approved",
    });

    return {
      propertyId: detail.property.id,
      sellerActor,
      buyerActor,
      buyer2Actor,
      adminActor,
    };
  }

  it("supports wishlist add, toggle, idempotency, and listing", async () => {
    const { propertyId, buyerActor } = await seedApprovedListing();

    await ctx.services.wishlists.add(buyerActor, propertyId);
    await ctx.services.wishlists.add(buyerActor, propertyId); // idempotent
    expect(await ctx.services.wishlists.isSaved(buyerActor, propertyId)).toBe(
      true,
    );

    const list = await ctx.services.wishlists.listMine(buyerActor);
    expect(list.total).toBe(1);
    expect(list.items[0]!.property.id).toBe(propertyId);

    const toggledOff = await ctx.services.wishlists.toggle(
      buyerActor,
      propertyId,
    );
    expect(toggledOff.saved).toBe(false);
    expect((await ctx.services.wishlists.listMine(buyerActor)).total).toBe(0);
  });

  it("allows appointment booking before paying booking fee and prevents overlapping approved slots", async () => {
    const { propertyId, sellerActor, buyerActor, buyer2Actor } =
      await seedApprovedListing();

    // Owner cannot schedule appointment on their own property
    await expect(
      ctx.services.appointments.schedule(sellerActor, {
        propertyId,
        requesterName: "Seller Self",
        requesterContact: "+9779800000000",
        preferredDate: "2026-12-20",
        slotStart: "10:00",
        slotEnd: "11:00",
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    // Buyer schedules without any booking reservation
    const appt1 = await ctx.services.appointments.schedule(buyerActor, {
      propertyId,
      requesterName: "Buyer One",
      requesterContact: "+9779811111111",
      preferredDate: "2026-12-20",
      slotStart: "10:00",
      slotEnd: "11:00",
      note: "Morning visit",
    });
    expect(appt1.status).toBe("pending");

    // Second buyer requests an overlapping pending slot
    const appt2 = await ctx.services.appointments.schedule(buyer2Actor, {
      propertyId,
      requesterName: "Buyer Two",
      requesterContact: "+9779822222222",
      preferredDate: "2026-12-20",
      slotStart: "10:30",
      slotEnd: "11:30",
    });

    // Seller approves appt1; approving overlapping appt2 must conflict
    const approved1 = await ctx.services.appointments.decide(
      sellerActor,
      appt1.id,
      { status: "approved" },
    );
    expect(approved1.status).toBe("approved");

    await expect(
      ctx.services.appointments.decide(sellerActor, appt2.id, {
        status: "approved",
      }),
    ).rejects.toMatchObject({ code: "CONFLICT" });

    // Seller rejects appt2; buyer1 cancels appt1
    const rejected2 = await ctx.services.appointments.decide(
      sellerActor,
      appt2.id,
      { status: "rejected" },
    );
    expect(rejected2.status).toBe("rejected");

    const cancelled1 = await ctx.services.appointments.cancel(
      buyerActor,
      appt1.id,
    );
    expect(cancelled1.status).toBe("cancelled");
  });

  it("calculates mortgage quotes (including 0% interest & amount mode) and manages saved analyses", async () => {
    const { propertyId, buyerActor, buyer2Actor } = await seedApprovedListing();

    const quote = ctx.services.mortgage.calculateQuote({
      propertyPrice: "10000000.00",
      downPaymentMode: "percent",
      downPaymentValue: "20.00",
      annualInterestRate: "12.00",
      loanTenureYears: 20,
      includeSchedule: true,
    });
    expect(quote.downPaymentAmount).toBe("2000000.00");
    expect(quote.loanPrincipal).toBe("8000000.00");
    expect(quote.monthlyEmi).toBe("88086.89");
    expect(quote.yearlySchedule?.length).toBe(20);
    expect(quote.yearlySchedule?.[19]?.endingBalance).toBe("0.00");

    // 0% interest rate edge case
    const zeroRate = ctx.services.mortgage.calculateQuote({
      propertyPrice: "1200000.00",
      downPaymentMode: "amount",
      downPaymentValue: "0.00",
      annualInterestRate: "0.00",
      loanTenureYears: 10,
    });
    expect(zeroRate.monthlyEmi).toBe("10000.00");
    expect(zeroRate.totalInterest).toBe("0.00");

    const saved = await ctx.services.mortgage.saveAnalysis(buyerActor, {
      propertyId,
      label: "Bhaisepati 20yr plan",
      propertyPrice: "35000000.00",
      downPaymentMode: "percent",
      downPaymentValue: "25.00",
      annualInterestRate: "10.50",
      loanTenureYears: 20,
    });
    expect(saved.quote.loanPrincipal).toBe("26250000.00");

    // Buyer2 cannot read or delete Buyer1's saved analysis
    await expect(
      ctx.services.mortgage.getById(buyer2Actor, saved.analysis.id),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    const updated = await ctx.services.mortgage.update(
      buyerActor,
      saved.analysis.id,
      { loanTenureYears: 15, label: "Bhaisepati 15yr plan" },
    );
    expect(updated.analysis.loanTenureYears).toBe(15);
    expect(updated.analysis.label).toBe("Bhaisepati 15yr plan");

    await ctx.services.mortgage.remove(buyerActor, saved.analysis.id);
    expect((await ctx.services.mortgage.listMine(buyerActor)).total).toBe(0);
  });
});
