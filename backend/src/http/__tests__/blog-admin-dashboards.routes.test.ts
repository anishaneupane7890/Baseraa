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
});
