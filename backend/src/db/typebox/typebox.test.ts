import { describe, expect, it } from "bun:test";
import { Elysia, type Static } from "elysia";
import { TypeCompiler } from "elysia/type-system";
import type {
  Appointment,
  BlogPost,
  BookingReservation,
  NewAppointment,
  NewBlogPost,
  NewBookingReservation,
  NewPasswordResetToken,
  NewProperty,
  NewPropertyMedia,
  NewSavedMortgageAnalysis,
  NewSession,
  NewUser,
  NewWishlist,
  PasswordResetToken,
  Property,
  PropertyMedia,
  SavedMortgageAnalysis,
  Session,
  User,
  Wishlist,
} from "../schema";
import {
  appointmentStatusValues,
  areaUnitValues,
  availabilityStatusValues,
  blogCategoryValues,
  blogStatusValues,
  downPaymentModeValues,
  escrowDealStatusValues,
  escrowTransferStatusValues,
  listingTypeValues,
  mediaTypeValues,
  moderationStatusValues,
  propertyCategoryValues,
  rentIntervalValues,
  sellerDecisionStatusValues,
  userRoleValues,
} from "../schema/enums";
import {
  AppointmentInsertSchema,
  AppointmentSelectSchema,
  AppointmentStatusSchema,
  AppointmentUpdateSchema,
  AreaUnitSchema,
  AvailabilityStatusSchema,
  BlogCategorySchema,
  BlogPostInsertSchema,
  BlogPostSelectSchema,
  BlogPostUpdateSchema,
  BlogStatusSchema,
  BookingReservationInsertSchema,
  BookingReservationSelectSchema,
  BookingReservationUpdateSchema,
  DownPaymentModeSchema,
  EscrowDealStatusSchema,
  EscrowTransferStatusSchema,
  ListingTypeSchema,
  MediaTypeSchema,
  ModerationStatusSchema,
  PasswordResetTokenInsertSchema,
  PasswordResetTokenSelectSchema,
  PasswordResetTokenUpdateSchema,
  PropertyCategorySchema,
  PropertyInsertSchema,
  PropertyMediaInsertSchema,
  PropertyMediaSelectSchema,
  PropertyMediaUpdateSchema,
  PropertySelectSchema,
  PropertyUpdateSchema,
  RentIntervalSchema,
  SavedMortgageAnalysisInsertSchema,
  SavedMortgageAnalysisSelectSchema,
  SavedMortgageAnalysisUpdateSchema,
  SellerDecisionStatusSchema,
  SessionInsertSchema,
  SessionSelectSchema,
  SessionUpdateSchema,
  UserInsertSchema,
  UserPublicSchema,
  UserRoleSchema,
  UserSelectSchema,
  UserUpdateSchema,
  WishlistInsertSchema,
  WishlistKeySchema,
  WishlistSelectSchema,
  dbTypeboxModels,
  type AppointmentInsert,
  type AppointmentSelect,
  type BlogPostInsert,
  type BlogPostSelect,
  type BookingReservationInsert,
  type BookingReservationSelect,
  type PasswordResetTokenInsert,
  type PasswordResetTokenSelect,
  type PropertyInsert,
  type PropertyMediaInsert,
  type PropertyMediaSelect,
  type PropertySelect,
  type SavedMortgageAnalysisInsert,
  type SavedMortgageAnalysisSelect,
  type SessionInsert,
  type SessionSelect,
  type UserInsert,
  type UserPublic,
  type UserSelect,
  type WishlistInsert,
  type WishlistSelect,
} from "./index";

// Compile-time mutual assignability assertions between Drizzle types and TypeBox Static types
type Expect<T extends true> = T;
type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;

type _UserSelectMatches = Expect<Equal<UserSelect, User>>;
type _UserInsertMatches = Expect<Equal<UserInsert, NewUser>>;
type _UserPublicMatches = Expect<
  Equal<UserPublic, Omit<User, "passwordHash">>
>;
type _SessionSelectMatches = Expect<Equal<SessionSelect, Session>>;
type _SessionInsertMatches = Expect<Equal<SessionInsert, NewSession>>;
type _PwdResetSelectMatches = Expect<
  Equal<PasswordResetTokenSelect, PasswordResetToken>
>;
type _PwdResetInsertMatches = Expect<
  Equal<PasswordResetTokenInsert, NewPasswordResetToken>
>;
type _PropertySelectMatches = Expect<Equal<PropertySelect, Property>>;
type _PropertyInsertMatches = Expect<Equal<PropertyInsert, NewProperty>>;
type _PropertyMediaSelectMatches = Expect<
  Equal<PropertyMediaSelect, PropertyMedia>
>;
type _PropertyMediaInsertMatches = Expect<
  Equal<PropertyMediaInsert, NewPropertyMedia>
>;
type _WishlistSelectMatches = Expect<Equal<WishlistSelect, Wishlist>>;
type _WishlistInsertMatches = Expect<Equal<WishlistInsert, NewWishlist>>;
type _AppointmentSelectMatches = Expect<Equal<AppointmentSelect, Appointment>>;
type _AppointmentInsertMatches = Expect<
  Equal<AppointmentInsert, NewAppointment>
>;
type _BookingSelectMatches = Expect<
  Equal<BookingReservationSelect, BookingReservation>
>;
type _BookingInsertMatches = Expect<
  Equal<BookingReservationInsert, NewBookingReservation>
>;
type _MortgageSelectMatches = Expect<
  Equal<SavedMortgageAnalysisSelect, SavedMortgageAnalysis>
>;
type _MortgageInsertMatches = Expect<
  Equal<SavedMortgageAnalysisInsert, NewSavedMortgageAnalysis>
>;
type _BlogSelectMatches = Expect<Equal<BlogPostSelect, BlogPost>>;
type _BlogInsertMatches = Expect<Equal<BlogPostInsert, NewBlogPost>>;

// Also verify Static<typeof Schema> matches typeof Schema.static
type _StaticPropCheck = Expect<
  Equal<Static<typeof UserSelectSchema>, typeof UserSelectSchema.static>
>;

const UUID_1 = "01950123-4567-789a-bcde-f01234567890";
const UUID_2 = "01950123-4567-789a-bcde-f01234567891";
const UUID_3 = "01950123-4567-789a-bcde-f01234567892";
const HASH_64 = "a".repeat(64);
const NOW = new Date("2026-12-17T08:00:00.000Z");

describe("db typebox enums (t.UnionEnum)", () => {
  const enumCases = [
    ["UserRoleSchema", UserRoleSchema, userRoleValues],
    ["PropertyCategorySchema", PropertyCategorySchema, propertyCategoryValues],
    ["ListingTypeSchema", ListingTypeSchema, listingTypeValues],
    ["RentIntervalSchema", RentIntervalSchema, rentIntervalValues],
    ["AreaUnitSchema", AreaUnitSchema, areaUnitValues],
    ["ModerationStatusSchema", ModerationStatusSchema, moderationStatusValues],
    [
      "AvailabilityStatusSchema",
      AvailabilityStatusSchema,
      availabilityStatusValues,
    ],
    ["MediaTypeSchema", MediaTypeSchema, mediaTypeValues],
    [
      "AppointmentStatusSchema",
      AppointmentStatusSchema,
      appointmentStatusValues,
    ],
    [
      "EscrowDealStatusSchema",
      EscrowDealStatusSchema,
      escrowDealStatusValues,
    ],
    [
      "EscrowTransferStatusSchema",
      EscrowTransferStatusSchema,
      escrowTransferStatusValues,
    ],
    [
      "SellerDecisionStatusSchema",
      SellerDecisionStatusSchema,
      sellerDecisionStatusValues,
    ],
    ["DownPaymentModeSchema", DownPaymentModeSchema, downPaymentModeValues],
    ["BlogCategorySchema", BlogCategorySchema, blogCategoryValues],
    ["BlogStatusSchema", BlogStatusSchema, blogStatusValues],
  ] as const;

  it("uses Elysia UnionEnum with the readonly pgEnum values and validates members", () => {
    const kindSymbol = Symbol.for("TypeBox.Kind");
    for (const [, schema, values] of enumCases) {
      expect((schema as unknown as Record<symbol, unknown>)[kindSymbol]).toBe(
        "UnionEnum",
      );
      expect(schema.enum).toBe(values);
      expect(schema.default).toBeUndefined();
      const compiled = TypeCompiler.Compile(schema);
      for (const val of values) {
        expect(compiled.Check(val)).toBe(true);
      }
      expect(compiled.Check("__invalid__")).toBe(false);
      expect(compiled.Check(123)).toBe(false);
      expect(compiled.Check(null)).toBe(false);
    }
  });
});

describe("users, sessions, passwordResetTokens schemas", () => {
  it("validates UserSelect, UserInsert, UserUpdate, and UserPublic", () => {
    const validRow: UserSelect = {
      id: UUID_1,
      accountCode: "BSR-ACC-1001",
      role: "user",
      fullName: "Aarav Sharma",
      email: "aarav@example.com",
      passwordHash: "$argon2id$v=19$m=65536,t=3,p=4$hash",
      whatsappNumber: "+9779800000000",
      isVerified: false,
      createdAt: NOW,
      updatedAt: NOW,
      deletedAt: null,
    };

    expect(TypeCompiler.Compile(UserSelectSchema).Check(validRow)).toBe(true);

    const insertCompiler = TypeCompiler.Compile(UserInsertSchema);
    expect(
      insertCompiler.Check({
        accountCode: "BSR-ACC-0001",
        role: "user",
        fullName: "Sita Thapa",
        email: "sita@example.com",
        passwordHash: "hashed",
      }),
    ).toBe(true);
    expect(
      insertCompiler.Check({
        accountCode: "BSR-ADM-0001",
        role: "admin",
        fullName: "Admin User",
        email: "admin@example.com",
        passwordHash: "hashed",
      }),
    ).toBe(true);
    expect(
      insertCompiler.Check({
        accountCode: "INVALID-CODE",
        role: "user",
        fullName: "Sita Thapa",
        email: "sita@example.com",
        passwordHash: "hashed",
      }),
    ).toBe(false);
    expect(
      insertCompiler.Check({
        accountCode: "BSR-ACC-0001",
        role: "user",
        fullName: "Sita Thapa",
        email: "sita@example.com",
        passwordHash: "hashed",
        whatsappNumber: "9800000000",
      }),
    ).toBe(false);
    expect(
      insertCompiler.Check({
        accountCode: "BSR-ACC-0001",
        role: "user",
        fullName: "Sita Thapa",
        email: "not-an-email",
        passwordHash: "hashed",
      }),
    ).toBe(false);
    // Rejects uppercase email (ck_users_email_lower)
    expect(
      insertCompiler.Check({
        accountCode: "BSR-ACC-0001",
        role: "user",
        fullName: "Sita Thapa",
        email: "Sita@Example.com",
        passwordHash: "hashed",
      }),
    ).toBe(false);

    const updateCompiler = TypeCompiler.Compile(UserUpdateSchema);
    expect(updateCompiler.Check({ isVerified: true })).toBe(true);
    expect(updateCompiler.Check({})).toBe(true);

    expect("passwordHash" in UserPublicSchema.properties).toBe(false);
    const { passwordHash: _omit, ...publicRow } = validRow;
    expect(TypeCompiler.Compile(UserPublicSchema).Check(publicRow)).toBe(true);
  });

  it("validates Session and PasswordResetToken schemas", () => {
    const sessionCompiler = TypeCompiler.Compile(SessionInsertSchema);
    expect(
      sessionCompiler.Check({
        userId: UUID_1,
        tokenHash: HASH_64,
        expiresAt: NOW,
        ipAddress: "::1",
        userAgent: "BunTest/1.0",
      }),
    ).toBe(true);
    expect(
      sessionCompiler.Check({
        userId: UUID_1,
        tokenHash: "short",
        expiresAt: NOW,
      }),
    ).toBe(false);
    expect(
      sessionCompiler.Check({
        userId: UUID_1,
        tokenHash: HASH_64,
        expiresAt: NOW,
        ipAddress: "999.999.999.999",
      }),
    ).toBe(false);

    const resetCompiler = TypeCompiler.Compile(PasswordResetTokenSelectSchema);
    expect(
      resetCompiler.Check({
        id: UUID_1,
        userId: UUID_2,
        tokenHash: HASH_64,
        expiresAt: NOW,
        usedAt: null,
        createdAt: NOW,
      }),
    ).toBe(true);
  });
});

describe("properties, propertyMedia, wishlists schemas", () => {
  it("validates PropertySelect, PropertyInsert, and numeric/enum bounds", () => {
    const selectCompiler = TypeCompiler.Compile(PropertySelectSchema);
    const row: PropertySelect = {
      id: UUID_1,
      listingCode: "BSR-LST-1042",
      slug: "courtyard-home-lalitpur",
      sellerId: UUID_2,
      moderatedBy: UUID_3,
      title: "Courtyard Home in Lalitpur",
      description: "Sunlit courtyard residence with brick facade.",
      category: "home",
      subtypeLabel: "Detached Courtyard Home",
      listingType: "sale",
      rentInterval: null,
      currencyCode: "NPR",
      price: "42500000.00",
      bookingFeeAmount: "50000.00",
      bedrooms: 4,
      bathrooms: 3,
      parkingSpaces: 2,
      builtAreaSqft: "2850.50",
      plotAreaValue: "6.5000",
      plotAreaUnit: "aana",
      plotAreaSqft: "2224.63",
      addressLine: "Jhamsikhel Marg 12",
      locality: "Jhamsikhel",
      city: "Lalitpur",
      region: "Bagmati",
      postalCode: "44700",
      latitude: "27.679800",
      longitude: "-85.312500",
      isTitleVerified: true,
      isFeatured: false,
      moderationStatus: "approved",
      availabilityStatus: "available",
      moderatedAt: NOW,
      createdAt: NOW,
      updatedAt: NOW,
      deletedAt: null,
    };
    expect(selectCompiler.Check(row)).toBe(true);

    const insertCompiler = TypeCompiler.Compile(PropertyInsertSchema);
    expect(
      insertCompiler.Check({
        listingCode: "BSR-LST-1043",
        slug: "plot-bhaktapur",
        sellerId: UUID_2,
        title: "Corner Plot in Bhaktapur",
        description: "Flat residential plot.",
        category: "land",
        listingType: "sale",
        price: "15000000",
        bookingFeeAmount: "25000.00",
        addressLine: "Suryabinayak Road",
        locality: "Suryabinayak",
        city: "Bhaktapur",
        latitude: "27.658800",
        longitude: "85.427800",
      }),
    ).toBe(true);

    // Rejects invalid currency, negative rooms, overflowing numeric, non-positive price/area, out-of-range coords
    expect(selectCompiler.Check({ ...row, currencyCode: "npr" })).toBe(false);
    expect(selectCompiler.Check({ ...row, bedrooms: -1 })).toBe(false);
    expect(
      selectCompiler.Check({ ...row, price: "99999999999999.00" }),
    ).toBe(false);
    expect(selectCompiler.Check({ ...row, price: "0.00" })).toBe(false);
    expect(selectCompiler.Check({ ...row, builtAreaSqft: "0.00" })).toBe(false);
    expect(selectCompiler.Check({ ...row, plotAreaValue: "0.0000" })).toBe(false);
    expect(selectCompiler.Check({ ...row, plotAreaSqft: "0" })).toBe(false);
    expect(selectCompiler.Check({ ...row, latitude: "90.000001" })).toBe(false);
    expect(selectCompiler.Check({ ...row, latitude: "-90.000001" })).toBe(false);
    expect(selectCompiler.Check({ ...row, longitude: "180.000001" })).toBe(false);
    expect(selectCompiler.Check({ ...row, longitude: "-180.000001" })).toBe(false);
    expect(selectCompiler.Check({ ...row, latitude: "-90.000000", longitude: "180.000000" })).toBe(true);
  });

  it("validates PropertyMedia and Wishlist schemas", () => {
    const mediaCompiler = TypeCompiler.Compile(PropertyMediaInsertSchema);
    expect(
      mediaCompiler.Check({
        propertyId: UUID_1,
        mediaType: "photo",
        url: "https://cdn.baseraa.test/img1.webp",
        fileSizeBytes: 204800,
      }),
    ).toBe(true);
    expect(
      mediaCompiler.Check({
        propertyId: UUID_1,
        mediaType: "photo",
        url: "/uploads/local.webp",
        fileSizeBytes: 0,
      }),
    ).toBe(false);

    const wishlistCompiler = TypeCompiler.Compile(WishlistInsertSchema);
    expect(
      wishlistCompiler.Check({ buyerId: UUID_1, propertyId: UUID_2 }),
    ).toBe(true);
    expect(
      TypeCompiler.Compile(WishlistKeySchema).Check({
        buyerId: UUID_1,
        propertyId: UUID_2,
      }),
    ).toBe(true);
  });
});

describe("appointments, bookingReservations, savedMortgageAnalyses, blogPosts schemas", () => {
  it("validates Appointment date & time formats", () => {
    const compiler = TypeCompiler.Compile(AppointmentInsertSchema);
    expect(
      compiler.Check({
        propertyId: UUID_1,
        buyerId: UUID_2,
        requesterName: "Bikash Rai",
        requesterContact: "+9779812345678",
        preferredDate: "2026-12-20",
        slotStart: "10:00:00",
        slotEnd: "11:00",
      }),
    ).toBe(true);
    expect(
      compiler.Check({
        propertyId: UUID_1,
        buyerId: UUID_2,
        requesterName: "Bikash Rai",
        requesterContact: "+9779812345678",
        preferredDate: "2026-13-01",
        slotStart: "10:00",
        slotEnd: "11:00",
      }),
    ).toBe(false);
    expect(
      compiler.Check({
        propertyId: UUID_1,
        buyerId: UUID_2,
        requesterName: "Bikash Rai",
        requesterContact: "+9779812345678",
        preferredDate: "20/12/2026",
        slotStart: "10:00",
        slotEnd: "11:00",
      }),
    ).toBe(false);
    expect(
      compiler.Check({
        propertyId: UUID_1,
        buyerId: UUID_2,
        requesterName: "Bikash Rai",
        requesterContact: "+9779812345678",
        preferredDate: "2026-12-20",
        slotStart: "25:00",
        slotEnd: "11:00",
      }),
    ).toBe(false);
    // Calendar-invalid dates (leap year & month lengths)
    expect(
      compiler.Check({
        propertyId: UUID_1,
        buyerId: UUID_2,
        requesterName: "Bikash Rai",
        requesterContact: "+9779812345678",
        preferredDate: "2026-02-30",
        slotStart: "10:00",
        slotEnd: "11:00",
      }),
    ).toBe(false);
    expect(
      compiler.Check({
        propertyId: UUID_1,
        buyerId: UUID_2,
        requesterName: "Bikash Rai",
        requesterContact: "+9779812345678",
        preferredDate: "2025-02-29",
        slotStart: "10:00",
        slotEnd: "11:00",
      }),
    ).toBe(false);
    expect(
      compiler.Check({
        propertyId: UUID_1,
        buyerId: UUID_2,
        requesterName: "Bikash Rai",
        requesterContact: "+9779812345678",
        preferredDate: "2026-04-31",
        slotStart: "10:00",
        slotEnd: "11:00",
      }),
    ).toBe(false);
    expect(
      compiler.Check({
        propertyId: UUID_1,
        buyerId: UUID_2,
        requesterName: "Bikash Rai",
        requesterContact: "+9779812345678",
        preferredDate: "2024-02-29",
        slotStart: "10:00",
        slotEnd: "11:00",
      }),
    ).toBe(true);
  });

  it("validates BookingReservation, SavedMortgageAnalysis, and BlogPost", () => {
    const bookingCompiler = TypeCompiler.Compile(BookingReservationInsertSchema);
    expect(
      bookingCompiler.Check({
        referenceCode: "BSR-TXN-2026-0001",
        propertyId: UUID_1,
        buyerId: UUID_2,
        currencyCode: "NPR",
        totalPriceAmount: "42500000.00",
        feeAmount: "50000.00",
        remainingAmount: "42450000.00",
      }),
    ).toBe(true);
    expect(
      bookingCompiler.Check({
        referenceCode: "BSR-TXN-2026-0001",
        propertyId: UUID_1,
        buyerId: UUID_2,
        currencyCode: "NPR",
        totalPriceAmount: "42500000.00",
        feeAmount: "0.00",
        remainingAmount: "42500000.00",
      }),
    ).toBe(false);

    const mortgageCompiler = TypeCompiler.Compile(
      SavedMortgageAnalysisInsertSchema,
    );
    expect(
      mortgageCompiler.Check({
        buyerId: UUID_1,
        propertyPrice: "25000000.00",
        downPaymentValue: "20.00",
        annualInterestRate: "10.50",
        loanTenureYears: 20,
      }),
    ).toBe(true);
    expect(
      mortgageCompiler.Check({
        buyerId: UUID_1,
        propertyPrice: "0.00",
        downPaymentValue: "20.00",
        annualInterestRate: "10.50",
        loanTenureYears: 20,
      }),
    ).toBe(false);
    expect(
      mortgageCompiler.Check({
        buyerId: UUID_1,
        propertyPrice: "25000000.00",
        downPaymentValue: "20.00",
        annualInterestRate: "100.01",
        loanTenureYears: 20,
      }),
    ).toBe(false);
    expect(
      mortgageCompiler.Check({
        buyerId: UUID_1,
        propertyPrice: "25000000.00",
        downPaymentValue: "20.00",
        annualInterestRate: "100.00",
        loanTenureYears: 20,
      }),
    ).toBe(true);
    expect(
      mortgageCompiler.Check({
        buyerId: UUID_1,
        propertyPrice: "25000000.00",
        downPaymentValue: "20.00",
        annualInterestRate: "10.50",
        loanTenureYears: 51,
      }),
    ).toBe(false);

    const blogCompiler = TypeCompiler.Compile(BlogPostInsertSchema);
    expect(
      blogCompiler.Check({
        authorId: UUID_1,
        slug: "kathmandu-valley-land-guide",
        title: "Kathmandu Valley Land Buying Guide",
        excerpt: "Key legal and ropani-to-sqft checks.",
        content: "Full article body...",
        category: "buyer_guides",
        readTimeMinutes: 6,
      }),
    ).toBe(true);
    expect(
      blogCompiler.Check({
        authorId: UUID_1,
        slug: "kathmandu-valley-land-guide",
        title: "Kathmandu Valley Land Buying Guide",
        excerpt: "Key legal and ropani-to-sqft checks.",
        content: "Full article body...",
        category: "buyer_guides",
        readTimeMinutes: 0,
      }),
    ).toBe(false);
  });
});

describe("Elysia integration with dbTypeboxModels", () => {
  it("validates HTTP request bodies and decodes Date fields via Elysia", async () => {
    const app = new Elysia()
      .model(dbTypeboxModels)
      .post(
        "/users",
        ({ body }) => ({
          role: body.role,
          email: body.email,
        }),
        { body: "UserInsert" },
      )
      .post(
        "/sessions",
        ({ body }) => ({
          isDate: body.expiresAt instanceof Date,
          iso: body.expiresAt.toISOString(),
        }),
        { body: SessionInsertSchema },
      );

    const okUser = await app.handle(
      new Request("http://localhost/users", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          accountCode: "BSR-ACC-1001",
          role: "user",
          fullName: "Maya Gurung",
          email: "maya@example.com",
          passwordHash: "argon2id-hash",
        }),
      }),
    );
    expect(okUser.status).toBe(200);
    expect(await okUser.json()).toEqual({
      role: "user",
      email: "maya@example.com",
    });

    const badUser = await app.handle(
      new Request("http://localhost/users", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          accountCode: "BSR-ACC-1001",
          role: "superadmin",
          fullName: "Maya Gurung",
          email: "maya@example.com",
          passwordHash: "argon2id-hash",
        }),
      }),
    );
    expect(badUser.status).toBe(422);

    const okSession = await app.handle(
      new Request("http://localhost/sessions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          userId: UUID_1,
          tokenHash: HASH_64,
          expiresAt: "2026-12-31T23:59:59.000Z",
        }),
      }),
    );
    expect(okSession.status).toBe(200);
    expect(await okSession.json()).toEqual({
      isDate: true,
      iso: "2026-12-31T23:59:59.000Z",
    });

    const patchUserApp = new Elysia().patch(
      "/users/:id",
      ({ body }) => ({
        deletedIsNull: body.deletedAt === null,
        deletedIsDate: body.deletedAt instanceof Date,
      }),
      { body: UserUpdateSchema },
    );

    const patchNull = await patchUserApp.handle(
      new Request(`http://localhost/users/${UUID_1}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ deletedAt: null }),
      }),
    );
    expect(patchNull.status).toBe(200);
    expect(await patchNull.json()).toEqual({
      deletedIsNull: true,
      deletedIsDate: false,
    });

    const patchDate = await patchUserApp.handle(
      new Request(`http://localhost/users/${UUID_1}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ deletedAt: "2026-12-17T10:00:00.000Z" }),
      }),
    );
    expect(patchDate.status).toBe(200);
    expect(await patchDate.json()).toEqual({
      deletedIsNull: false,
      deletedIsDate: true,
    });

    // Response schema validation/serialization and integer bounds decode in Elysia
    const responseApp = new Elysia()
      .get(
        "/users/public",
        () => ({
          id: UUID_1,
          accountCode: "BSR-ACC-1001",
          role: "user" as const,
          fullName: "Aarav Sharma",
          email: "aarav@example.com",
          whatsappNumber: null,
          isVerified: false,
          createdAt: NOW,
          updatedAt: NOW,
          deletedAt: null,
        }),
        { response: UserPublicSchema },
      )
      .post("/mortgages", ({ body }) => body, {
        body: SavedMortgageAnalysisInsertSchema,
      });

    const publicResp = await responseApp.handle(
      new Request("http://localhost/users/public"),
    );
    expect(publicResp.status).toBe(200);
    const publicJson = (await publicResp.json()) as Record<string, unknown>;
    expect(publicJson.createdAt).toBe(NOW.toISOString());
    expect(publicJson.deletedAt).toBeNull();

    const badTenure = await responseApp.handle(
      new Request("http://localhost/mortgages", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          buyerId: UUID_1,
          propertyPrice: "25000000.00",
          downPaymentValue: "20.00",
          annualInterestRate: "10.50",
          loanTenureYears: "51",
        }),
      }),
    );
    expect(badTenure.status).toBe(422);
  });

  it("exposes all Update schemas without immutable keys", () => {
    expect("id" in SessionUpdateSchema.properties).toBe(false);
    expect("userId" in SessionUpdateSchema.properties).toBe(false);
    expect("id" in PasswordResetTokenUpdateSchema.properties).toBe(false);
    expect("id" in PropertyUpdateSchema.properties).toBe(false);
    expect("sellerId" in PropertyUpdateSchema.properties).toBe(false);
    expect("id" in PropertyMediaUpdateSchema.properties).toBe(false);
    expect("propertyId" in PropertyMediaUpdateSchema.properties).toBe(false);
    expect("id" in AppointmentUpdateSchema.properties).toBe(false);
    expect("id" in BookingReservationUpdateSchema.properties).toBe(false);
    expect("id" in SavedMortgageAnalysisUpdateSchema.properties).toBe(false);
    expect("id" in BlogPostUpdateSchema.properties).toBe(false);
    expect("authorId" in BlogPostUpdateSchema.properties).toBe(false);

    expect(TypeCompiler.Compile(PropertyUpdateSchema).Check({ price: "50000000.00" })).toBe(true);
    expect(TypeCompiler.Compile(AppointmentUpdateSchema).Check({ status: "approved" })).toBe(true);
    expect(TypeCompiler.Compile(BookingReservationUpdateSchema).Check({ transferStatus: "verified" })).toBe(true);
    expect(TypeCompiler.Compile(SavedMortgageAnalysisUpdateSchema).Check({ loanTenureYears: 15 })).toBe(true);
    expect(TypeCompiler.Compile(BlogPostUpdateSchema).Check({ status: "published" })).toBe(true);
    expect(TypeCompiler.Compile(PropertyMediaUpdateSchema).Check({ isPrimary: true })).toBe(true);
  });
});
