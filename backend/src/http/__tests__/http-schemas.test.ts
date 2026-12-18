import { describe, expect, it } from "bun:test";
import { Elysia, t, type Static } from "elysia";
import { TypeCompiler } from "elysia/type-system";
import type { Session } from "../../db/schema";
import { AreaUnitSchema, PropertyCategorySchema } from "../../db/typebox";
import type {
  AdminDashboardSummary,
  AppointmentWithProperty,
  BlogPostWithAuthor,
  EscrowReservationSummary,
  ModerationQueueItem,
  MortgageQuoteResult,
  PropertyDetailResult,
  PropertyListItem,
  PublicOwnerSummary,
  UserDashboardSummary,
  WishlistedPropertyItem,
} from "../../services";
import {
  AdminDashboardResponseSchema,
  AppointmentWithPropertySchema,
  BlogPostWithAuthorSchema,
  EscrowReservationSummarySchema,
  ModerationQueueItemSchema,
  MortgageQuoteResponseSchema,
  PropertyDetailResponseSchema,
  PropertyListItemSchema,
  PublicOwnerSummarySchema,
  SessionPublicSchema,
  UserDashboardResponseSchema,
  WishlistedPropertyItemSchema,
  toPublicSession,
  toSearchListingsFilter,
  type SessionPublic,
} from "../schemas";

type Expect<T extends true> = T;
type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;

// Compile-time assertions aligning HTTP TypeBox schemas with service layer return types
type _SessionPublicMatches = Expect<
  Equal<SessionPublic, Omit<Session, "tokenHash">>
>;
type _PublicOwnerSummaryMatches = Expect<
  Equal<Static<typeof PublicOwnerSummarySchema>, PublicOwnerSummary>
>;
type _PropertyListItemMatches = Expect<
  Equal<Static<typeof PropertyListItemSchema>, PropertyListItem>
>;
type _PropertyDetailMatches = Expect<
  Equal<Static<typeof PropertyDetailResponseSchema>, PropertyDetailResult>
>;
type _WishlistedItemMatches = Expect<
  Equal<Static<typeof WishlistedPropertyItemSchema>, WishlistedPropertyItem>
>;
type _AppointmentWithPropertyMatches = Expect<
  Equal<Static<typeof AppointmentWithPropertySchema>, AppointmentWithProperty>
>;
type _EscrowSummaryMatches = Expect<
  Equal<Static<typeof EscrowReservationSummarySchema>, EscrowReservationSummary>
>;
type _MortgageQuoteMatches = Expect<
  Equal<Static<typeof MortgageQuoteResponseSchema>, MortgageQuoteResult>
>;
type _BlogPostWithAuthorMatches = Expect<
  Equal<Static<typeof BlogPostWithAuthorSchema>, BlogPostWithAuthor>
>;
type _ModerationQueueItemMatches = Expect<
  Equal<Static<typeof ModerationQueueItemSchema>, ModerationQueueItem>
>;
type _UserDashboardMatches = Expect<
  Equal<Static<typeof UserDashboardResponseSchema>, UserDashboardSummary>
>;
type _AdminDashboardMatches = Expect<
  Equal<Static<typeof AdminDashboardResponseSchema>, AdminDashboardSummary>
>;

describe("HTTP TypeBox schemas & helpers", () => {
  it("strips tokenHash via toPublicSession and matches SessionPublicSchema", () => {
    const now = new Date("2026-12-18T08:00:00.000Z");
    const session: Session = {
      id: "01950123-4567-789a-bcde-f01234567890",
      userId: "01950123-4567-789a-bcde-f01234567891",
      tokenHash: "b".repeat(64),
      userAgent: "BaseraaTest/1.0",
      ipAddress: "127.0.0.1",
      expiresAt: new Date("2027-01-17T08:00:00.000Z"),
      revokedAt: null,
      createdAt: now,
    };

    const publicSession = toPublicSession(session);
    expect("tokenHash" in publicSession).toBe(false);
    expect(TypeCompiler.Compile(SessionPublicSchema).Check(publicSession)).toBe(
      true,
    );
  });

  it("validates MortgageQuoteResponseSchema for 0% interest and 50-year schedules", () => {
    const compiler = TypeCompiler.Compile(MortgageQuoteResponseSchema);
    expect(
      compiler.Check({
        currencyCode: "NPR",
        propertyPrice: "50000000.00",
        downPaymentMode: "amount",
        downPaymentValue: "0.00",
        downPaymentAmount: "0.00",
        downPaymentPercent: "0.00",
        loanPrincipal: "50000000.00",
        ltvPercent: "100.00",
        annualInterestRate: "0.00",
        loanTenureYears: 50,
        totalInstallments: 600,
        monthlyEmi: "83333.33",
        totalPayable: "50000000.00",
        totalInterest: "0.00",
        yearlySchedule: [
          {
            year: 1,
            principalPaid: "1000000.00",
            interestPaid: "0.00",
            endingBalance: "49000000.00",
          },
        ],
      }),
    ).toBe(true);
  });

  it("converts full map bounds in toSearchListingsFilter and rejects partial bounds", () => {
    expect(
      toSearchListingsFilter({
        city: undefined,
        minLat: "27.600000",
        maxLat: "27.800000",
        minLng: "85.200000",
        maxLng: "85.400000",
      } as Parameters<typeof toSearchListingsFilter>[0]),
    ).toEqual({
      mapBounds: {
        minLat: "27.600000",
        maxLat: "27.800000",
        minLng: "85.200000",
        maxLng: "85.400000",
      },
    });

    expect(() =>
      toSearchListingsFilter({
        minLat: "27.600000",
        maxLat: "27.800000",
      }),
    ).toThrow(/minLat, maxLat, minLng, and maxLng/);
  });

  it("does not auto-populate omitted required or optional UnionEnum fields in Elysia", async () => {
    const app = new Elysia()
      .post("/req", ({ body }) => body, {
        body: t.Object({ category: PropertyCategorySchema }),
      })
      .post("/opt", ({ body }) => body, {
        body: t.Object({
          category: t.Optional(PropertyCategorySchema),
          areaUnit: t.Optional(t.Nullable(AreaUnitSchema)),
        }),
      });

    const missingReq = await app.handle(
      new Request("http://localhost/req", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      }),
    );
    expect(missingReq.status).toBe(422);

    const omittedOpt = await app.handle(
      new Request("http://localhost/opt", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      }),
    );
    expect(omittedOpt.status).toBe(200);
    expect(await omittedOpt.json()).toEqual({});
  });
});
