import { and, asc, desc, eq, inArray, isNull, isNotNull, or, sql } from "drizzle-orm";
import {
  appointments,
  blogPosts,
  bookingReservations,
  properties,
  savedMortgageAnalyses,
  users,
  wishlists,
  type Appointment,
  type BookingReservation,
} from "../db/schema";
import {
  Errors,
  resolveServiceContext,
  type Actor,
  type ResolvedServiceContext,
  type ServiceContext,
} from "./shared";

export interface CurrencyVolume {
  currencyCode: string;
  totalAmount: string;
}

export interface UserDashboardSummary {
  buyer: {
    activeBookingsCount: number;
    impendingUltimatums: Array<{
      bookingId: string;
      referenceCode: string;
      propertyId: string;
      remainingAmount: string;
      currencyCode: string;
      ultimatumDeadlineAt: Date;
    }>;
    recentBookings: BookingReservation[];
    pendingAppointmentsCount: number;
    approvedAppointmentsCount: number;
    upcomingAppointments: Appointment[];
    wishlistCount: number;
    savedMortgageAnalysesCount: number;
  };
  seller: {
    listingsCounts: {
      total: number;
      pendingModeration: number;
      approved: number;
      rejected: number;
      available: number;
      reserved: number;
      sold: number;
      rented: number;
    };
    pendingIncomingAppointmentsCount: number;
    actionRequiredBookings: Array<{
      booking: BookingReservation;
      propertyTitle: string;
      action: "seller_decision" | "confirm_property_transfer";
    }>;
    completedDealsCount: number;
    completedVolumeByCurrency: CurrencyVolume[];
  };
}

export interface AdminDashboardSummary {
  users: {
    totalActive: number;
    regularUsers: number;
    admins: number;
    verifiedUsers: number;
  };
  properties: {
    totalActive: number;
    pendingModeration: number;
    approved: number;
    rejected: number;
    available: number;
    reserved: number;
    sold: number;
    rented: number;
  };
  appointments: {
    pending: number;
    approved: number;
    rejected: number;
    cancelled: number;
  };
  escrow: {
    pendingBookingFeeVerification: number;
    awaitingSellerDecision: number;
    awaitingFullPaymentSubmission: number;
    pendingFullPaymentVerification: number;
    awaitingSellerTransferConfirmation: number;
    awaitingPayoutRelease: number;
    refundableQueue: number;
    completedDeals: number;
    expiredDeals: number;
    heldEscrowVolumeByCurrency: CurrencyVolume[];
    releasedPayoutVolumeByCurrency: CurrencyVolume[];
  };
  blog: {
    published: number;
    draft: number;
  };
}

export class DashboardsService {
  private readonly ctx: ResolvedServiceContext;

  constructor(ctx?: ServiceContext) {
    this.ctx = resolveServiceContext(ctx);
  }

  /**
   * Returns a unified user dashboard containing both buyer activity and
   * seller (property owner) activity for the single `'user'` account.
   */
  async getUserDashboard(actor: Actor): Promise<UserDashboardSummary> {
    const now = this.ctx.clock();
    const todayIso = now.toISOString().slice(0, 10);

    // --- Buyer Facet ---
    const [buyerBookings, buyerAppointments, wishlistCountRow, mortgageCountRow] =
      await Promise.all([
        this.ctx.db
          .select()
          .from(bookingReservations)
          .where(eq(bookingReservations.buyerId, actor.id))
          .orderBy(desc(bookingReservations.createdAt)),
        this.ctx.db
          .select()
          .from(appointments)
          .where(eq(appointments.buyerId, actor.id))
          .orderBy(asc(appointments.preferredDate), asc(appointments.slotStart)),
        this.ctx.db
          .select({ count: sql<number>`count(*)::int` })
          .from(wishlists)
          .innerJoin(properties, eq(wishlists.propertyId, properties.id))
          .where(
            and(
              eq(wishlists.buyerId, actor.id),
              isNull(properties.deletedAt),
              eq(properties.moderationStatus, "approved"),
            ),
          ),
        this.ctx.db
          .select({ count: sql<number>`count(*)::int` })
          .from(savedMortgageAnalyses)
          .where(eq(savedMortgageAnalyses.buyerId, actor.id)),
      ]);

    const activeBuyerBookings = buyerBookings.filter(
      (b) => b.dealStatus === "active",
    );
    const impendingUltimatums = activeBuyerBookings
      .filter(
        (b) =>
          b.sellerStatus === "approved" &&
          b.ultimatumDeadlineAt !== null &&
          (b.fullPaymentStatus === null || b.fullPaymentStatus === "failed"),
      )
      .map((b) => ({
        bookingId: b.id,
        referenceCode: b.referenceCode,
        propertyId: b.propertyId,
        remainingAmount: b.remainingAmount,
        currencyCode: b.currencyCode,
        ultimatumDeadlineAt: b.ultimatumDeadlineAt!,
      }));

    const pendingAppointmentsCount = buyerAppointments.filter(
      (a) => a.status === "pending",
    ).length;
    const approvedAppointmentsCount = buyerAppointments.filter(
      (a) => a.status === "approved",
    ).length;
    const upcomingAppointments = buyerAppointments
      .filter(
        (a) =>
          (a.status === "pending" || a.status === "approved") &&
          a.preferredDate >= todayIso,
      )
      .slice(0, 5);

    // --- Seller Facet ---
    const ownedProperties = await this.ctx.db
      .select()
      .from(properties)
      .where(
        and(eq(properties.sellerId, actor.id), isNull(properties.deletedAt)),
      );

    const listingsCounts = {
      total: ownedProperties.length,
      pendingModeration: ownedProperties.filter(
        (p) => p.moderationStatus === "pending",
      ).length,
      approved: ownedProperties.filter(
        (p) => p.moderationStatus === "approved",
      ).length,
      rejected: ownedProperties.filter(
        (p) => p.moderationStatus === "rejected",
      ).length,
      available: ownedProperties.filter(
        (p) => p.availabilityStatus === "available",
      ).length,
      reserved: ownedProperties.filter(
        (p) => p.availabilityStatus === "reserved",
      ).length,
      sold: ownedProperties.filter((p) => p.availabilityStatus === "sold")
        .length,
      rented: ownedProperties.filter((p) => p.availabilityStatus === "rented")
        .length,
    };

    const ownedIds = ownedProperties.map((p) => p.id);
    const titleByPropertyId = new Map(
      ownedProperties.map((p) => [p.id, p.title]),
    );

    let pendingIncomingAppointmentsCount = 0;
    const actionRequiredBookings: UserDashboardSummary["seller"]["actionRequiredBookings"] =
      [];
    let completedDealsCount = 0;
    let completedVolumeByCurrency: CurrencyVolume[] = [];

    if (ownedIds.length > 0) {
      const [incomingPendingRow, sellerBookings, volumeRows] =
        await Promise.all([
          this.ctx.db
            .select({ count: sql<number>`count(*)::int` })
            .from(appointments)
            .where(
              and(
                inArray(appointments.propertyId, ownedIds),
                eq(appointments.status, "pending"),
              ),
            ),
          this.ctx.db
            .select()
            .from(bookingReservations)
            .where(inArray(bookingReservations.propertyId, ownedIds))
            .orderBy(desc(bookingReservations.createdAt)),
          this.ctx.db
            .select({
              currencyCode: bookingReservations.currencyCode,
              totalAmount: sql<string>`sum(${bookingReservations.totalPriceAmount})::numeric(15,2)::text`,
            })
            .from(bookingReservations)
            .where(
              and(
                inArray(bookingReservations.propertyId, ownedIds),
                eq(bookingReservations.dealStatus, "completed"),
              ),
            )
            .groupBy(bookingReservations.currencyCode),
        ]);

      pendingIncomingAppointmentsCount = incomingPendingRow[0]?.count ?? 0;
      completedVolumeByCurrency = volumeRows;

      for (const b of sellerBookings) {
        if (b.dealStatus === "completed") {
          completedDealsCount++;
        } else if (b.dealStatus === "active") {
          if (b.transferStatus === "verified" && b.sellerStatus === "pending") {
            actionRequiredBookings.push({
              booking: b,
              propertyTitle: titleByPropertyId.get(b.propertyId) ?? "",
              action: "seller_decision",
            });
          } else if (
            b.fullPaymentStatus === "verified" &&
            b.sellerTransferConfirmedAt === null
          ) {
            actionRequiredBookings.push({
              booking: b,
              propertyTitle: titleByPropertyId.get(b.propertyId) ?? "",
              action: "confirm_property_transfer",
            });
          }
        }
      }
    }

    return {
      buyer: {
        activeBookingsCount: activeBuyerBookings.length,
        impendingUltimatums,
        recentBookings: buyerBookings.slice(0, 5),
        pendingAppointmentsCount,
        approvedAppointmentsCount,
        upcomingAppointments,
        wishlistCount: wishlistCountRow[0]?.count ?? 0,
        savedMortgageAnalysesCount: mortgageCountRow[0]?.count ?? 0,
      },
      seller: {
        listingsCounts,
        pendingIncomingAppointmentsCount,
        actionRequiredBookings,
        completedDealsCount,
        completedVolumeByCurrency,
      },
    };
  }

  async getAdminDashboard(adminActor: Actor): Promise<AdminDashboardSummary> {
    if (adminActor.role !== "admin") {
      throw Errors.forbidden("Only admins can view the admin dashboard");
    }

    const [
      userCountsRow,
      propertyCountsRow,
      appointmentCountsRow,
      escrowCountsRow,
      heldFeeRows,
      heldFullRows,
      releasedRows,
      blogCountsRow,
    ] = await Promise.all([
      this.ctx.db
        .select({
          totalActive: sql<number>`count(*)::int`,
          regularUsers: sql<number>`count(*) FILTER (WHERE ${users.role} = 'user')::int`,
          admins: sql<number>`count(*) FILTER (WHERE ${users.role} = 'admin')::int`,
          verifiedUsers: sql<number>`count(*) FILTER (WHERE ${users.isVerified} = true)::int`,
        })
        .from(users)
        .where(isNull(users.deletedAt)),
      this.ctx.db
        .select({
          totalActive: sql<number>`count(*)::int`,
          pendingModeration: sql<number>`count(*) FILTER (WHERE ${properties.moderationStatus} = 'pending')::int`,
          approved: sql<number>`count(*) FILTER (WHERE ${properties.moderationStatus} = 'approved')::int`,
          rejected: sql<number>`count(*) FILTER (WHERE ${properties.moderationStatus} = 'rejected')::int`,
          available: sql<number>`count(*) FILTER (WHERE ${properties.availabilityStatus} = 'available')::int`,
          reserved: sql<number>`count(*) FILTER (WHERE ${properties.availabilityStatus} = 'reserved')::int`,
          sold: sql<number>`count(*) FILTER (WHERE ${properties.availabilityStatus} = 'sold')::int`,
          rented: sql<number>`count(*) FILTER (WHERE ${properties.availabilityStatus} = 'rented')::int`,
        })
        .from(properties)
        .where(isNull(properties.deletedAt)),
      this.ctx.db
        .select({
          pending: sql<number>`count(*) FILTER (WHERE ${appointments.status} = 'pending')::int`,
          approved: sql<number>`count(*) FILTER (WHERE ${appointments.status} = 'approved')::int`,
          rejected: sql<number>`count(*) FILTER (WHERE ${appointments.status} = 'rejected')::int`,
          cancelled: sql<number>`count(*) FILTER (WHERE ${appointments.status} = 'cancelled')::int`,
        })
        .from(appointments),
      this.ctx.db
        .select({
          pendingBookingFeeVerification: sql<number>`count(*) FILTER (WHERE ${bookingReservations.dealStatus} = 'active' AND ${bookingReservations.transferStatus} = 'pending')::int`,
          awaitingSellerDecision: sql<number>`count(*) FILTER (WHERE ${bookingReservations.dealStatus} = 'active' AND ${bookingReservations.transferStatus} = 'verified' AND ${bookingReservations.sellerStatus} = 'pending')::int`,
          awaitingFullPaymentSubmission: sql<number>`count(*) FILTER (WHERE ${bookingReservations.dealStatus} = 'active' AND ${bookingReservations.sellerStatus} = 'approved' AND (${bookingReservations.fullPaymentStatus} IS NULL OR ${bookingReservations.fullPaymentStatus} = 'failed'))::int`,
          pendingFullPaymentVerification: sql<number>`count(*) FILTER (WHERE ${bookingReservations.dealStatus} = 'active' AND ${bookingReservations.fullPaymentStatus} = 'pending')::int`,
          awaitingSellerTransferConfirmation: sql<number>`count(*) FILTER (WHERE ${bookingReservations.dealStatus} = 'active' AND ${bookingReservations.fullPaymentStatus} = 'verified' AND ${bookingReservations.sellerTransferConfirmedAt} IS NULL)::int`,
          awaitingPayoutRelease: sql<number>`count(*) FILTER (WHERE ${bookingReservations.dealStatus} = 'active' AND ${bookingReservations.sellerTransferConfirmedAt} IS NOT NULL AND ${bookingReservations.payoutReleasedAt} IS NULL)::int`,
          refundableQueue: sql<number>`count(*) FILTER (WHERE ${bookingReservations.dealStatus} IN ('rejected', 'expired', 'cancelled') AND (${bookingReservations.transferStatus} = 'verified' OR ${bookingReservations.fullPaymentStatus} = 'verified'))::int`,
          completedDeals: sql<number>`count(*) FILTER (WHERE ${bookingReservations.dealStatus} = 'completed')::int`,
          expiredDeals: sql<number>`count(*) FILTER (WHERE ${bookingReservations.dealStatus} = 'expired')::int`,
        })
        .from(bookingReservations),
      this.ctx.db
        .select({
          currencyCode: bookingReservations.currencyCode,
          totalAmount: sql<string>`coalesce(sum(${bookingReservations.feeAmount}), 0)::numeric(15,2)::text`,
        })
        .from(bookingReservations)
        .where(
          and(
            eq(bookingReservations.transferStatus, "verified"),
            or(
              eq(bookingReservations.dealStatus, "active"),
              inArray(bookingReservations.dealStatus, [
                "rejected",
                "expired",
                "cancelled",
              ]),
            ),
          ),
        )
        .groupBy(bookingReservations.currencyCode),
      this.ctx.db
        .select({
          currencyCode: bookingReservations.currencyCode,
          totalAmount: sql<string>`coalesce(sum(${bookingReservations.remainingAmount}), 0)::numeric(15,2)::text`,
        })
        .from(bookingReservations)
        .where(
          and(
            eq(bookingReservations.fullPaymentStatus, "verified"),
            eq(bookingReservations.dealStatus, "active"),
          ),
        )
        .groupBy(bookingReservations.currencyCode),
      this.ctx.db
        .select({
          currencyCode: bookingReservations.currencyCode,
          totalAmount: sql<string>`coalesce(sum(${bookingReservations.totalPriceAmount}), 0)::numeric(15,2)::text`,
        })
        .from(bookingReservations)
        .where(
          and(
            eq(bookingReservations.dealStatus, "completed"),
            isNotNull(bookingReservations.payoutReleasedAt),
          ),
        )
        .groupBy(bookingReservations.currencyCode),
      this.ctx.db
        .select({
          published: sql<number>`count(*) FILTER (WHERE ${blogPosts.status} = 'published')::int`,
          draft: sql<number>`count(*) FILTER (WHERE ${blogPosts.status} = 'draft')::int`,
        })
        .from(blogPosts),
    ]);

    // Merge heldFeeRows and heldFullRows per currency using bigint minor units
    const heldMap = new Map<string, bigint>();
    const addToMap = (rows: CurrencyVolume[]) => {
      for (const r of rows) {
        const [whole = "0", frac = "00"] = r.totalAmount.split(".");
        const minor = BigInt(whole) * 100n + BigInt(frac.padEnd(2, "0"));
        heldMap.set(r.currencyCode, (heldMap.get(r.currencyCode) ?? 0n) + minor);
      }
    };
    addToMap(heldFeeRows);
    addToMap(heldFullRows);

    const heldEscrowVolumeByCurrency: CurrencyVolume[] = [...heldMap.entries()].map(
      ([currencyCode, minor]) => ({
        currencyCode,
        totalAmount: `${(minor / 100n).toString()}.${(minor % 100n).toString().padStart(2, "0")}`,
      }),
    );

    return {
      users: userCountsRow[0] ?? {
        totalActive: 0,
        regularUsers: 0,
        admins: 0,
        verifiedUsers: 0,
      },
      properties: propertyCountsRow[0] ?? {
        totalActive: 0,
        pendingModeration: 0,
        approved: 0,
        rejected: 0,
        available: 0,
        reserved: 0,
        sold: 0,
        rented: 0,
      },
      appointments: appointmentCountsRow[0] ?? {
        pending: 0,
        approved: 0,
        rejected: 0,
        cancelled: 0,
      },
      escrow: {
        ...(escrowCountsRow[0] ?? {
          pendingBookingFeeVerification: 0,
          awaitingSellerDecision: 0,
          awaitingFullPaymentSubmission: 0,
          pendingFullPaymentVerification: 0,
          awaitingSellerTransferConfirmation: 0,
          awaitingPayoutRelease: 0,
          refundableQueue: 0,
          completedDeals: 0,
          expiredDeals: 0,
        }),
        heldEscrowVolumeByCurrency,
        releasedPayoutVolumeByCurrency: releasedRows,
      },
      blog: blogCountsRow[0] ?? { published: 0, draft: 0 },
    };
  }
}

export function createDashboardsService(
  ctx?: ServiceContext,
): DashboardsService {
  return new DashboardsService(ctx);
}
