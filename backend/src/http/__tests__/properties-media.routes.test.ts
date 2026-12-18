import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { createHttpTestContext, type HttpTestContext } from "./test-app";

describe("HTTP Properties & Media routes", () => {
  let ctx: HttpTestContext;

  beforeEach(async () => {
    ctx = await createHttpTestContext();
  });

  afterEach(async () => {
    await ctx.close();
  });

  it("handles multipart uploads, /uploads/* serving, listing CRUD, moderation, search, contact gating, and gallery invariants", async () => {
    const admin = await ctx.request<{ id: string }>(
      "POST",
      "/api/v1/auth/admin/bootstrap",
      {
        body: {
          fullName: "Admin",
          email: "admin@baseraa.test",
          password: "AdminPassword123!",
        },
      },
    );
    expect(admin.status).toBe(201);

    const adminLogin = await ctx.request<{ sessionToken: string }>(
      "POST",
      "/api/v1/auth/login",
      { body: { email: "admin@baseraa.test", password: "AdminPassword123!" } },
    );
    const adminToken = adminLogin.body.sessionToken;

    const sellerReg = await ctx.request<{
      user: { id: string };
      sessionToken: string;
    }>("POST", "/api/v1/auth/register", {
      body: {
        fullName: "Kiran Seller",
        email: "kiran@baseraa.test",
        password: "Password123!",
        whatsappNumber: "+9779841000010",
      },
    });
    const sellerToken = sellerReg.body.sessionToken;

    const buyerReg = await ctx.request<{
      user: { id: string };
      sessionToken: string;
    }>("POST", "/api/v1/auth/register", {
      body: {
        fullName: "Bikash Buyer",
        email: "bikash@baseraa.test",
        password: "Password123!",
      },
    });
    const buyerToken = buyerReg.body.sessionToken;

    // 1. Multipart upload via POST /api/v1/media/upload
    const form = new FormData();
    const photoBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2]);
    form.append(
      "file",
      new File([photoBytes], "courtyard.png", { type: "image/png" }),
    );
    form.append("folder", "properties");

    const uploadRes = await ctx.formRequest<{
      url: string;
      fileSizeBytes: number;
      mimeType: string;
      mediaType: string;
    }>("POST", "/api/v1/media/upload", form, { token: sellerToken });
    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.url.startsWith("/uploads/properties/")).toBe(true);
    expect(uploadRes.body.mediaType).toBe("photo");
    expect(uploadRes.body.fileSizeBytes).toBe(photoBytes.byteLength);

    // Served via GET /uploads/*
    const assetRes = await ctx.rawRequest("GET", uploadRes.body.url);
    expect(assetRes.status).toBe(200);
    expect(assetRes.headers.get("content-type")).toBe("image/png");
    expect(new Uint8Array(await assetRes.arrayBuffer())).toEqual(photoBytes);

    // Unsupported mime type rejected
    const badForm = new FormData();
    badForm.append(
      "file",
      new File([new Uint8Array([1, 2])], "doc.txt", { type: "text/plain" }),
    );
    const badUpload = await ctx.formRequest(
      "POST",
      "/api/v1/media/upload",
      badForm,
      { token: sellerToken },
    );
    expect(badUpload.status).toBe(422);

    // 2. Create property listing
    const created = await ctx.request<{
      property: {
        id: string;
        slug: string;
        moderationStatus: string;
        plotAreaSqft: string;
      };
      media: Array<{ id: string; isPrimary: boolean }>;
      owner: { isContactUnlocked: boolean; email: string | null };
    }>("POST", "/api/v1/properties", {
      token: sellerToken,
      body: {
        title: "Jhamsikhel Courtyard Home",
        description: "Brick residence with sunlit courtyard.",
        category: "home",
        listingType: "sale",
        price: "42500000.00",
        bookingFeeAmount: "100000.00",
        bedrooms: 4,
        bathrooms: 3,
        parkingSpaces: 2,
        builtAreaSqft: "2850.00",
        plotAreaValue: "6.0000",
        plotAreaUnit: "aana",
        addressLine: "Jhamsikhel Marg",
        locality: "Jhamsikhel",
        city: "Lalitpur",
        latitude: "27.679800",
        longitude: "85.312500",
        media: [
          {
            mediaType: "photo",
            url: uploadRes.body.url,
            fileSizeBytes: uploadRes.body.fileSizeBytes,
          },
        ],
      },
    });
    expect(created.status).toBe(201);
    expect(created.body.property.moderationStatus).toBe("pending");
    expect(created.body.media.length).toBe(1);
    expect(created.body.media[0]!.isPrimary).toBe(true);

    const propertyId = created.body.property.id;
    const slug = created.body.property.slug;

    // Pending listing hidden from public search & public detail
    const publicSearchBefore = await ctx.request<{ total: number }>(
      "GET",
      "/api/v1/properties",
    );
    expect(publicSearchBefore.status).toBe(200);
    expect(publicSearchBefore.body.total).toBe(0);

    const publicDetailBefore = await ctx.request(
      "GET",
      `/api/v1/properties/${slug}`,
    );
    expect(publicDetailBefore.status).toBe(404);

    // Seller sees own pending listing on /api/v1/properties/mine
    const mine = await ctx.request<{
      items: Array<{ property: { id: string } }>;
      total: number;
    }>("GET", "/api/v1/properties/mine?moderationStatus=pending", {
      token: sellerToken,
    });
    expect(mine.status).toBe(200);
    expect(mine.body.total).toBe(1);
    expect(mine.body.items[0]!.property.id).toBe(propertyId);

    // Admin approves listing
    const approved = await ctx.request<{ moderationStatus: string }>(
      "PATCH",
      `/api/v1/admin/properties/${propertyId}/moderation`,
      { token: adminToken, body: { status: "approved" } },
    );
    expect(approved.status).toBe(200);
    expect(approved.body.moderationStatus).toBe("approved");

    // Search with query coercion & map bounds
    const searchOk = await ctx.request<{
      total: number;
      items: Array<{ property: { id: string } }>;
    }>(
      "GET",
      "/api/v1/properties?location=Jhamsikhel&category=home&minBedrooms=3&minPrice=40000000.00&maxPrice=45000000.00&minLat=27.600000&maxLat=27.700000&minLng=85.300000&maxLng=85.350000&page=1&pageSize=10",
    );
    expect(searchOk.status).toBe(200);
    expect(searchOk.body.total).toBe(1);

    // Partial map bounds fail validation (422)
    const partialBounds = await ctx.request<{ error: { code: string } }>(
      "GET",
      "/api/v1/properties?minLat=27.600000&maxLat=27.700000",
    );
    expect(partialBounds.status).toBe(422);
    expect(partialBounds.body.error.code).toBe("VALIDATION_ERROR");

    // Public/buyer detail redacts owner contact before booking fee verification
    const buyerDetail = await ctx.request<{
      owner: {
        isContactUnlocked: boolean;
        email: string | null;
        whatsappNumber: string | null;
        whatsappDirectUrl: string | null;
      };
    }>("GET", `/api/v1/properties/${propertyId}`, { token: buyerToken });
    expect(buyerDetail.status).toBe(200);
    expect(buyerDetail.body.owner.isContactUnlocked).toBe(false);
    expect(buyerDetail.body.owner.email).toBeNull();
    expect(buyerDetail.body.owner.whatsappNumber).toBeNull();
    expect(buyerDetail.body.owner.whatsappDirectUrl).toBeNull();

    // Gallery management: multipart upload onto property, reorder, primary, patch, remove, block last removal
    const galleryForm = new FormData();
    galleryForm.append(
      "files",
      new File([new Uint8Array([9, 8, 7, 6])], "garden.jpg", {
        type: "image/jpeg",
      }),
    );
    galleryForm.append("altText", "Garden patio");

    const addUpload = await ctx.formRequest<
      Array<{ id: string; url: string; altText: string | null }>
    >("POST", `/api/v1/properties/${propertyId}/media/upload`, galleryForm, {
      token: sellerToken,
    });
    expect(addUpload.status).toBe(201);
    expect(addUpload.body.length).toBe(1);
    expect(addUpload.body[0]!.altText).toBe("Garden patio");

    // Because non-admin added media to an approved listing, moderationStatus resets to pending
    const afterMediaAdd = await ctx.request<{
      property: { moderationStatus: string };
      media: Array<{ id: string; isPrimary: boolean }>;
    }>("GET", `/api/v1/properties/${propertyId}`, { token: sellerToken });
    expect(afterMediaAdd.status).toBe(200);
    expect(afterMediaAdd.body.property.moderationStatus).toBe("pending");

    const firstId = afterMediaAdd.body.media[0]!.id;
    const secondId = afterMediaAdd.body.media[1]!.id;

    // Set second photo primary & reorder
    const setPrimary = await ctx.request<{ isPrimary: boolean }>(
      "POST",
      `/api/v1/properties/${propertyId}/media/${secondId}/primary`,
      { token: sellerToken },
    );
    expect(setPrimary.status).toBe(200);
    expect(setPrimary.body.isPrimary).toBe(true);

    const reordered = await ctx.request<Array<{ id: string; sortOrder: number }>>(
      "PUT",
      `/api/v1/properties/${propertyId}/media/reorder`,
      { token: sellerToken, body: { orderedIds: [secondId, firstId] } },
    );
    expect(reordered.status).toBe(200);
    expect(reordered.body.map((m) => m.id)).toEqual([secondId, firstId]);

    // Delete first media item (succeeds, leaving 1), then deleting last item is blocked (412)
    const delFirst = await ctx.request<{ deleted: boolean }>(
      "DELETE",
      `/api/v1/properties/${propertyId}/media/${firstId}`,
      { token: sellerToken },
    );
    expect(delFirst.status).toBe(200);
    expect(delFirst.body.deleted).toBe(true);

    const delLast = await ctx.request<{ error: { code: string } }>(
      "DELETE",
      `/api/v1/properties/${propertyId}/media/${secondId}`,
      { token: sellerToken },
    );
    expect(delLast.status).toBe(412);
    expect(delLast.body.error.code).toBe("PRECONDITION_FAILED");
  });
});
