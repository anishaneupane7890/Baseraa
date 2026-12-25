import { and, eq, isNull, sql } from "drizzle-orm";
import type { BaseraaServices } from "../services";
import type { Actor } from "../services/shared";
import type { DbClient } from "./index";
import { initRuntimeDb } from "./runtime";
import { blogPosts, properties, users } from "./schema";

export const DEMO_ACCOUNTS = {
  admin: {
    fullName: "Aarav Shrestha",
    email: "admin@baseraa.com",
    password: "Password123!",
    whatsappNumber: "+9779801112233",
  },
  seller: {
    fullName: "Sita Maharjan",
    email: "seller@baseraa.com",
    password: "Password123!",
    whatsappNumber: "+9779841223344",
  },
  buyer: {
    fullName: "Rohan Adhikari",
    email: "buyer@baseraa.com",
    password: "Password123!",
    whatsappNumber: "+9779851334455",
  },
} as const;

export interface SeedResult {
  usersCreated: number;
  propertiesCreated: number;
  blogPostsCreated: number;
  sampleActivityCreated: boolean;
}

function futureIsoDate(daysAhead: number): string {
  const d = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

async function findActiveUserByEmail(dbClient: DbClient, email: string) {
  const [row] = await dbClient
    .select()
    .from(users)
    .where(and(eq(users.email, email.toLowerCase()), isNull(users.deletedAt)))
    .limit(1);
  return row ?? null;
}

export async function seedDemoData(
  services: BaseraaServices,
  dbClient: DbClient,
): Promise<SeedResult> {
  let usersCreated = 0;
  let propertiesCreated = 0;
  let blogPostsCreated = 0;
  let sampleActivityCreated = false;

  // 1. Admin account
  let adminUser = await findActiveUserByEmail(
    dbClient,
    DEMO_ACCOUNTS.admin.email,
  );
  if (!adminUser) {
    const created = await services.auth.createAdminAccount(null, {
      fullName: DEMO_ACCOUNTS.admin.fullName,
      email: DEMO_ACCOUNTS.admin.email,
      password: DEMO_ACCOUNTS.admin.password,
      whatsappNumber: DEMO_ACCOUNTS.admin.whatsappNumber,
    });
    adminUser = await findActiveUserByEmail(dbClient, created.email);
    usersCreated += 1;
  }
  if (!adminUser) {
    throw new Error("Failed to resolve seeded admin account.");
  }
  const adminActor: Actor = { id: adminUser.id, role: "admin" };

  // 2. Seller/user account
  let sellerUser = await findActiveUserByEmail(
    dbClient,
    DEMO_ACCOUNTS.seller.email,
  );
  if (!sellerUser) {
    const created = await services.auth.register({
      fullName: DEMO_ACCOUNTS.seller.fullName,
      email: DEMO_ACCOUNTS.seller.email,
      password: DEMO_ACCOUNTS.seller.password,
      whatsappNumber: DEMO_ACCOUNTS.seller.whatsappNumber,
      createSession: false,
    });
    await services.admin.setUserVerified(adminActor, created.user.id, true);
    sellerUser = await findActiveUserByEmail(dbClient, created.user.email);
    usersCreated += 1;
  }
  if (!sellerUser) {
    throw new Error("Failed to resolve seeded seller account.");
  }
  const sellerActor: Actor = { id: sellerUser.id, role: "user" };

  // 3. Buyer/user account
  let buyerUser = await findActiveUserByEmail(
    dbClient,
    DEMO_ACCOUNTS.buyer.email,
  );
  if (!buyerUser) {
    const created = await services.auth.register({
      fullName: DEMO_ACCOUNTS.buyer.fullName,
      email: DEMO_ACCOUNTS.buyer.email,
      password: DEMO_ACCOUNTS.buyer.password,
      whatsappNumber: DEMO_ACCOUNTS.buyer.whatsappNumber,
      createSession: false,
    });
    await services.admin.setUserVerified(adminActor, created.user.id, true);
    buyerUser = await findActiveUserByEmail(dbClient, created.user.email);
    usersCreated += 1;
  }
  if (!buyerUser) {
    throw new Error("Failed to resolve seeded buyer account.");
  }
  const buyerActor: Actor = { id: buyerUser.id, role: "user" };

  // 4. Property listings (only seed when table is empty for clean idempotency)
  const [propCountRow] = await dbClient
    .select({ count: sql<number>`count(*)::int` })
    .from(properties)
    .where(isNull(properties.deletedAt));

  if ((propCountRow?.count ?? 0) === 0) {
    const seedListings = [
      {
        title: "Sunlit Limestone Courtyard Residence",
        description:
          "Architect-designed 4-bedroom home framed by quiet garden courtyards in Jhamsikhel. Features warm travertine floors, ample cross-ventilation, solar backup, and dedicated covered parking for two vehicles. Title deed and municipal completion certificate verified.",
        category: "home" as const,
        subtypeLabel: "Modern Courtyard Villa",
        listingType: "sale" as const,
        price: "34500000.00",
        bookingFeeAmount: "150000.00",
        bedrooms: 4,
        bathrooms: 4,
        parkingSpaces: 2,
        builtAreaSqft: "3150.00",
        plotAreaValue: "6.5000",
        plotAreaUnit: "aana" as const,
        addressLine: "Lane 14, Jhamsikhel",
        locality: "Jhamsikhel",
        city: "Lalitpur",
        region: "Bagmati",
        postalCode: "44700",
        latitude: "27.676100",
        longitude: "85.307500",
        approve: true,
        titleVerified: true,
        featured: true,
        media: [
          {
            mediaType: "photo" as const,
            url: "/images/hero-residence.jpg",
            altText: "Limestone residence exterior framed by greenery",
            fileSizeBytes: 978700,
            sortOrder: 0,
            isPrimary: true,
          },
          {
            mediaType: "photo" as const,
            url: "/images/gallery-courtyard.jpg",
            altText: "Private central garden courtyard",
            fileSizeBytes: 850678,
            sortOrder: 1,
            isPrimary: false,
          },
          {
            mediaType: "photo" as const,
            url: "/images/gallery-living.jpg",
            altText: "Double-height living room with natural light",
            fileSizeBytes: 953578,
            sortOrder: 2,
            isPrimary: false,
          },
        ],
      },
      {
        title: "Timber & Stone Family Residence in Budhanilkantha",
        description:
          "Calm hillside residence overlooking the Shivapuri ridge. Combines local stone masonry with oiled timber louvers, a spacious kitchen terrace, rainwater harvesting, and mature orchard trees.",
        category: "home" as const,
        subtypeLabel: "Hillside Family Home",
        listingType: "sale" as const,
        price: "27800000.00",
        bookingFeeAmount: "100000.00",
        bedrooms: 4,
        bathrooms: 3,
        parkingSpaces: 2,
        builtAreaSqft: "2820.00",
        plotAreaValue: "8.0000",
        plotAreaUnit: "aana" as const,
        addressLine: "Taukhel Marg, Ward 3",
        locality: "Budhanilkantha",
        city: "Kathmandu",
        region: "Bagmati",
        postalCode: "44600",
        latitude: "27.781200",
        longitude: "85.362400",
        approve: true,
        titleVerified: true,
        featured: true,
        media: [
          {
            mediaType: "photo" as const,
            url: "/images/timber-residence.jpg",
            altText: "Timber and stone facade with mountain light",
            fileSizeBytes: 1033799,
            sortOrder: 0,
            isPrimary: true,
          },
          {
            mediaType: "photo" as const,
            url: "/images/featured-home.jpg",
            altText: "Garden elevation view of family home",
            fileSizeBytes: 929484,
            sortOrder: 1,
            isPrimary: false,
          },
        ],
      },
      {
        title: "Elevated Terraced Plot Near Bhaisepati Ridge",
        description:
          "East-facing residential land parcel on a quiet 20-foot pitched access road. Gently sloped topography ready for immediate construction with municipal water, fiber, and three-phase electricity at the boundary.",
        category: "land" as const,
        subtypeLabel: "Residential Plot",
        listingType: "sale" as const,
        price: "18400000.00",
        bookingFeeAmount: "75000.00",
        bedrooms: null,
        bathrooms: null,
        parkingSpaces: 0,
        builtAreaSqft: null,
        plotAreaValue: "8.0000",
        plotAreaUnit: "aana" as const,
        addressLine: "Nakhhu-Bhaisepati Link Road",
        locality: "Bhaisepati",
        city: "Lalitpur",
        region: "Bagmati",
        postalCode: "44700",
        latitude: "27.648700",
        longitude: "85.302900",
        approve: true,
        titleVerified: true,
        featured: true,
        media: [
          {
            mediaType: "photo" as const,
            url: "/images/land-parcel.jpg",
            altText: "Terraced residential plot with open ridge view",
            fileSizeBytes: 977162,
            sortOrder: 0,
            isPrimary: true,
          },
          {
            mediaType: "photo" as const,
            url: "/images/meadow-plot.jpg",
            altText: "Open meadow frontage and road access",
            fileSizeBytes: 1020427,
            sortOrder: 1,
            isPrimary: false,
          },
        ],
      },
      {
        title: "Minimalist Corner Apartment in Sanepa",
        description:
          "Fifth-floor sunlit corner apartment offering unobstructed valley views, acoustic double glazing, modern modular kitchen, elevator access with power backup, and one underground parking bay.",
        category: "apartment" as const,
        subtypeLabel: "Corner Flat",
        listingType: "rent" as const,
        rentInterval: "monthly" as const,
        price: "95000.00",
        bookingFeeAmount: "25000.00",
        bedrooms: 2,
        bathrooms: 2,
        parkingSpaces: 1,
        builtAreaSqft: "1420.00",
        plotAreaValue: null,
        plotAreaUnit: null,
        addressLine: "Sanepa Heights, Ward 2",
        locality: "Sanepa",
        city: "Lalitpur",
        region: "Bagmati",
        postalCode: "44700",
        latitude: "27.684500",
        longitude: "85.305200",
        approve: true,
        titleVerified: true,
        featured: false,
        media: [
          {
            mediaType: "photo" as const,
            url: "/images/apartment-interior.jpg",
            altText: "Warm minimalist apartment living and dining space",
            fileSizeBytes: 807173,
            sortOrder: 0,
            isPrimary: true,
          },
        ],
      },
      {
        title: "Open Meadow Parcel in Tokha Valley",
        description:
          "Peaceful agricultural-turned-residential parcel ideal for a farmhouse or weekend retreat. Direct gravel road access, clear survey boundaries, and unobstructed morning sun.",
        category: "land" as const,
        subtypeLabel: "Retreat Land",
        listingType: "sale" as const,
        price: "11200000.00",
        bookingFeeAmount: "50000.00",
        bedrooms: null,
        bathrooms: null,
        parkingSpaces: 0,
        builtAreaSqft: null,
        plotAreaValue: "1.0000",
        plotAreaUnit: "ropani" as const,
        addressLine: "Chandeshwori Access Way",
        locality: "Tokha",
        city: "Kathmandu",
        region: "Bagmati",
        postalCode: "44600",
        latitude: "27.768900",
        longitude: "85.327400",
        approve: true,
        titleVerified: false,
        featured: false,
        media: [
          {
            mediaType: "photo" as const,
            url: "/images/meadow-plot.jpg",
            altText: "Open meadow land parcel in Tokha valley",
            fileSizeBytes: 1020427,
            sortOrder: 0,
            isPrimary: true,
          },
        ],
      },
      {
        title: "Garden Bungalow in Lazimpat (Pending Review)",
        description:
          "Quiet boutique residence tucked behind embassy lane in Lazimpat with private lawn, servant quarters, and full masonry perimeter wall. Newly submitted listing awaiting admin moderation approval.",
        category: "home" as const,
        subtypeLabel: "Garden Bungalow",
        listingType: "sale" as const,
        price: "42000000.00",
        bookingFeeAmount: "200000.00",
        bedrooms: 5,
        bathrooms: 4,
        parkingSpaces: 3,
        builtAreaSqft: "3600.00",
        plotAreaValue: "9.5000",
        plotAreaUnit: "aana" as const,
        addressLine: "Shankhamul-Lazimpat Lane",
        locality: "Lazimpat",
        city: "Kathmandu",
        region: "Bagmati",
        postalCode: "44600",
        latitude: "27.721900",
        longitude: "85.318800",
        approve: false,
        titleVerified: false,
        featured: false,
        media: [
          {
            mediaType: "photo" as const,
            url: "/images/featured-home.jpg",
            altText: "Garden bungalow exterior view",
            fileSizeBytes: 929484,
            sortOrder: 0,
            isPrimary: true,
          },
        ],
      },
    ];

    const createdApprovedIds: string[] = [];

    for (const item of seedListings) {
      const created = await services.properties.createListing(sellerActor, {
        title: item.title,
        description: item.description,
        category: item.category,
        subtypeLabel: item.subtypeLabel,
        listingType: item.listingType,
        rentInterval: "rentInterval" in item ? item.rentInterval : null,
        currencyCode: "NPR",
        price: item.price,
        bookingFeeAmount: item.bookingFeeAmount,
        bedrooms: item.bedrooms,
        bathrooms: item.bathrooms,
        parkingSpaces: item.parkingSpaces,
        builtAreaSqft: item.builtAreaSqft,
        plotAreaValue: item.plotAreaValue,
        plotAreaUnit: item.plotAreaUnit,
        addressLine: item.addressLine,
        locality: item.locality,
        city: item.city,
        region: item.region,
        postalCode: item.postalCode,
        latitude: item.latitude,
        longitude: item.longitude,
        media: item.media,
      });
      propertiesCreated += 1;

      if (item.approve) {
        await services.admin.moderateListing(adminActor, created.property.id, {
          status: "approved",
        });
        if (item.titleVerified) {
          await services.admin.setListingTitleVerified(
            adminActor,
            created.property.id,
            true,
          );
        }
        if (item.featured) {
          await services.admin.setListingFeatured(
            adminActor,
            created.property.id,
            true,
          );
        }
        createdApprovedIds.push(created.property.id);
      }
    }

    // 5. Sample buyer/seller activity tied to newly seeded listings
    const primaryPropertyId = createdApprovedIds[0];
    const secondaryPropertyId = createdApprovedIds[1];
    const landPropertyId = createdApprovedIds[2];

    if (primaryPropertyId && secondaryPropertyId && landPropertyId) {
      await services.wishlists.add(buyerActor, secondaryPropertyId);
      await services.appointments.schedule(buyerActor, {
        propertyId: landPropertyId,
        requesterName: DEMO_ACCOUNTS.buyer.fullName,
        requesterContact: DEMO_ACCOUNTS.buyer.whatsappNumber,
        preferredDate: futureIsoDate(5),
        slotStart: "10:30",
        slotEnd: "11:30",
        note: "Would like to verify road frontage and boundary markers.",
      });
      await services.mortgage.saveAnalysis(buyerActor, {
        propertyId: primaryPropertyId,
        label: "Jhamsikhel Residence Estimate",
        currencyCode: "NPR",
        propertyPrice: "34500000.00",
        downPaymentMode: "percent",
        downPaymentValue: "25.00",
        annualInterestRate: "10.25",
        loanTenureYears: 20,
      });
      await services.escrow.createBookingReservation(buyerActor, {
        propertyId: primaryPropertyId,
        referenceCode: "BSR-DEMO-FEE-01",
      });
      sampleActivityCreated = true;
    }
  }

  // 6. Published market blog posts (only seed when table is empty)
  const [blogCountRow] = await dbClient
    .select({ count: sql<number>`count(*)::int` })
    .from(blogPosts);

  if ((blogCountRow?.count ?? 0) === 0) {
    const seedPosts = [
      {
        title: "Q4 Valley Residential Outlook: Demand Shifts Toward Quiet Suburbs",
        excerpt:
          "Buyers across Lalitpur and northern Kathmandu are prioritizing plot orientation, 20-foot road access, and verified title deeds over central density.",
        content:
          "Over the past quarter, verified transactions across Jhamsikhel, Bhaisepati, and Budhanilkantha have shown steady demand for low-rise courtyard homes and ready-to-build plots.\n\nFamilies are increasingly comparing total ownership costs—including road access, rainwater infrastructure, and realistic bank EMI schedules—before locking in a booking fee.\n\nBaseraa's escrow reservation model helps keep negotiations calm: buyers transfer only the designated booking fee while title documents are checked, and direct owner contact unlocks automatically after verification.",
        coverImageUrl: "/images/hero-residence.jpg",
        coverImageAlt: "Quiet sunlit courtyard home in Kathmandu Valley",
        category: "market_trends" as const,
        isFeatured: true,
        status: "published" as const,
      },
      {
        title: "First-Time Land Buyer Checklist: Road Access, Lalpurja & Survey Maps",
        excerpt:
          "A practical five-point guide for validating land area conversions across aana, ropani, and sqft before paying a reservation fee.",
        content:
          "Before transferring a booking fee on any residential plot, confirm the exact parcel number (kitta), road width on the official survey map, and whether ownership matches the seller's citizenship documents.\n\nRemember that Nepal's local units convert strictly: 1 ropani equals 16 aana (5,476 sqft), and 1 aana equals 342.25 sqft.\n\nRequesting a site-visit appointment first lets you inspect slope drainage and morning sunlight without financial commitment.",
        coverImageUrl: "/images/land-parcel.jpg",
        coverImageAlt: "Open residential land parcel with clear road frontage",
        category: "buyer_guides" as const,
        isFeatured: false,
        status: "published" as const,
      },
      {
        title: "Understanding Fixed vs. Floating Mortgage Rates in 2026",
        excerpt:
          "Compare monthly EMI sensitivity across 15, 20, and 25-year loan tenures and see how down payment ratios reshape total interest paid.",
        content:
          "Even a 1% shift in annual interest rate significantly affects long-term affordability on a 20-year residential loan.\n\nUse Baseraa's exact minor-unit mortgage analyzer to stress-test your down payment percentage against both base rates and +1.5% floating-rate scenarios.\n\nSaving multiple analyses to your buyer workspace lets you compare properties side-by-side before entering escrow.",
        coverImageUrl: "/images/apartment-interior.jpg",
        coverImageAlt: "Warm minimalist apartment interior",
        category: "financing" as const,
        isFeatured: false,
        status: "published" as const,
      },
    ];

    for (const post of seedPosts) {
      await services.blog.createPost(adminActor, post);
      blogPostsCreated += 1;
    }
  }

  return {
    usersCreated,
    propertiesCreated,
    blogPostsCreated,
    sampleActivityCreated,
  };
}

export async function seedIfEmpty(
  services: BaseraaServices,
  dbClient: DbClient,
): Promise<boolean> {
  const [countRow] = await dbClient
    .select({ count: sql<number>`count(*)::int` })
    .from(users)
    .where(isNull(users.deletedAt));

  if ((countRow?.count ?? 0) > 0) {
    return false;
  }

  await seedDemoData(services, dbClient);
  return true;
}

if (import.meta.main) {
  const { createServices } = await import("../services");
  const runtime = await initRuntimeDb({ autoMigrate: true });
  try {
    const services = createServices({ db: runtime.db });
    const result = await seedDemoData(services, runtime.db);
    console.log(
      `Seed complete (${runtime.mode}: ${runtime.location}) — users: +${result.usersCreated}, properties: +${result.propertiesCreated}, blog posts: +${result.blogPostsCreated}.`,
    );
    console.log("Demo accounts (password: Password123!):");
    console.log(`  Admin:  ${DEMO_ACCOUNTS.admin.email}`);
    console.log(`  Seller: ${DEMO_ACCOUNTS.seller.email}`);
    console.log(`  Buyer:  ${DEMO_ACCOUNTS.buyer.email}`);
  } finally {
    await runtime.close();
  }
}
