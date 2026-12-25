import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { createHttpTestContext, type HttpTestContext } from "./test-app";

describe("HTTP Blog, Admin & Dashboards routes", () => {
  let ctx: HttpTestContext;

  beforeEach(async () => {
    ctx = await createHttpTestContext();
  });

  afterEach(async () => {
    await ctx.close();
  });

  it("manages admin blog workflows, public visibility, moderation flags, and buyer/seller/admin dashboards", async () => {
    await ctx.request("POST", "/api/v1/auth/admin/bootstrap", {
      body: {
        fullName: "Platform Admin",
        email: "admin@baseraa.test",
        password: "AdminPassword123!",
      },
    });
    const adminToken = (
      await ctx.request<{ sessionToken: string }>("POST", "/api/v1/auth/login", {
        body: { email: "admin@baseraa.test", password: "AdminPassword123!" },
      })
    ).body.sessionToken;

    const userReg = await ctx.request<{
      user: { id: string };
      sessionToken: string;
    }>("POST", "/api/v1/auth/register", {
      body: {
        fullName: "Rohan SellerBuyer",
        email: "rohan@baseraa.test",
        password: "Password123!",
      },
    });
    const userId = userReg.body.user.id;
    const userToken = userReg.body.sessionToken;

    // Regular user blocked from admin dashboard (403)
    const userAdminDash = await ctx.request<{ error: { code: string } }>(
      "GET",
      "/api/v1/admin/dashboard",
      { token: userToken },
    );
    expect(userAdminDash.status).toBe(403);
    expect(userAdminDash.body.error.code).toBe("FORBIDDEN");

    // Admin creates draft blog post
    const draft = await ctx.request<{ id: string; slug: string; status: string }>(
      "POST",
      "/api/v1/admin/blog/posts",
      {
        token: adminToken,
        body: {
          title: "Kathmandu Valley Property Trends 2027",
          excerpt: "Demand analysis across Lalitpur and Bhaktapur.",
          content: "Detailed market trends report...",
          category: "market_trends",
          isFeatured: true,
          status: "draft",
        },
      },
    );
    expect(draft.status).toBe(201);
    expect(draft.body.status).toBe("draft");

    // Draft hidden from public, visible to admin
    expect(
      (await ctx.request("GET", `/api/v1/blog/posts/${draft.body.slug}`)).status,
    ).toBe(404);
    expect(
      (
        await ctx.request("GET", `/api/v1/blog/posts/${draft.body.slug}`, {
          token: adminToken,
        })
      ).status,
    ).toBe(200);

    // Publish post -> appears in public list & featured endpoint
    const published = await ctx.request<{ status: string; isFeatured: boolean }>(
      "POST",
      `/api/v1/admin/blog/posts/${draft.body.id}/publish`,
      { token: adminToken },
    );
    expect(published.status).toBe(200);
    expect(published.body.status).toBe("published");

    const featured = await ctx.request<{
      item: { post: { id: string } } | null;
    }>("GET", "/api/v1/blog/posts/featured");
    expect(featured.status).toBe(200);
    expect(featured.body.item?.post.id).toBe(draft.body.id);

    const publicPosts = await ctx.request<{ total: number }>(
      "GET",
      "/api/v1/blog/posts?category=market_trends",
    );
    expect(publicPosts.status).toBe(200);
    expect(publicPosts.body.total).toBe(1);

    // Admin verifies user badge and manages listing flags
    const verifiedUser = await ctx.request<{ isVerified: boolean }>(
      "PATCH",
      `/api/v1/admin/users/${userId}/verified`,
      { token: adminToken, body: { isVerified: true } },
    );
    expect(verifiedUser.status).toBe(200);
    expect(verifiedUser.body.isVerified).toBe(true);

    const listing = await ctx.request<{ property: { id: string } }>(
      "POST",
      "/api/v1/properties",
      {
        token: userToken,
        body: {
          title: "Patan Apartment",
          description: "Bright 2BHK apartment",
          category: "apartment",
          listingType: "rent",
          rentInterval: "monthly",
          price: "55000.00",
          bookingFeeAmount: "55000.00",
          bedrooms: 2,
          bathrooms: 2,
          builtAreaSqft: "1100.00",
          addressLine: "Pulchowk",
          locality: "Pulchowk",
          city: "Lalitpur",
          latitude: "27.678000",
          longitude: "85.316000",
          media: [
            {
              mediaType: "photo",
              url: "https://cdn.baseraa.test/patan.jpg",
              fileSizeBytes: 90000,
            },
          ],
        },
      },
    );
    const propId = listing.body.property.id;

    const queue = await ctx.request<{ total: number }>(
      "GET",
      "/api/v1/admin/properties/moderation-queue?moderationStatus=pending",
      { token: adminToken },
    );
    expect(queue.status).toBe(200);
    expect(queue.body.total).toBe(1);

    await ctx.request("PATCH", `/api/v1/admin/properties/${propId}/moderation`, {
      token: adminToken,
      body: { status: "approved" },
    });
    const titleVer = await ctx.request<{ isTitleVerified: boolean }>(
      "PATCH",
      `/api/v1/admin/properties/${propId}/title-verified`,
      { token: adminToken, body: { isTitleVerified: true } },
    );
    expect(titleVer.status).toBe(200);
    expect(titleVer.body.isTitleVerified).toBe(true);

    const featProp = await ctx.request<{ isFeatured: boolean }>(
      "PATCH",
      `/api/v1/admin/properties/${propId}/featured`,
      { token: adminToken, body: { isFeatured: true } },
    );
    expect(featProp.status).toBe(200);
    expect(featProp.body.isFeatured).toBe(true);

    // Unified user dashboard & platform admin dashboard
    const userDash = await ctx.request<{
      seller: { listingsCounts: { total: number; approved: number } };
      buyer: { activeBookingsCount: number };
    }>("GET", "/api/v1/dashboards/me", { token: userToken });
    expect(userDash.status).toBe(200);
    expect(userDash.body.seller.listingsCounts.total).toBe(1);
    expect(userDash.body.seller.listingsCounts.approved).toBe(1);
    expect(userDash.body.buyer.activeBookingsCount).toBe(0);

    const adminDash = await ctx.request<{
      users: { verifiedUsers: number };
      properties: { approved: number };
      blog: { published: number };
    }>("GET", "/api/v1/admin/dashboard", { token: adminToken });
    expect(adminDash.status).toBe(200);
    expect(adminDash.body.users.verifiedUsers).toBe(2); // admin + verified user
    expect(adminDash.body.properties.approved).toBe(1);
    expect(adminDash.body.blog.published).toBe(1);

    // Admin escrow sweep endpoint returns clean empty sweep
    const sweep = await ctx.request<{ expiredCount: number }>(
      "POST",
      "/api/v1/admin/escrow/sweep-expired",
      { token: adminToken },
    );
    expect(sweep.status).toBe(200);
    expect(sweep.body.expiredCount).toBe(0);
  });

  it("supports admin user creation, moderation queue search, and platform-wide appointment listing & deletion", async () => {
    await ctx.request("POST", "/api/v1/auth/admin/bootstrap", {
      body: {
        fullName: "Super Admin",
        email: "super@baseraa.test",
        password: "AdminPassword123!",
      },
    });
    const adminToken = (
      await ctx.request<{ sessionToken: string }>("POST", "/api/v1/auth/login", {
        body: { email: "super@baseraa.test", password: "AdminPassword123!" },
      })
    ).body.sessionToken;

    // Admin creates a standard user and another admin
    const createdUser = await ctx.request<{
      id: string;
      role: string;
      accountCode: string;
      isVerified: boolean;
    }>("POST", "/api/v1/admin/users", {
      token: adminToken,
      body: {
        role: "user",
        fullName: "Aarav Buyer",
        email: "aarav@baseraa.test",
        password: "Password123!",
        whatsappNumber: "+9779800001111",
        isVerified: true,
      },
    });
    expect(createdUser.status).toBe(201);
    expect(createdUser.body.role).toBe("user");
    expect(createdUser.body.accountCode).toMatch(/^BSR-ACC-/);
    expect(createdUser.body.isVerified).toBe(true);

    const createdAdmin = await ctx.request<{
      role: string;
      accountCode: string;
    }>("POST", "/api/v1/admin/users", {
      token: adminToken,
      body: {
        role: "admin",
        fullName: "Second Admin",
        email: "admin2@baseraa.test",
        password: "AdminPassword123!",
      },
    });
    expect(createdAdmin.status).toBe(201);
    expect(createdAdmin.body.role).toBe("admin");
    expect(createdAdmin.body.accountCode).toMatch(/^BSR-ADM-/);

    // Duplicate email rejected with 409
    const dupUser = await ctx.request("POST", "/api/v1/admin/users", {
      token: adminToken,
      body: {
        role: "user",
        fullName: "Dup",
        email: "aarav@baseraa.test",
        password: "Password123!",
      },
    });
    expect(dupUser.status).toBe(409);

    // Regular user blocked from admin user creation & appointment endpoints
    const buyerToken = (
      await ctx.request<{ sessionToken: string }>("POST", "/api/v1/auth/login", {
        body: { email: "aarav@baseraa.test", password: "Password123!" },
      })
    ).body.sessionToken;
    expect(
      (
        await ctx.request("POST", "/api/v1/admin/users", {
          token: buyerToken,
          body: {
            role: "user",
            fullName: "Blocked",
            email: "blocked@baseraa.test",
            password: "Password123!",
          },
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await ctx.request("GET", "/api/v1/admin/appointments", {
          token: buyerToken,
        })
      ).status,
    ).toBe(403);

    // Admin creates a listing (auto-approved) and searches moderation queue via query
    const listing = await ctx.request<{ property: { id: string } }>(
      "POST",
      "/api/v1/properties",
      {
        token: adminToken,
        body: {
          title: "Bhaktapur Heritage Villa",
          description: "Spacious courtyard home",
          category: "home",
          listingType: "sale",
          price: "25000000.00",
          bookingFeeAmount: "100000.00",
          bedrooms: 4,
          bathrooms: 3,
          builtAreaSqft: "2400.00",
          addressLine: "Durbar Marg 12",
          locality: "Suryabinayak",
          city: "Bhaktapur",
          latitude: "27.671000",
          longitude: "85.429800",
          media: [
            {
              mediaType: "photo",
              url: "https://cdn.baseraa.test/bhaktapur.jpg",
              fileSizeBytes: 85000,
            },
          ],
        },
      },
    );
    expect(listing.status).toBe(201);
    const propId = listing.body.property.id;

    const searchHit = await ctx.request<{ total: number }>(
      "GET",
      "/api/v1/admin/properties/moderation-queue?query=Bhaktapur",
      { token: adminToken },
    );
    expect(searchHit.status).toBe(200);
    expect(searchHit.body.total).toBe(1);

    const searchMiss = await ctx.request<{ total: number }>(
      "GET",
      "/api/v1/admin/properties/moderation-queue?query=Pokhara",
      { token: adminToken },
    );
    expect(searchMiss.status).toBe(200);
    expect(searchMiss.body.total).toBe(0);

    // Buyer schedules an appointment; admin lists and deletes it
    const appt = await ctx.request<{ id: string }>(
      "POST",
      "/api/v1/appointments",
      {
        token: buyerToken,
        body: {
          propertyId: propId,
          requesterName: "Aarav Buyer",
          requesterContact: "+9779800001111",
          preferredDate: "2027-01-15",
          slotStart: "10:00:00",
          slotEnd: "11:00:00",
        },
      },
    );
    expect(appt.status).toBe(201);

    const adminAppts = await ctx.request<{ total: number }>(
      "GET",
      "/api/v1/admin/appointments",
      { token: adminToken },
    );
    expect(adminAppts.status).toBe(200);
    expect(adminAppts.body.total).toBe(1);

    expect(
      (
        await ctx.request("DELETE", `/api/v1/admin/appointments/${appt.body.id}`, {
          token: buyerToken,
        })
      ).status,
    ).toBe(403);

    const delAppt = await ctx.request<{ deleted: boolean }>(
      "DELETE",
      `/api/v1/admin/appointments/${appt.body.id}`,
      { token: adminToken },
    );
    expect(delAppt.status).toBe(200);
    expect(delAppt.body.deleted).toBe(true);

    // Deleting again returns 404
    expect(
      (
        await ctx.request("DELETE", `/api/v1/admin/appointments/${appt.body.id}`, {
          token: adminToken,
        })
      ).status,
    ).toBe(404);
  });
});
