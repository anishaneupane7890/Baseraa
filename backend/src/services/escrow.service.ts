import {
  and,
  desc,
  eq,
  inArray,
  isNull,
  lt,
  ne,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { t, type Static } from "elysia";
import {
  appointments,
  bookingReservations,
  properties,
  users,
  type BookingReservation,
  type Property,
} from "../db/schema";
import {
  EscrowDealStatusSchema,
  EscrowTransferStatusSchema,
  SellerDecisionStatusSchema,
  UuidSchema,
  varcharSchema,
} from "../db/typebox";
import {
  Errors,
  buildPaginatedResult,
  compareMoney,
  generateBookingReference,
  getPgConstraintName,
  isPgErrorCode,
  normalizePagination,
  resolveServiceContext,
  subtractMoney,
  validateSchema,
  type Actor,
  type PaginatedResult,
  type ResolvedServiceContext,
  type ServiceContext,
} from "./shared";

export const CreateBookingInputSchema = t.Object({
  propertyId: UuidSchema,
  referenceCode: t.Optional(varcharSchema(24)),
});
export type CreateBookingInput = Static<typeof CreateBookingInputSchema>;

export const VerifyTransferInputSchema = t.Object({
  status: t.UnionEnum(["verified", "failed"] as const, {
    default: undefined,
  }),
});
export type VerifyTransferInput = Static<typeof VerifyTransferInputSchema>;

export const SellerDecideBookingInputSchema = t.Object({
  decision: t.UnionEnum(["approved", "rejected"] as const, {
    default: undefined,
  }),
  ultimatumDeadlineAt: t.Optional(t.Date()),
});
export type SellerDecideBookingInput = Static<
  typeof SellerDecideBookingInputSchema
>;

export const SubmitFullPaymentInputSchema = t.Object({
  fullPaymentReference: varcharSchema(64),
});
export type SubmitFullPaymentInput = Static<
  typeof SubmitFullPaymentInputSchema
>;

export const ConfirmTransferInputSchema = t.Object({
  transferNote: t.Optional(t.Nullable(t.String({ maxLength: 2000 }))),
});
export type ConfirmTransferInput = Static<typeof ConfirmTransferInputSchema>;

export const ReleasePayoutInputSchema = t.Object({
  payoutReference: varcharSchema(64),
});
export type ReleasePayoutInput = Static<typeof ReleasePayoutInputSchema>;

export const ListEscrowFilterSchema = t.Object({
  dealStatus: t.Optional(EscrowDealStatusSchema),
  transferStatus: t.Optional(EscrowTransferStatusSchema),
  sellerStatus: t.Optional(SellerDecisionStatusSchema),
  fullPaymentStatus: t.Optional(EscrowTransferStatusSchema),
  propertyId: t.Optional(UuidSchema),
  page: t.Optional(t.Integer({ minimum: 1 })),
  pageSize: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
});
export type ListEscrowFilter = Static<typeof ListEscrowFilterSchema>;

export interface EscrowReservationSummary {
  reservation: BookingReservation;
  property: {
    id: string;
    listingCode: string;
    slug: string;
    title: string;
    listingType: Property["listingType"];
    availabilityStatus: Property["availabilityStatus"];
    sellerId: string;
  };
  buyer: {
    id: string;
    accountCode: string;
    fullName: string;
  };
  seller: {
    id: string;
    accountCode: string;
    fullName: string;
  };
}

export class EscrowService {
  private readonly ctx: ResolvedServiceContext;

  constructor(ctx?: ServiceContext) {
    this.ctx = resolveServiceContext(ctx);
  }

  /**
   * Stage 1: Buyer initiates a booking reservation by submitting their booking-fee
   * transfer to the Baseraa escrow account.
   */
  async createBookingReservation(
    actor: Actor,
    input: CreateBookingInput,
  ): Promise<BookingReservation> {
    const data = validateSchema(CreateBookingInputSchema, input);
    const now = this.ctx.clock();

    const [property] = await this.ctx.db
      .select()
      .from(properties)
      .where(
        and(eq(properties.id, data.propertyId), isNull(properties.deletedAt)),
      )
      .limit(1);

    if (!property || property.moderationStatus !== "approved") {
      throw Errors.notFound("Property listing not found");
    }
    if (property.sellerId === actor.id) {
      throw Errors.forbidden("Owners cannot create a booking reservation on their own listing");
    }
    if (property.availabilityStatus !== "available") {
      throw Errors.conflict(
        `Property is currently '${property.availabilityStatus}' and cannot be booked`,
      );
    }
    if (compareMoney(property.bookingFeeAmount, "0.00") <= 0) {
      throw Errors.precondition(
        "This listing does not have a positive booking fee configured for escrow reservation",
      );
    }

    const remainingAmount = subtractMoney(
      property.price,
      property.bookingFeeAmount,
    );

    const maxAttempts = data.referenceCode ? 1 : 5;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const referenceCode =
        data.referenceCode?.trim() || generateBookingReference();
      try {
        const [created] = await this.ctx.db
          .insert(bookingReservations)
          .values({
            referenceCode,
            propertyId: property.id,
            buyerId: actor.id,
            currencyCode: property.currencyCode,
            totalPriceAmount: property.price,
            feeAmount: property.bookingFeeAmount,
            remainingAmount,
            dealStatus: "active",
            transferStatus: "pending",
            sellerStatus: "pending",
            createdAt: now,
            updatedAt: now,
          })
          .returning();

        if (!created) {
          throw new Error("Failed to create booking reservation");
        }
        return created;
      } catch (err) {
        if (isPgErrorCode(err, "23505")) {
          const constraint = getPgConstraintName(err);
          if (
            constraint === "uq_bookings_reference_code" &&
            !data.referenceCode &&
            attempt < maxAttempts - 1
          ) {
            continue;
          }
          if (constraint === "uq_bookings_reference_code") {
            throw Errors.conflict("Booking reference code already exists");
          }
          if (constraint === "uq_idx_bookings_active_property_hold") {
            throw Errors.conflict(
              "Another buyer already holds a verified escrow reservation on this property",
            );
          }
          if (constraint === "uq_idx_bookings_open_buyer_property") {
            throw Errors.conflict(
              "You already have an open booking reservation for this property",
            );
          }
        }
        throw err;
      }
    }

    throw Errors.conflict("Unable to allocate unique booking reference code");
  }

  /**
   * Stage 2: Admin verifies the booking fee landed in the Baseraa escrow account.
   * Verification unlocks owner contact info and WhatsApp direct link for the buyer.
   */
  async verifyBookingFee(
    adminActor: Actor,
    bookingId: string,
    input: VerifyTransferInput,
  ): Promise<BookingReservation> {
    if (adminActor.role !== "admin") {
      throw Errors.forbidden("Only admins can verify escrow booking fees");
    }
    validateSchema(UuidSchema, bookingId);
    const data = validateSchema(VerifyTransferInputSchema, input);
    const now = this.ctx.clock();

    try {
      return await this.ctx.db.transaction(async (tx) => {
        const [booking] = await tx
          .select()
          .from(bookingReservations)
          .where(eq(bookingReservations.id, bookingId))
          .limit(1);

        if (!booking) {
          throw Errors.notFound("Booking reservation not found");
        }
        if (booking.dealStatus !== "active") {
          throw Errors.conflict(
            `Cannot verify booking fee because dealStatus is '${booking.dealStatus}'`,
          );
        }
        if (booking.transferStatus !== "pending") {
          throw Errors.conflict(
            `Booking fee transferStatus is already '${booking.transferStatus}'`,
          );
        }

        if (data.status === "failed") {
          const [updated] = await tx
            .update(bookingReservations)
            .set({
              transferStatus: "failed",
              dealStatus: "cancelled",
              updatedAt: now,
            })
            .where(eq(bookingReservations.id, bookingId))
            .returning();
          return updated!;
        }

        const [property] = await tx
          .select({ availabilityStatus: properties.availabilityStatus })
          .from(properties)
          .where(eq(properties.id, booking.propertyId))
          .limit(1);

        if (!property || property.availabilityStatus !== "available") {
          throw Errors.conflict(
            "Property is no longer available to accept a verified booking hold",
          );
        }

        const [updated] = await tx
          .update(bookingReservations)
          .set({
            transferStatus: "verified",
            verifiedBy: adminActor.id,
            verifiedAt: now,
            updatedAt: now,
          })
          .where(eq(bookingReservations.id, bookingId))
          .returning();

        return updated!;
      });
    } catch (err) {
      if (
        isPgErrorCode(err, "23505") &&
        getPgConstraintName(err) === "uq_idx_bookings_active_property_hold"
      ) {
        throw Errors.conflict(
          "Another reservation already holds the verified escrow lock on this property",
        );
      }
      throw err;
    }
  }

  /**
   * Stage 3: Property owner approves the verified booking reservation and sets an
   * ultimatum deadline for full-amount settlement, OR rejects the reservation.
   */
  async sellerDecideReservation(
    actor: Actor,
    bookingId: string,
    input: SellerDecideBookingInput,
  ): Promise<BookingReservation> {
    validateSchema(UuidSchema, bookingId);
    const data = validateSchema(SellerDecideBookingInputSchema, input);
    const now = this.ctx.clock();

    if (data.decision === "approved") {
      if (!data.ultimatumDeadlineAt) {
        throw Errors.validation(
          "ultimatumDeadlineAt is required when approving a booking reservation",
        );
      }
      if (data.ultimatumDeadlineAt <= now) {
        throw Errors.validation(
          "ultimatumDeadlineAt must be in the future",
        );
      }
    }

    return this.ctx.db.transaction(async (tx) => {
      const [row] = await tx
        .select({
          booking: bookingReservations,
          property: properties,
        })
        .from(bookingReservations)
        .innerJoin(properties, eq(bookingReservations.propertyId, properties.id))
        .where(eq(bookingReservations.id, bookingId))
        .limit(1);

      if (!row) {
        throw Errors.notFound("Booking reservation not found");
      }

      const { booking, property } = row;
      if (actor.role !== "admin" && actor.id !== property.sellerId) {
        throw Errors.forbidden(
          "Only the property owner or an admin can decide this booking reservation",
        );
      }
      if (booking.dealStatus !== "active") {
        throw Errors.conflict(
          `Cannot decide booking because dealStatus is '${booking.dealStatus}'`,
        );
      }
      if (booking.transferStatus !== "verified") {
        throw Errors.precondition(
          "Booking fee must be verified by an admin before the seller can approve or reject",
        );
      }
      if (booking.sellerStatus !== "pending") {
        throw Errors.conflict(
          `Seller decision has already been recorded as '${booking.sellerStatus}'`,
        );
      }

      if (data.decision === "rejected") {
        const [updated] = await tx
          .update(bookingReservations)
          .set({
            sellerStatus: "rejected",
            sellerDecidedAt: now,
            dealStatus: "rejected",
            updatedAt: now,
          })
          .where(eq(bookingReservations.id, bookingId))
          .returning();

        await tx
          .update(properties)
          .set({ availabilityStatus: "available", updatedAt: now })
          .where(
            and(
              eq(properties.id, property.id),
              eq(properties.availabilityStatus, "reserved"),
            ),
          );

        return updated!;
      }

      if (property.availabilityStatus !== "available") {
        throw Errors.conflict(
          `Property is currently '${property.availabilityStatus}' and cannot be reserved`,
        );
      }

      const zeroRemaining = compareMoney(booking.remainingAmount, "0.00") === 0;
      const [updated] = await tx
        .update(bookingReservations)
        .set({
          sellerStatus: "approved",
          sellerDecidedAt: now,
          ultimatumDeadlineAt: data.ultimatumDeadlineAt!,
          ...(zeroRemaining
            ? {
                fullPaymentReference: "COVERED_BY_BOOKING_FEE",
                fullPaymentStatus: "verified" as const,
                fullPaymentSubmittedAt: now,
                fullPaymentVerifiedBy: booking.verifiedBy,
                fullPaymentVerifiedAt: now,
              }
            : {}),
          updatedAt: now,
        })
        .where(eq(bookingReservations.id, bookingId))
        .returning();

      await tx
        .update(properties)
        .set({ availabilityStatus: "reserved", updatedAt: now })
        .where(eq(properties.id, property.id));

      return updated!;
    });
  }

  /**
   * Stage 4: Buyer submits the remaining balance transfer reference to Baseraa
   * before the seller's ultimatum deadline. If overdue, persists expiration and
   * releases the property before throwing `ServiceError("EXPIRED")`.
   */
  async submitFullPayment(
    actor: Actor,
    bookingId: string,
    input: SubmitFullPaymentInput,
  ): Promise<BookingReservation> {
    validateSchema(UuidSchema, bookingId);
    const data = validateSchema(SubmitFullPaymentInputSchema, input);
    const now = this.ctx.clock();

    const [booking] = await this.ctx.db
      .select()
      .from(bookingReservations)
      .where(eq(bookingReservations.id, bookingId))
      .limit(1);

    if (!booking) {
      throw Errors.notFound("Booking reservation not found");
    }
    if (actor.role !== "admin" && actor.id !== booking.buyerId) {
      throw Errors.forbidden(
        "Only the reserving buyer or an admin can submit full payment details",
      );
    }
    if (booking.dealStatus !== "active") {
      throw Errors.conflict(
        `Cannot submit full payment because dealStatus is '${booking.dealStatus}'`,
      );
    }
    if (booking.sellerStatus !== "approved" || !booking.ultimatumDeadlineAt) {
      throw Errors.precondition(
        "Seller must approve the reservation and set an ultimatum deadline first",
      );
    }
    if (
      booking.fullPaymentStatus !== null &&
      booking.fullPaymentStatus !== "failed"
    ) {
      throw Errors.conflict(
        `Full payment has already been submitted with status '${booking.fullPaymentStatus}'`,
      );
    }

    if (now > booking.ultimatumDeadlineAt) {
      await this.expireSingleReservation(booking.id, booking.propertyId, now);
      throw Errors.expired(
        "Seller ultimatum deadline has passed; reservation has expired and the property is released",
      );
    }

    const [updated] = await this.ctx.db
      .update(bookingReservations)
      .set({
        fullPaymentReference: data.fullPaymentReference.trim(),
        fullPaymentStatus: "pending",
        fullPaymentSubmittedAt: now,
        fullPaymentVerifiedBy: null,
        fullPaymentVerifiedAt: null,
        updatedAt: now,
      })
      .where(eq(bookingReservations.id, bookingId))
      .returning();

    return updated!;
  }

  /**
   * Stage 5: Admin verifies the remaining full payment has arrived in Baseraa's account.
   */
  async verifyFullPayment(
    adminActor: Actor,
    bookingId: string,
    input: VerifyTransferInput,
  ): Promise<BookingReservation> {
    if (adminActor.role !== "admin") {
      throw Errors.forbidden("Only admins can verify full escrow payments");
    }
    validateSchema(UuidSchema, bookingId);
    const data = validateSchema(VerifyTransferInputSchema, input);
    const now = this.ctx.clock();

    return this.ctx.db.transaction(async (tx) => {
      const [booking] = await tx
        .select()
        .from(bookingReservations)
        .where(eq(bookingReservations.id, bookingId))
        .limit(1);

      if (!booking) {
        throw Errors.notFound("Booking reservation not found");
      }
      if (booking.dealStatus !== "active") {
        throw Errors.conflict(
          `Cannot verify full payment because dealStatus is '${booking.dealStatus}'`,
        );
      }
      if (booking.fullPaymentStatus !== "pending") {
        throw Errors.precondition(
          "Buyer must have a pending full payment submission to verify",
        );
      }

      if (data.status === "verified") {
        const [updated] = await tx
          .update(bookingReservations)
          .set({
            fullPaymentStatus: "verified",
            fullPaymentVerifiedBy: adminActor.id,
            fullPaymentVerifiedAt: now,
            updatedAt: now,
          })
          .where(eq(bookingReservations.id, bookingId))
          .returning();
        return updated!;
      }

      const deadlinePassed =
        booking.ultimatumDeadlineAt !== null && now > booking.ultimatumDeadlineAt;

      const [updated] = await tx
        .update(bookingReservations)
        .set({
          fullPaymentStatus: "failed",
          ...(deadlinePassed
            ? {
                dealStatus: "expired" as const,
                expiredAt: now,
              }
            : {}),
          updatedAt: now,
        })
        .where(eq(bookingReservations.id, bookingId))
        .returning();

      if (deadlinePassed) {
        await tx
          .update(properties)
          .set({ availabilityStatus: "available", updatedAt: now })
          .where(
            and(
              eq(properties.id, booking.propertyId),
              eq(properties.availabilityStatus, "reserved"),
            ),
          );
      }

      return updated!;
    });
  }

  /**
   * Stage 6: Seller confirms they have transferred property ownership/possession
   * to the buyer (only allowed after Admin has verified full funds in Baseraa).
   */
  async confirmPropertyTransfer(
    actor: Actor,
    bookingId: string,
    input?: ConfirmTransferInput,
  ): Promise<BookingReservation> {
    validateSchema(UuidSchema, bookingId);
    const data = validateSchema(ConfirmTransferInputSchema, input ?? {});
    const now = this.ctx.clock();

    const [row] = await this.ctx.db
      .select({
        booking: bookingReservations,
        sellerId: properties.sellerId,
      })
      .from(bookingReservations)
      .innerJoin(properties, eq(bookingReservations.propertyId, properties.id))
      .where(eq(bookingReservations.id, bookingId))
      .limit(1);

    if (!row) {
      throw Errors.notFound("Booking reservation not found");
    }
    if (actor.role !== "admin" && actor.id !== row.sellerId) {
      throw Errors.forbidden(
        "Only the property owner or an admin can confirm property transfer",
      );
    }

    const { booking } = row;
    if (booking.dealStatus !== "active") {
      throw Errors.conflict(
        `Cannot confirm property transfer because dealStatus is '${booking.dealStatus}'`,
      );
    }
    if (booking.fullPaymentStatus !== "verified") {
      throw Errors.precondition(
        "Baseraa must verify full buyer payment before seller can confirm property transfer",
      );
    }
    if (booking.sellerTransferConfirmedAt !== null) {
      throw Errors.conflict("Property transfer has already been confirmed");
    }

    const [updated] = await this.ctx.db
      .update(bookingReservations)
      .set({
        sellerTransferConfirmedAt: now,
        sellerTransferNote: data.transferNote?.trim() || null,
        updatedAt: now,
      })
      .where(eq(bookingReservations.id, bookingId))
      .returning();

    return updated!;
  }

  /**
   * Stage 7: Admin releases the full held funds to the seller after seller
   * confirms property transfer, completing the deal and marking property sold/rented.
   */
  async releaseSellerPayout(
    adminActor: Actor,
    bookingId: string,
    input: ReleasePayoutInput,
  ): Promise<BookingReservation> {
    if (adminActor.role !== "admin") {
      throw Errors.forbidden("Only admins can release seller payouts");
    }
    validateSchema(UuidSchema, bookingId);
    const data = validateSchema(ReleasePayoutInputSchema, input);
    const now = this.ctx.clock();

    return this.ctx.db.transaction(async (tx) => {
      const [row] = await tx
        .select({
          booking: bookingReservations,
          property: properties,
        })
        .from(bookingReservations)
        .innerJoin(properties, eq(bookingReservations.propertyId, properties.id))
        .where(eq(bookingReservations.id, bookingId))
        .limit(1);

      if (!row) {
        throw Errors.notFound("Booking reservation not found");
      }

      const { booking, property } = row;
      if (booking.dealStatus !== "active") {
        throw Errors.conflict(
          `Cannot release payout because dealStatus is '${booking.dealStatus}'`,
        );
      }
      if (booking.fullPaymentStatus !== "verified") {
        throw Errors.precondition(
          "Full buyer funds must be verified in Baseraa before releasing payout",
        );
      }
      if (booking.sellerTransferConfirmedAt === null) {
        throw Errors.precondition(
          "Seller must confirm property transfer before payout can be released",
        );
      }
      if (booking.payoutReleasedAt !== null) {
        throw Errors.conflict("Seller payout has already been released");
      }

      const [updated] = await tx
        .update(bookingReservations)
        .set({
          payoutReference: data.payoutReference.trim(),
          payoutReleasedBy: adminActor.id,
          payoutReleasedAt: now,
          dealStatus: "completed",
          updatedAt: now,
        })
        .where(eq(bookingReservations.id, bookingId))
        .returning();

      const finalStatus =
        property.listingType === "rent" ? "rented" : "sold";

      await tx
        .update(properties)
        .set({
          availabilityStatus: finalStatus,
          updatedAt: now,
        })
        .where(eq(properties.id, property.id));

      await tx
        .update(appointments)
        .set({ status: "cancelled", updatedAt: now })
        .where(
          and(
            eq(appointments.propertyId, property.id),
            inArray(appointments.status, ["pending", "approved"]),
          ),
        );

      return updated!;
    });
  }

  /**
   * Batch-expires all active seller-approved reservations whose ultimatum deadline
   * has passed without a pending/verified full payment, releasing properties back to 'available'.
   */
  async sweepExpiredUltimatums(): Promise<{
    expiredCount: number;
    expiredIds: string[];
  }> {
    const now = this.ctx.clock();

    return this.ctx.db.transaction(async (tx) => {
      const overdue = await tx
        .select({
          id: bookingReservations.id,
          propertyId: bookingReservations.propertyId,
        })
        .from(bookingReservations)
        .where(
          and(
            eq(bookingReservations.dealStatus, "active"),
            eq(bookingReservations.sellerStatus, "approved"),
            lt(bookingReservations.ultimatumDeadlineAt, now),
            or(
              isNull(bookingReservations.fullPaymentStatus),
              eq(bookingReservations.fullPaymentStatus, "failed"),
            ),
          ),
        );

      if (overdue.length === 0) {
        return { expiredCount: 0, expiredIds: [] };
      }

      const expiredIds = overdue.map((r) => r.id);
      const propertyIds = [...new Set(overdue.map((r) => r.propertyId))];

      await tx
        .update(bookingReservations)
        .set({
          dealStatus: "expired",
          expiredAt: now,
          updatedAt: now,
        })
        .where(inArray(bookingReservations.id, expiredIds));

      await tx
        .update(properties)
        .set({
          availabilityStatus: "available",
          updatedAt: now,
        })
        .where(
          and(
            inArray(properties.id, propertyIds),
            eq(properties.availabilityStatus, "reserved"),
          ),
        );

      return { expiredCount: expiredIds.length, expiredIds };
    });
  }

  /**
   * Admin refunds verified held funds on a rejected, expired, or cancelled reservation.
   */
  async refundReservation(
    adminActor: Actor,
    bookingId: string,
  ): Promise<BookingReservation> {
    if (adminActor.role !== "admin") {
      throw Errors.forbidden("Only admins can process escrow refunds");
    }
    validateSchema(UuidSchema, bookingId);
    const now = this.ctx.clock();

    const [booking] = await this.ctx.db
      .select()
      .from(bookingReservations)
      .where(eq(bookingReservations.id, bookingId))
      .limit(1);

    if (!booking) {
      throw Errors.notFound("Booking reservation not found");
    }

    if (
      booking.dealStatus !== "rejected" &&
      booking.dealStatus !== "expired" &&
      booking.dealStatus !== "cancelled"
    ) {
      throw Errors.precondition(
        `Only rejected, expired, or cancelled reservations can be refunded (current: '${booking.dealStatus}')`,
      );
    }

    const canRefundFee = booking.transferStatus === "verified";
    const canRefundFull = booking.fullPaymentStatus === "verified";
    if (!canRefundFee && !canRefundFull) {
      throw Errors.conflict("No verified escrow funds remain to refund");
    }

    const [updated] = await this.ctx.db
      .update(bookingReservations)
      .set({
        ...(canRefundFee ? { transferStatus: "refunded" as const } : {}),
        ...(canRefundFull ? { fullPaymentStatus: "refunded" as const } : {}),
        updatedAt: now,
      })
      .where(eq(bookingReservations.id, bookingId))
      .returning();

    return updated!;
  }

  /**
   * Allows the buyer to cancel an active reservation prior to seller approval.
   */
  async cancelByBuyer(
    actor: Actor,
    bookingId: string,
  ): Promise<BookingReservation> {
    validateSchema(UuidSchema, bookingId);
    const now = this.ctx.clock();

    const [booking] = await this.ctx.db
      .select()
      .from(bookingReservations)
      .where(eq(bookingReservations.id, bookingId))
      .limit(1);

    if (!booking) {
      throw Errors.notFound("Booking reservation not found");
    }
    if (actor.role !== "admin" && actor.id !== booking.buyerId) {
      throw Errors.forbidden("Only the reserving buyer or an admin can cancel this reservation");
    }
    if (booking.dealStatus !== "active") {
      throw Errors.conflict(
        `Cannot cancel reservation with dealStatus '${booking.dealStatus}'`,
      );
    }
    if (booking.sellerStatus !== "pending") {
      throw Errors.precondition(
        "Cannot cancel reservation after seller has already approved or rejected it",
      );
    }

    const [updated] = await this.ctx.db
      .update(bookingReservations)
      .set({
        dealStatus: "cancelled",
        updatedAt: now,
      })
      .where(eq(bookingReservations.id, bookingId))
      .returning();

    return updated!;
  }

  async getById(
    actor: Actor,
    bookingId: string,
  ): Promise<EscrowReservationSummary> {
    validateSchema(UuidSchema, bookingId);

    const rows = await this.querySummaries(
      eq(bookingReservations.id, bookingId),
      1,
      0,
    );
    const item = rows[0];
    if (!item) {
      throw Errors.notFound("Booking reservation not found");
    }

    if (
      actor.role !== "admin" &&
      actor.id !== item.buyer.id &&
      actor.id !== item.seller.id
    ) {
      throw Errors.forbidden("You do not have access to this booking reservation");
    }
    return item;
  }

  async listForBuyer(
    actor: Actor,
    filters?: ListEscrowFilter,
  ): Promise<PaginatedResult<EscrowReservationSummary>> {
    const parsed = validateSchema(ListEscrowFilterSchema, filters ?? {});
    return this.listWithFilter(
      [eq(bookingReservations.buyerId, actor.id)],
      parsed,
    );
  }

  async listForSeller(
    actor: Actor,
    filters?: ListEscrowFilter,
  ): Promise<PaginatedResult<EscrowReservationSummary>> {
    const parsed = validateSchema(ListEscrowFilterSchema, filters ?? {});
    const baseConditions: SQL[] =
      actor.role === "admin" ? [] : [eq(properties.sellerId, actor.id)];
    return this.listWithFilter(baseConditions, parsed);
  }

  async listAdminLedger(
    adminActor: Actor,
    filters?: ListEscrowFilter,
  ): Promise<PaginatedResult<EscrowReservationSummary>> {
    if (adminActor.role !== "admin") {
      throw Errors.forbidden("Only admins can view the full escrow ledger");
    }
    const parsed = validateSchema(ListEscrowFilterSchema, filters ?? {});
    return this.listWithFilter([], parsed);
  }

  private async expireSingleReservation(
    bookingId: string,
    propertyId: string,
    now: Date,
  ): Promise<void> {
    await this.ctx.db.transaction(async (tx) => {
      await tx
        .update(bookingReservations)
        .set({
          dealStatus: "expired",
          expiredAt: now,
          updatedAt: now,
        })
        .where(
          and(
            eq(bookingReservations.id, bookingId),
            eq(bookingReservations.dealStatus, "active"),
          ),
        );

      await tx
        .update(properties)
        .set({
          availabilityStatus: "available",
          updatedAt: now,
        })
        .where(
          and(
            eq(properties.id, propertyId),
            eq(properties.availabilityStatus, "reserved"),
          ),
        );
    });
  }

  private async listWithFilter(
    baseConditions: SQL[],
    parsed: ListEscrowFilter,
  ): Promise<PaginatedResult<EscrowReservationSummary>> {
    const { page, pageSize, offset } = normalizePagination(parsed);
    const conditions: SQL[] = [...baseConditions];

    if (parsed.dealStatus) {
      conditions.push(eq(bookingReservations.dealStatus, parsed.dealStatus));
    }
    if (parsed.transferStatus) {
      conditions.push(
        eq(bookingReservations.transferStatus, parsed.transferStatus),
      );
    }
    if (parsed.sellerStatus) {
      conditions.push(eq(bookingReservations.sellerStatus, parsed.sellerStatus));
    }
    if (parsed.fullPaymentStatus) {
      conditions.push(
        eq(bookingReservations.fullPaymentStatus, parsed.fullPaymentStatus),
      );
    }
    if (parsed.propertyId) {
      conditions.push(eq(bookingReservations.propertyId, parsed.propertyId));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [countRow] = await this.ctx.db
      .select({ count: sql<number>`count(*)::int` })
      .from(bookingReservations)
      .innerJoin(properties, eq(bookingReservations.propertyId, properties.id))
      .where(whereClause);

    const total = countRow?.count ?? 0;
    if (total === 0) {
      return buildPaginatedResult([], 0, page, pageSize);
    }

    const items = await this.querySummaries(whereClause, pageSize, offset);
    return buildPaginatedResult(items, total, page, pageSize);
  }

  private async querySummaries(
    whereClause: SQL | undefined,
    limit: number,
    offset: number,
  ): Promise<EscrowReservationSummary[]> {
    const rows = await this.ctx.db
      .select({
        reservation: bookingReservations,
        property: {
          id: properties.id,
          listingCode: properties.listingCode,
          slug: properties.slug,
          title: properties.title,
          listingType: properties.listingType,
          availabilityStatus: properties.availabilityStatus,
          sellerId: properties.sellerId,
        },
        buyer: {
          id: users.id,
          accountCode: users.accountCode,
          fullName: users.fullName,
        },
      })
      .from(bookingReservations)
      .innerJoin(properties, eq(bookingReservations.propertyId, properties.id))
      .innerJoin(users, eq(bookingReservations.buyerId, users.id))
      .where(whereClause)
      .orderBy(desc(bookingReservations.createdAt))
      .limit(limit)
      .offset(offset);

    if (rows.length === 0) return [];

    const sellerIds = [...new Set(rows.map((r) => r.property.sellerId))];
    const sellerRows = await this.ctx.db
      .select({
        id: users.id,
        accountCode: users.accountCode,
        fullName: users.fullName,
      })
      .from(users)
      .where(inArray(users.id, sellerIds));

    const sellerMap = new Map(sellerRows.map((s) => [s.id, s]));

    return rows.map((r) => ({
      reservation: r.reservation,
      property: r.property,
      buyer: r.buyer,
      seller: sellerMap.get(r.property.sellerId) ?? {
        id: r.property.sellerId,
        accountCode: "BSR-ACC-0000",
        fullName: "Unknown Owner",
      },
    }));
  }
}

export function createEscrowService(ctx?: ServiceContext): EscrowService {
  return new EscrowService(ctx);
}
