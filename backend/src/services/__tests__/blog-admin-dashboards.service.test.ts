import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { createTestContext, type TestContext } from "./test-db";

describe("BlogService, AdminService & DashboardsService", () => {
  let ctx: TestContext;

  beforeEach(async () => {
    ctx = await createTestContext();
  });

  afterEach(async () => {
    await ctx.close();
  });

  it("manages blog drafts, publishing, single-featured swap, and admin-only mutations", async () => {
    const admin = await ctx.services.auth.createAdminAccount(null, {
      fullName: "Editor Admin",
      email: "editor@baseraa.test",
      password: "AdminPassword123!",
    });
    const user = await ctx.services.auth.register({
      fullName: "Reader User",
      email: "reader@baseraa.test",
      password: "Password123!",
    });

    const adminActor = { id: admin.id, role: "admin" as const };
    const userActor = { id: user.user.id, role: "user" as const };

    await expect(
      ctx.services.blog.createPost(userActor, {
        title: "Unauthorized Post",
        excerpt: "Excerpt",
        content: "Body",
        category: "market_trends",
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    const draft = await ctx.services.blog.createPost(adminActor, {
      title: "Kathmandu Housing Outlook 2027",
      excerpt: "Key price and financing shifts across the Valley.",
      content: "word ".repeat(450),
      category: "market_trends",
      isFeatured: true,
      status: "draft",
    });
    expect(draft.status).toBe("draft");
    expect(draft.publishedAt).toBeNull();
    expect(draft.readTimeMinutes).toBe(3);

    // Draft is invisible to public
    await expect(
      ctx.services.blog.getBySlug(draft.slug, userActor),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    const published1 = await ctx.services.blog.publishPost(adminActor, draft.id);
    expect(published1.status).toBe("published");
    expect(published1.publishedAt).toBeInstanceOf(Date);
    expect((await ctx.services.blog.getFeatured())?.post.id).toBe(published1.id);

    // Creating a second featured published post atomically unfeatures the first
    const published2 = await ctx.services.blog.createPost(adminActor, {
      title: "Understanding Ropani and Aana Measurements",
      excerpt: "Land unit conversion guide for buyers.",
      content: "Ropani equals 5476 square feet.",
      category: "buyer_guides",
      isFeatured: true,
      status: "published",
    });
    expect((await ctx.services.blog.getFeatured())?.post.id).toBe(published2.id);

    const list = await ctx.services.blog.listPublished({
      category: "buyer_guides",
    });
    expect(list.total).toBe(1);
    expect(list.items[0]!.post.id).toBe(published2.id);

    // Unpublish clears featured & publishedAt
    const unpublished = await ctx.services.blog.unpublishPost(
      adminActor,
      published2.id,
    );
    expect(unpublished.status).toBe("draft");
    expect(unpublished.publishedAt).toBeNull();
    expect(unpublished.isFeatured).toBe(false);
  });

  it("provides unified user dashboard (buyer + seller facets) and platform-wide admin dashboard", async () => {
    const admin = await ctx.services.auth.createAdminAccount(null, {
      fullName: "Platform Admin",
      email: "admin@baseraa.test",
      password: "AdminPassword123!",
    });
    const dualUser = await ctx.services.auth.register({
      fullName: "Dual User",
      email: "dual@baseraa.test",
      password: "Password123!",
      whatsappNumber: "+9779801234567",
    });
    const otherUser = await ctx.services.auth.register({
      fullName: "Other User",
      email: "other@baseraa.test",
      password: "Password123!",
    });

    const adminActor = { id: admin.id, role: "admin" as const };
    const dualActor = { id: dualUser.user.id, role: "user" as const };
    const otherActor = { id: otherUser.user.id, role: "user" as const };

    // Verify dualUser & create listings in both directions
    await ctx.services.admin.setUserVerified(adminActor, dualUser.user.id, true);

    const dualOwnedListing = await ctx.services.properties.createListing(
      dualActor,
      {
        title: "Dual User's Owned Apartment",
        description: "Sold by Dual User",
        category: "apartment",
        listingType: "sale",
        price: "15000000.00",
        bookingFeeAmount: "50000.00",
        bedrooms: 2,
        bathrooms: 2,
        builtAreaSqft: "1100.00",
        addressLine: "Lazimpat Road",
        locality: "Lazimpat",
        city: "Kathmandu",
        latitude: "27.720000",
        longitude: "85.320000",
        media: [
          {
            mediaType: "photo",
            url: "https://cdn.baseraa.test/lazimpat.jpg",
            fileSizeBytes: 150000,
          },
        ],
      },
    );

    const otherOwnedListing = await ctx.services.properties.createListing(
      otherActor,
      {
        title: "Other User's Land Plot",
        description: "Bought by Dual User",
        category: "land",
        listingType: "sale",
        price: "20000000.00",
        bookingFeeAmount: "100000.00",
        plotAreaValue: "8.0000",
        plotAreaUnit: "aana",
        addressLine: "Koteshwor Chowk",
        locality: "Koteshwor",
        city: "Kathmandu",
        latitude: "27.677000",
        longitude: "85.349000",
        media: [
          {
            mediaType: "photo",
            url: "https://cdn.baseraa.test/koteshwor.jpg",
            fileSizeBytes: 140000,
          },
        ],
      },
    );

    // Admin moderates & flags
    const queue = await ctx.services.admin.listModerationQueue(adminActor, {
      moderationStatus: "pending",
    });
    expect(queue.total).toBe(2);

    await ctx.services.admin.moderateListing(
      adminActor,
      dualOwnedListing.property.id,
      { status: "approved" },
    );
    await ctx.services.admin.setListingTitleVerified(
      adminActor,
      dualOwnedListing.property.id,
      true,
    );
    await ctx.services.admin.setListingFeatured(
      adminActor,
      dualOwnedListing.property.id,
      true,
    );
    await ctx.services.admin.moderateListing(
      adminActor,
      otherOwnedListing.property.id,
      { status: "approved" },
    );

    // Dual user acts as BUYER on otherOwnedListing (wishlist, mortgage, appointment, booking)
    await ctx.services.wishlists.add(dualActor, otherOwnedListing.property.id);
    await ctx.services.mortgage.saveAnalysis(dualActor, {
      propertyId: otherOwnedListing.property.id,
      propertyPrice: "20000000.00",
      downPaymentValue: "20.00",
      annualInterestRate: "11.00",
      loanTenureYears: 15,
    });
    await ctx.services.appointments.schedule(dualActor, {
      propertyId: otherOwnedListing.property.id,
      requesterName: "Dual User",
      requesterContact: "+9779801234567",
      preferredDate: "2026-12-22",
      slotStart: "11:00",
      slotEnd: "12:00",
    });
    const dualAsBuyerBooking =
      await ctx.services.escrow.createBookingReservation(dualActor, {
        propertyId: otherOwnedListing.property.id,
      });
    await ctx.services.escrow.verifyBookingFee(
      adminActor,
      dualAsBuyerBooking.id,
      { status: "verified" },
    );
    const deadline = new Date(ctx.now().getTime() + 5 * 24 * 60 * 60 * 1000);
    await ctx.services.escrow.sellerDecideReservation(
      otherActor,
      dualAsBuyerBooking.id,
      { decision: "approved", ultimatumDeadlineAt: deadline },
    );

    // Other user acts as BUYER on dualOwnedListing -> Dual user has seller action required
    const otherAsBuyerBooking =
      await ctx.services.escrow.createBookingReservation(otherActor, {
        propertyId: dualOwnedListing.property.id,
      });
    await ctx.services.escrow.verifyBookingFee(
      adminActor,
      otherAsBuyerBooking.id,
      { status: "verified" },
    );

    const userDash = await ctx.services.dashboards.getUserDashboard(dualActor);
    expect(userDash.buyer.wishlistCount).toBe(1);
    expect(userDash.buyer.savedMortgageAnalysesCount).toBe(1);
    expect(userDash.buyer.pendingAppointmentsCount).toBe(1);
    expect(userDash.buyer.activeBookingsCount).toBe(1);
    expect(userDash.buyer.impendingUltimatums.length).toBe(1);
    expect(userDash.buyer.impendingUltimatums[0]!.remainingAmount).toBe(
      "19900000.00",
    );

    expect(userDash.seller.listingsCounts.total).toBe(1);
    expect(userDash.seller.listingsCounts.approved).toBe(1);
    expect(userDash.seller.actionRequiredBookings.length).toBe(1);
    expect(userDash.seller.actionRequiredBookings[0]!.action).toBe(
      "seller_decision",
    );

    // Non-admin cannot view Admin dashboard
    await expect(
      ctx.services.dashboards.getAdminDashboard(dualActor),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    const adminDash = await ctx.services.dashboards.getAdminDashboard(adminActor);
    expect(adminDash.users.regularUsers).toBe(2);
    expect(adminDash.users.admins).toBe(1);
    expect(adminDash.properties.approved).toBe(2);
    expect(adminDash.properties.reserved).toBe(1);
    expect(adminDash.escrow.awaitingFullPaymentSubmission).toBe(1);
    expect(adminDash.escrow.awaitingSellerDecision).toBe(1);
    expect(adminDash.escrow.heldEscrowVolumeByCurrency).toEqual([
      { currencyCode: "NPR", totalAmount: "150000.00" },
    ]);
  });
});
