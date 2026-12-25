import { describe, expect, test } from "bun:test";
import { createServices } from "../../services";
import { initRuntimeDb } from "../runtime";
import { DEMO_ACCOUNTS, seedDemoData, seedIfEmpty } from "../seed";

describe("initRuntimeDb & idempotent demo seed", () => {
  test("auto-migrates in-memory PGlite, seeds realistic demo data, and is idempotent", async () => {
    const runtime = await initRuntimeDb({ databaseUrl: "pglite://memory" });
    try {
      expect(runtime.mode).toBe("pglite");
      expect(runtime.location).toBe("pglite://memory");

      const services = createServices({ db: runtime.db });

      // First boot seeds empty DB
      const didSeedFirst = await seedIfEmpty(services, runtime.db);
      expect(didSeedFirst).toBe(true);

      // Subsequent boot skips auto-seed
      const didSeedSecond = await seedIfEmpty(services, runtime.db);
      expect(didSeedSecond).toBe(false);

      // Manual re-seed is idempotent (creates nothing duplicate)
      const reseedResult = await seedDemoData(services, runtime.db);
      expect(reseedResult.usersCreated).toBe(0);
      expect(reseedResult.propertiesCreated).toBe(0);
      expect(reseedResult.blogPostsCreated).toBe(0);
      expect(reseedResult.sampleActivityCreated).toBe(false);

      // Admin login works and moderation queue has 1 pending listing
      const adminAuth = await services.auth.login({
        email: DEMO_ACCOUNTS.admin.email,
        password: DEMO_ACCOUNTS.admin.password,
      });
      expect(adminAuth.user.role).toBe("admin");
      const adminActor = { id: adminAuth.user.id, role: "admin" as const };

      const pendingQueue = await services.admin.listModerationQueue(adminActor, {
        moderationStatus: "pending",
      });
      expect(pendingQueue.total).toBe(1);

      // Public search returns the 5 approved listings
      const publicListings = await services.properties.searchListings({});
      expect(publicListings.total).toBe(5);

      // Public blog returns the 3 published posts with 1 featured
      const posts = await services.blog.listPublished({});
      expect(posts.total).toBe(3);
      const featured = await services.blog.getFeatured();
      expect(featured?.post.isFeatured).toBe(true);

      // Buyer has wishlist, appointment, mortgage analysis, and active booking
      const buyerAuth = await services.auth.login({
        email: DEMO_ACCOUNTS.buyer.email,
        password: DEMO_ACCOUNTS.buyer.password,
      });
      const buyerActor = { id: buyerAuth.user.id, role: "user" as const };

      const wishlist = await services.wishlists.listMine(buyerActor, {});
      expect(wishlist.total).toBe(1);

      const appointments = await services.appointments.listForBuyer(
        buyerActor,
        {},
      );
      expect(appointments.total).toBe(1);

      const mortgages = await services.mortgage.listMine(buyerActor, {});
      expect(mortgages.total).toBe(1);

      const bookings = await services.escrow.listForBuyer(buyerActor, {});
      expect(bookings.total).toBe(1);
      expect(bookings.items[0]?.reservation.referenceCode).toBe(
        "BSR-DEMO-FEE-01",
      );
    } finally {
      await runtime.close();
    }
  }, 20_000);
});
