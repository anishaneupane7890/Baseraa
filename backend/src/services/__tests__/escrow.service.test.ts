import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { createTestContext, type TestContext } from "./test-db";

describe("EscrowService (Booking Fee, Ultimatum Deadline, Full Settlement & Transfer Confirmation)", () => {
  let ctx: TestContext;

  beforeEach(async () => {
    ctx = await createTestContext();
  });

  afterEach(async () => {
    await ctx.close();
  });

  async function setupActorsAndListing(overrides?: {
    listingType?: "sale" | "rent";
    price?: string;
    bookingFeeAmount?: string;
  }) {
    const admin = await ctx.services.auth.createAdminAccount(null, {
      fullName: "Baseraa Admin",
      email: "admin@baseraa.test",
      password: "AdminPassword123!",
    });
    const seller = await ctx.services.auth.register({
      fullName: "Sita Seller",
      email: "seller@baseraa.test",
      password: "Password123!",
      whatsappNumber: "+9779800001111",
    });
    const buyer1 = await ctx.services.auth.register({
      fullName: "Bikash Buyer",
      email: "buyer1@baseraa.test",
      password: "Password123!",
    });
    const buyer2 = await ctx.services.auth.register({
      fullName: "Ramesh Buyer",
      email: "buyer2@baseraa.test",
      password: "Password123!",
    });

    const adminActor = { id: admin.id, role: "admin" as const };
    const sellerActor = { id: seller.user.id, role: "user" as const };
    const buyer1Actor = { id: buyer1.user.id, role: "user" as const };
    const buyer2Actor = { id: buyer2.user.id, role: "user" as const };

    const listingType = overrides?.listingType ?? "sale";
    const listing = await ctx.services.properties.createListing(sellerActor, {
      title: "Chakupat Heritage Residence",
      description: "Full escrow test property",
      category: "home",
      listingType,
      ...(listingType === "rent" ? { rentInterval: "yearly" as const } : {}),
      price: overrides?.price ?? "10000000.00",
      bookingFeeAmount: overrides?.bookingFeeAmount ?? "500000.00",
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
          fileSizeBytes: 220000,
        },
      ],
    });

    await ctx.services.admin.moderateListing(adminActor, listing.property.id, {
      status: "approved",
    });

    return {
      propertyId: listing.property.id,
      adminActor,
      sellerActor,
      buyer1Actor,
      buyer2Actor,
    };
  }

  it("executes the complete 7-stage escrow lifecycle from booking fee through seller transfer confirmation and payout", async () => {
    const { propertyId, adminActor, sellerActor, buyer1Actor, buyer2Actor } =
      await setupActorsAndListing();

    // Pending appointment that should get cancelled once property is sold
    const pendingAppt = await ctx.services.appointments.schedule(buyer2Actor, {
      propertyId,
      requesterName: "Ramesh",
      requesterContact: "+9779800002222",
      preferredDate: "2026-12-25",
      slotStart: "14:00",
      slotEnd: "15:00",
    });

    // 1. Buyer submits booking reservation
    const booking = await ctx.services.escrow.createBookingReservation(
      buyer1Actor,
      { propertyId },
    );
    expect(booking.totalPriceAmount).toBe("10000000.00");
    expect(booking.feeAmount).toBe("500000.00");
    expect(booking.remainingAmount).toBe("9500000.00");
    expect(booking.dealStatus).toBe("active");
    expect(booking.transferStatus).toBe("pending");

    // Cannot approve seller decision before admin verifies booking fee
    const deadline = new Date(ctx.now().getTime() + 7 * 24 * 60 * 60 * 1000);
    await expect(
      ctx.services.escrow.sellerDecideReservation(sellerActor, booking.id, {
        decision: "approved",
        ultimatumDeadlineAt: deadline,
      }),
    ).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });

    // 2. Admin verifies booking fee in Baseraa
    const verifiedFee = await ctx.services.escrow.verifyBookingFee(
      adminActor,
      booking.id,
      { status: "verified" },
    );
    expect(verifiedFee.transferStatus).toBe("verified");

    // Second buyer cannot hold the same property while verified hold is active
    const buyer2Attempt = await ctx.services.escrow.createBookingReservation(
      buyer2Actor,
      { propertyId },
    );
    await expect(
      ctx.services.escrow.verifyBookingFee(adminActor, buyer2Attempt.id, {
        status: "verified",
      }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    await ctx.services.escrow.cancelByBuyer(buyer2Actor, buyer2Attempt.id);

    // 3. Seller approves reservation with ultimatum deadline -> property becomes 'reserved'
    const sellerApproved = await ctx.services.escrow.sellerDecideReservation(
      sellerActor,
      booking.id,
      { decision: "approved", ultimatumDeadlineAt: deadline },
    );
    expect(sellerApproved.sellerStatus).toBe("approved");
    expect(sellerApproved.ultimatumDeadlineAt?.toISOString()).toBe(
      deadline.toISOString(),
    );
    const reservedDetail = await ctx.services.properties.getListingDetail(
      propertyId,
      buyer1Actor,
    );
    expect(reservedDetail.property.availabilityStatus).toBe("reserved");

    // 4. Buyer submits remaining balance before ultimatum deadline
    const submittedFull = await ctx.services.escrow.submitFullPayment(
      buyer1Actor,
      booking.id,
      { fullPaymentReference: "NIBL-WIRE-889900" },
    );
    expect(submittedFull.fullPaymentStatus).toBe("pending");
    expect(submittedFull.fullPaymentReference).toBe("NIBL-WIRE-889900");

    // Seller cannot confirm transfer before Admin verifies full funds
    await expect(
      ctx.services.escrow.confirmPropertyTransfer(sellerActor, booking.id),
    ).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });

    // 5. Admin verifies full funds arrived in Baseraa
    const verifiedFull = await ctx.services.escrow.verifyFullPayment(
      adminActor,
      booking.id,
      { status: "verified" },
    );
    expect(verifiedFull.fullPaymentStatus).toBe("verified");

    // Admin cannot release payout before seller confirms property transfer
    await expect(
      ctx.services.escrow.releaseSellerPayout(adminActor, booking.id, {
        payoutReference: "PAYOUT-1",
      }),
    ).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });

    // 6. Seller confirms property transfer to buyer
    const transferConfirmed =
      await ctx.services.escrow.confirmPropertyTransfer(
        sellerActor,
        booking.id,
        { transferNote: "Deed registered at Lalitpur Land Revenue Office" },
      );
    expect(transferConfirmed.sellerTransferConfirmedAt).toBeInstanceOf(Date);

    // 7. Admin releases payout -> deal completed, property sold, pending appointments cancelled
    const completed = await ctx.services.escrow.releaseSellerPayout(
      adminActor,
      booking.id,
      { payoutReference: "BSR-PAYOUT-7788" },
    );
    expect(completed.dealStatus).toBe("completed");
    expect(completed.payoutReference).toBe("BSR-PAYOUT-7788");

    const finalProp = await ctx.services.properties.getListingDetail(
      propertyId,
      adminActor,
    );
    expect(finalProp.property.availabilityStatus).toBe("sold");

    const buyer2Appts = await ctx.services.appointments.listForBuyer(buyer2Actor);
    const cancelledAppt = buyer2Appts.items.find(
      (a) => a.appointment.id === pendingAppt.id,
    );
    expect(cancelledAppt?.appointment.status).toBe("cancelled");
  });

  it("handles rental full-fee settlement (remainingAmount = 0.00) transitioning property to 'rented'", async () => {
    const { propertyId, adminActor, sellerActor, buyer1Actor } =
      await setupActorsAndListing({
        listingType: "rent",
        price: "100000.00",
        bookingFeeAmount: "100000.00",
      });

    const booking = await ctx.services.escrow.createBookingReservation(
      buyer1Actor,
      { propertyId },
    );
    expect(booking.remainingAmount).toBe("0.00");

    await ctx.services.escrow.verifyBookingFee(adminActor, booking.id, {
      status: "verified",
    });

    const deadline = new Date(ctx.now().getTime() + 48 * 60 * 60 * 1000);
    const approved = await ctx.services.escrow.sellerDecideReservation(
      sellerActor,
      booking.id,
      { decision: "approved", ultimatumDeadlineAt: deadline },
    );
    expect(approved.fullPaymentStatus).toBe("verified");
    expect(approved.fullPaymentReference).toBe("COVERED_BY_BOOKING_FEE");

    await ctx.services.escrow.confirmPropertyTransfer(sellerActor, booking.id, {
      transferNote: "Keys and lease signed",
    });
    const completed = await ctx.services.escrow.releaseSellerPayout(
      adminActor,
      booking.id,
      { payoutReference: "BSR-RENT-PAY-1" },
    );
    expect(completed.dealStatus).toBe("completed");

    const detail = await ctx.services.properties.getListingDetail(
      propertyId,
      adminActor,
    );
    expect(detail.property.availabilityStatus).toBe("rented");
  });

  it("expires missed ultimatum deadlines, releases property back to available for next buyer, and refunds original booking fee", async () => {
    const { propertyId, adminActor, sellerActor, buyer1Actor, buyer2Actor } =
      await setupActorsAndListing();

    const booking1 = await ctx.services.escrow.createBookingReservation(
      buyer1Actor,
      { propertyId },
    );
    await ctx.services.escrow.verifyBookingFee(adminActor, booking1.id, {
      status: "verified",
    });

    const deadline = new Date(ctx.now().getTime() + 24 * 60 * 60 * 1000);
    await ctx.services.escrow.sellerDecideReservation(sellerActor, booking1.id, {
      decision: "approved",
      ultimatumDeadlineAt: deadline,
    });

    // Advance clock past the ultimatum deadline
    ctx.advanceMs(25 * 60 * 60 * 1000);

    // Late full payment submission commits expiration and throws EXPIRED
    await expect(
      ctx.services.escrow.submitFullPayment(buyer1Actor, booking1.id, {
        fullPaymentReference: "LATE-WIRE-1",
      }),
    ).rejects.toMatchObject({ code: "EXPIRED" });

    const expiredSummary = await ctx.services.escrow.getById(
      buyer1Actor,
      booking1.id,
    );
    expect(expiredSummary.reservation.dealStatus).toBe("expired");
    expect(expiredSummary.property.availabilityStatus).toBe("available");

    // Admin refunds buyer1's verified booking fee
    const refunded = await ctx.services.escrow.refundReservation(
      adminActor,
      booking1.id,
    );
    expect(refunded.transferStatus).toBe("refunded");

    // Second buyer can immediately book the released property
    const booking2 = await ctx.services.escrow.createBookingReservation(
      buyer2Actor,
      { propertyId },
    );
    const verified2 = await ctx.services.escrow.verifyBookingFee(
      adminActor,
      booking2.id,
      { status: "verified" },
    );
    expect(verified2.transferStatus).toBe("verified");
  });

  it("supports batch sweepExpiredUltimatums and seller rejection with refund", async () => {
    const { propertyId, adminActor, sellerActor, buyer1Actor, buyer2Actor } =
      await setupActorsAndListing();

    const booking1 = await ctx.services.escrow.createBookingReservation(
      buyer1Actor,
      { propertyId },
    );
    await ctx.services.escrow.verifyBookingFee(adminActor, booking1.id, {
      status: "verified",
    });

    // Seller rejects booking1 -> buyer1 gets refunded -> buyer2 books & gets approved -> batch sweep expires buyer2
    const rejected1 = await ctx.services.escrow.sellerDecideReservation(
      sellerActor,
      booking1.id,
      { decision: "rejected" },
    );
    expect(rejected1.dealStatus).toBe("rejected");
    await ctx.services.escrow.refundReservation(adminActor, booking1.id);

    const booking2 = await ctx.services.escrow.createBookingReservation(
      buyer2Actor,
      { propertyId },
    );
    await ctx.services.escrow.verifyBookingFee(adminActor, booking2.id, {
      status: "verified",
    });
    const deadline = new Date(ctx.now().getTime() + 12 * 60 * 60 * 1000);
    await ctx.services.escrow.sellerDecideReservation(sellerActor, booking2.id, {
      decision: "approved",
      ultimatumDeadlineAt: deadline,
    });

    ctx.advanceMs(13 * 60 * 60 * 1000);
    const sweep = await ctx.services.escrow.sweepExpiredUltimatums();
    expect(sweep.expiredCount).toBe(1);
    expect(sweep.expiredIds).toEqual([booking2.id]);

    const detail = await ctx.services.properties.getListingDetail(
      propertyId,
      sellerActor,
    );
    expect(detail.property.availabilityStatus).toBe("available");
  });
});
