import { Elysia, t } from "elysia";
import { BookingReservationSelectSchema } from "../../db/typebox";
import type { HttpDependencies } from "../plugins";
import {
  ConfirmTransferInputSchema,
  CreateBookingInputSchema,
  EscrowReservationSummarySchema,
  IdParamSchema,
  ListEscrowFilterSchema,
  PaginatedEscrowSummaryResponseSchema,
  ReleasePayoutInputSchema,
  SellerDecideBookingInputSchema,
  StandardErrorResponses,
  SubmitFullPaymentInputSchema,
  VerifyTransferInputSchema,
} from "../schemas";

export function createEscrowRoutes(deps: HttpDependencies) {
  return new Elysia({
    name: "baseraa.routes.escrow",
    prefix: "/api/v1/escrow",
  })
    .use(deps.authPlugin)
    .get(
      "/bookings/buyer",
      ({ actor, query }) => deps.services.escrow.listForBuyer(actor, query),
      {
        requireAuth: true,
        query: ListEscrowFilterSchema,
        response: {
          200: PaginatedEscrowSummaryResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Escrow"],
          summary: "List escrow booking reservations for the current buyer",
        },
      },
    )
    .get(
      "/bookings/seller",
      ({ actor, query }) => deps.services.escrow.listForSeller(actor, query),
      {
        requireAuth: true,
        query: ListEscrowFilterSchema,
        response: {
          200: PaginatedEscrowSummaryResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Escrow"],
          summary: "List escrow booking reservations on the seller's listings",
        },
      },
    )
    .post(
      "/bookings",
      async ({ actor, body, set }) => {
        const booking = await deps.services.escrow.createBookingReservation(
          actor,
          body,
        );
        set.status = 201;
        return booking;
      },
      {
        requireAuth: true,
        body: CreateBookingInputSchema,
        response: {
          201: BookingReservationSelectSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Escrow"],
          summary: "Stage 1: Buyer submits a booking fee reservation",
        },
      },
    )
    .get(
      "/bookings/:id",
      ({ actor, params }) => deps.services.escrow.getById(actor, params.id),
      {
        requireAuth: true,
        params: IdParamSchema,
        response: {
          200: EscrowReservationSummarySchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Escrow"],
          summary: "Get escrow booking reservation details",
        },
      },
    )
    .post(
      "/bookings/:id/cancel",
      ({ actor, params }) =>
        deps.services.escrow.cancelByBuyer(actor, params.id),
      {
        requireAuth: true,
        params: IdParamSchema,
        response: {
          200: BookingReservationSelectSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Escrow"],
          summary: "Cancel an active booking reservation before seller approval",
        },
      },
    )
    .post(
      "/bookings/:id/verify-fee",
      ({ actor, params, body }) =>
        deps.services.escrow.verifyBookingFee(actor, params.id, body),
      {
        requireAdmin: true,
        params: IdParamSchema,
        body: VerifyTransferInputSchema,
        response: {
          200: BookingReservationSelectSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Escrow", "Admin"],
          summary:
            "Stage 2 (Admin): Verify or fail the booking fee transfer and unlock owner contact",
        },
      },
    )
    .post(
      "/bookings/:id/seller-decision",
      ({ actor, params, body }) =>
        deps.services.escrow.sellerDecideReservation(actor, params.id, body),
      {
        requireAuth: true,
        params: IdParamSchema,
        body: SellerDecideBookingInputSchema,
        response: {
          200: BookingReservationSelectSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Escrow"],
          summary:
            "Stage 3 (Seller): Approve reservation with ultimatum deadline or reject",
        },
      },
    )
    .post(
      "/bookings/:id/full-payment",
      ({ actor, params, body }) =>
        deps.services.escrow.submitFullPayment(actor, params.id, body),
      {
        requireAuth: true,
        params: IdParamSchema,
        body: SubmitFullPaymentInputSchema,
        response: {
          200: BookingReservationSelectSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Escrow"],
          summary:
            "Stage 4 (Buyer): Submit remaining balance payment reference before ultimatum deadline",
        },
      },
    )
    .post(
      "/bookings/:id/verify-full-payment",
      ({ actor, params, body }) =>
        deps.services.escrow.verifyFullPayment(actor, params.id, body),
      {
        requireAdmin: true,
        params: IdParamSchema,
        body: VerifyTransferInputSchema,
        response: {
          200: BookingReservationSelectSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Escrow", "Admin"],
          summary:
            "Stage 5 (Admin): Verify full buyer funds in the Baseraa escrow account",
        },
      },
    )
    .post(
      "/bookings/:id/confirm-transfer",
      ({ actor, params, body }) =>
        deps.services.escrow.confirmPropertyTransfer(
          actor,
          params.id,
          body ?? {},
        ),
      {
        requireAuth: true,
        params: IdParamSchema,
        body: t.Optional(ConfirmTransferInputSchema),
        response: {
          200: BookingReservationSelectSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Escrow"],
          summary:
            "Stage 6 (Seller): Confirm property transfer to buyer after full payment verification",
        },
      },
    )
    .post(
      "/bookings/:id/release-payout",
      ({ actor, params, body }) =>
        deps.services.escrow.releaseSellerPayout(actor, params.id, body),
      {
        requireAdmin: true,
        params: IdParamSchema,
        body: ReleasePayoutInputSchema,
        response: {
          200: BookingReservationSelectSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Escrow", "Admin"],
          summary:
            "Stage 7 (Admin): Release held escrow funds to seller and complete deal",
        },
      },
    )
    .post(
      "/bookings/:id/refund",
      ({ actor, params }) =>
        deps.services.escrow.refundReservation(actor, params.id),
      {
        requireAdmin: true,
        params: IdParamSchema,
        response: {
          200: BookingReservationSelectSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Escrow", "Admin"],
          summary:
            "Admin: Refund verified escrow funds for a rejected, expired, or cancelled deal",
        },
      },
    );
}
