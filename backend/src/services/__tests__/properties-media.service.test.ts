import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { createTestContext, type TestContext } from "./test-db";

describe("PropertiesService & PropertyMediaService", () => {
  let ctx: TestContext;

  beforeEach(async () => {
    ctx = await createTestContext();
  });

  afterEach(async () => {
    await ctx.close();
  });

  it("enforces >=1 media item, upload adapter, Nepali area conversion, and category/rent specs", async () => {
    const owner = await ctx.services.auth.register({
      fullName: "Kiran Adhikari",
      email: "kiran@baseraa.test",
      password: "Password123!",
      whatsappNumber: "+9779841000001",
    });

    // Rejects listing with 0 media items
    await expect(
      ctx.services.properties.createListing(
        { id: owner.user.id, role: "user" },
        {
          title: "Empty Media Plot",
          description: "No photos provided",
          category: "land",
          listingType: "sale",
          price: "10000000.00",
          bookingFeeAmount: "25000.00",
          plotAreaValue: "4.0000",
          plotAreaUnit: "aana",
          addressLine: "Ring Road",
          locality: "Kalanki",
          city: "Kathmandu",
          latitude: "27.693000",
          longitude: "85.281000",
          media: [],
        },
      ),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    // Rejects land listing with bedrooms
    await expect(
      ctx.services.properties.createListing(
        { id: owner.user.id, role: "user" },
        {
          title: "Invalid Land Listing",
          description: "Land cannot have bedrooms",
          category: "land",
          listingType: "sale",
          price: "10000000.00",
          bookingFeeAmount: "25000.00",
          bedrooms: 2,
          plotAreaValue: "4.0000",
          plotAreaUnit: "aana",
          addressLine: "Ring Road",
          locality: "Kalanki",
          city: "Kathmandu",
          latitude: "27.693000",
          longitude: "85.281000",
          media: [
            {
              mediaType: "photo",
              url: "https://cdn.baseraa.test/plot.jpg",
              fileSizeBytes: 50000,
            },
          ],
        },
      ),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    // Creates land listing using ropani + binary upload via StorageAdapter
    const bytes = new Uint8Array([1, 2, 3, 4, 5]);
    const landDetail = await ctx.services.properties.createListing(
      { id: owner.user.id, role: "user" },
      {
        title: "Budhanilkantha Hillside Plot",
        description: "South-facing residential land with valley view.",
        category: "land",
        subtypeLabel: "Hillside Plot",
        listingType: "sale",
        price: "32000000.00",
        bookingFeeAmount: "100000.00",
        plotAreaValue: "1.5000",
        plotAreaUnit: "ropani",
        addressLine: "Hattigauda Road",
        locality: "Budhanilkantha",
        city: "Kathmandu",
        region: "Bagmati",
        latitude: "27.772000",
        longitude: "85.362000",
        media: [
          {
            mediaType: "photo",
            upload: {
              fileName: "hillside.webp",
              mimeType: "image/webp",
              bytes,
            },
            altText: "Hillside panorama",
          },
          {
            mediaType: "video",
            url: "https://cdn.baseraa.test/drone.mp4",
            fileSizeBytes: 15_000_000,
          },
        ],
      },
    );

    expect(landDetail.property.moderationStatus).toBe("pending");
    expect(landDetail.property.plotAreaSqft).toBe("8214.00"); // 1.5 * 5476
    expect(landDetail.media.length).toBe(2);
    expect(landDetail.media[0]!.isPrimary).toBe(true); // auto-assigned primary photo
    expect(ctx.storage.has(landDetail.media[0]!.url)).toBe(true);
  });

  it("gates owner contact & WhatsApp link behind verified booking fee and supports search/filters", async () => {
    const admin = await ctx.services.auth.createAdminAccount(null, {
      fullName: "Admin",
      email: "admin@baseraa.test",
      password: "AdminPassword123!",
    });
    const seller = await ctx.services.auth.register({
      fullName: "Prakash Lama",
      email: "prakash@baseraa.test",
      password: "Password123!",
      whatsappNumber: "+9779851099887",
    });
    const buyer = await ctx.services.auth.register({
      fullName: "Nisha KC",
      email: "nisha@baseraa.test",
      password: "Password123!",
    });

    const sellerActor = { id: seller.user.id, role: "user" as const };
    const buyerActor = { id: buyer.user.id, role: "user" as const };
    const adminActor = { id: admin.id, role: "admin" as const };

    const home = await ctx.services.properties.createListing(sellerActor, {
      title: "Jhamsikhel Modern Townhouse",
      description: "4-bedroom townhouse near British School",
      category: "home",
      listingType: "sale",
      price: "48000000.00",
      bookingFeeAmount: "100000.00",
      bedrooms: 4,
      bathrooms: 4,
      parkingSpaces: 2,
      builtAreaSqft: "3100.00",
      plotAreaValue: "6.0000",
      plotAreaUnit: "aana",
      addressLine: "Jhamsikhel Lane 3",
      locality: "Jhamsikhel",
      city: "Lalitpur",
      latitude: "27.679800",
      longitude: "85.312500",
      media: [
        {
          mediaType: "photo",
          url: "https://cdn.baseraa.test/jhamsikhel.jpg",
          fileSizeBytes: 300000,
        },
      ],
    });

    const rental = await ctx.services.properties.createListing(sellerActor, {
      title: "Sanepa Boutique Apartment",
      description: "Furnished 2BHK apartment for rent",
      category: "apartment",
      listingType: "rent",
      rentInterval: "monthly",
      price: "65000.00",
      bookingFeeAmount: "15000.00",
      bedrooms: 2,
      bathrooms: 2,
      builtAreaSqft: "1250.00",
      addressLine: "Sanepa Chowk",
      locality: "Sanepa",
      city: "Lalitpur",
      latitude: "27.684000",
      longitude: "85.305000",
      media: [
        {
          mediaType: "photo",
          url: "https://cdn.baseraa.test/sanepa.jpg",
          fileSizeBytes: 250000,
        },
      ],
    });

    // Unapproved listings are hidden from public search & stranger detail view
    const emptySearch = await ctx.services.properties.searchListings({});
    expect(emptySearch.total).toBe(0);
    await expect(
      ctx.services.properties.getListingDetail(home.property.slug, buyerActor),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    // Approve both listings
    await ctx.services.admin.moderateListing(adminActor, home.property.id, {
      status: "approved",
    });
    await ctx.services.admin.moderateListing(adminActor, rental.property.id, {
      status: "approved",
    });

    // Search by location + price range + map bounds
    const filtered = await ctx.services.properties.searchListings(
      {
        location: "Jhamsikhel",
        minPrice: "40000000.00",
        maxPrice: "50000000.00",
        mapBounds: {
          minLat: "27.670000",
          maxLat: "27.690000",
          minLng: "85.300000",
          maxLng: "85.320000",
        },
      },
      buyerActor,
    );
    expect(filtered.total).toBe(1);
    expect(filtered.items[0]!.property.id).toBe(home.property.id);

    // Before verified booking fee, owner contact is redacted for buyer
    const beforeBooking = await ctx.services.properties.getListingDetail(
      home.property.id,
      buyerActor,
    );
    expect(beforeBooking.owner.isContactUnlocked).toBe(false);
    expect(beforeBooking.owner.email).toBeNull();
    expect(beforeBooking.owner.whatsappNumber).toBeNull();
    expect(beforeBooking.owner.whatsappDirectUrl).toBeNull();
    expect(beforeBooking.map.latitude).toBe("27.679800");

    // Pending booking fee does NOT unlock contact yet
    const reservation = await ctx.services.escrow.createBookingReservation(
      buyerActor,
      { propertyId: home.property.id },
    );
    const pendingBookingView = await ctx.services.properties.getListingDetail(
      home.property.id,
      buyerActor,
    );
    expect(pendingBookingView.owner.isContactUnlocked).toBe(false);

    // Once Admin verifies booking fee, owner email & WhatsApp link unlock
    await ctx.services.escrow.verifyBookingFee(adminActor, reservation.id, {
      status: "verified",
    });
    const unlockedView = await ctx.services.properties.getListingDetail(
      home.property.id,
      buyerActor,
    );
    expect(unlockedView.owner.isContactUnlocked).toBe(true);
    expect(unlockedView.owner.email).toBe("prakash@baseraa.test");
    expect(unlockedView.owner.whatsappNumber).toBe("+9779851099887");
    expect(unlockedView.owner.whatsappDirectUrl).toContain(
      "https://wa.me/9779851099887",
    );
  });

  it("resets moderation to pending on owner edit and enforces media gallery invariants", async () => {
    const admin = await ctx.services.auth.createAdminAccount(null, {
      fullName: "Admin",
      email: "admin@baseraa.test",
      password: "AdminPassword123!",
    });
    const owner = await ctx.services.auth.register({
      fullName: "Owner",
      email: "owner@baseraa.test",
      password: "Password123!",
    });

    const ownerActor = { id: owner.user.id, role: "user" as const };
    const adminActor = { id: admin.id, role: "admin" as const };

    const created = await ctx.services.properties.createListing(ownerActor, {
      title: "Pokhara Lakeside Apartment",
      description: "Lake view apartment",
      category: "apartment",
      listingType: "sale",
      price: "18000000.00",
      bookingFeeAmount: "50000.00",
      bedrooms: 3,
      bathrooms: 2,
      builtAreaSqft: "1600.00",
      addressLine: "Lakeside Street 6",
      locality: "Lakeside",
      city: "Pokhara",
      latitude: "28.209600",
      longitude: "83.955700",
      media: [
        {
          mediaType: "photo",
          url: "https://cdn.baseraa.test/p1.jpg",
          fileSizeBytes: 100000,
          isPrimary: true,
        },
        {
          mediaType: "photo",
          url: "https://cdn.baseraa.test/p2.jpg",
          fileSizeBytes: 120000,
        },
      ],
    });

    await ctx.services.admin.moderateListing(adminActor, created.property.id, {
      status: "approved",
    });

    // Admin edit preserves 'approved' moderationStatus
    const adminEdited = await ctx.services.properties.updateListing(
      adminActor,
      created.property.id,
      { description: "Lake view apartment (verified copy)" },
    );
    expect(adminEdited.property.moderationStatus).toBe("approved");

    // Owner edit resets moderationStatus to 'pending'
    const ownerEdited = await ctx.services.properties.updateListing(
      ownerActor,
      created.property.id,
      { title: "Pokhara Lakeside Penthouse" },
    );
    expect(ownerEdited.property.moderationStatus).toBe("pending");

    // Removing primary photo promotes second photo to primary
    const primary = created.media.find((m) => m.isPrimary)!;
    const secondary = created.media.find((m) => !m.isPrimary)!;

    const removeRes = await ctx.services.media.removeMedia(
      ownerActor,
      primary.id,
    );
    expect(removeRes.deleted).toBe(true);
    expect(removeRes.promotedPrimaryId).toBe(secondary.id);

    // Cannot remove the final remaining media item
    await expect(
      ctx.services.media.removeMedia(ownerActor, secondary.id),
    ).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });
  });
});
