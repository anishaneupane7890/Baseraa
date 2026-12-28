import { elysiaModels } from "@schemas/elysia_models";
import Elysia from "elysia";

import { globalErrorHandler } from "@/error_handler";
import { authPlugin } from "@/route-macros/auth-macro";

import { getDetails } from "../open_api_helper";
import { BuyerService } from "./service";

const openApiDetails = getDetails("buyer");

export const buyerRoutes = new Elysia({
	name: "buyer-routes",
	prefix: "/buyer",
})
	.use(authPlugin)
	.use(elysiaModels)
	.use(globalErrorHandler)
	.get(
		"/wishlists",
		async ({ query, user, status }) => {
			const data = await BuyerService.listWishlists(query, user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forSearch,
				summary: "List buyer's wishlisted properties",
				operationId: "buyerListWishlists",
			},
			query: "WishlistSearchFilter",
			response: {
				200: "WishlistSearchResult",
			},
		},
	)
	.get(
		"/reservations",
		async ({ query, user, status }) => {
			const data = await BuyerService.listReservations(query, user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forSearch,
				summary: "List buyer's reserved properties",
				operationId: "buyerListReservations",
			},
			query: "BookingReservationSearchFilter",
			response: {
				200: "BookingReservationSearchResult",
			},
		},
	)
	.get(
		"/bookings",
		async ({ query, user, status }) => {
			const data = await BuyerService.listBookings(query, user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forSearch,
				summary: "List buyer's booked properties",
				operationId: "buyerListBookings",
			},
			query: "PropertyBookingSearchFilter",
			response: {
				200: "PropertyBookingSearchResult",
			},
		},
	)
	.get(
		"/transfers",
		async ({ query, user, status }) => {
			const data = await BuyerService.listTransfers(query, user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forSearch,
				summary: "List ownership transfer applications awaiting buyer approval",
				operationId: "buyerListTransfers",
			},
			query: "OwnershipTransferSearchFilter",
			response: {
				200: "OwnershipTransferSearchResult",
			},
		},
	)
	.patch(
		"/reservations/:id/cancel",
		async ({ params, user, status }) => {
			const data = await BuyerService.cancelReservation(params.id, user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forUpdate,
				summary: "Cancel buyer reservation with full refund",
				operationId: "buyerCancelReservation",
			},
			response: {
				200: "BookingReservationDetails",
			},
		},
	)
	.patch(
		"/bookings/:id/request-cancel",
		async ({ params, body, user, status }) => {
			const data = await BuyerService.requestCancelBooking(params.id, body, user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forUpdate,
				summary: "Request cancellation of a full property booking",
				operationId: "buyerRequestCancelBooking",
			},
			body: "BookingCancelRequestBody",
			response: {
				200: "PropertyBookingDetails",
			},
		},
	)
	.patch(
		"/transfers/:id/approve",
		async ({ params, body, user, status }) => {
			const data = await BuyerService.approveTransfer(params.id, body, user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forApplicationApprove,
				summary: "Approve seller's ownership transfer application",
				operationId: "buyerApproveTransfer",
			},
			body: "BuyerTransferApprovalBody",
			response: {
				200: "OwnershipTransferDetails",
			},
		},
	)
	.get(
		"/appointments",
		async ({ query, user, status }) => {
			const data = await BuyerService.listAppointments(query, user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forSearch,
				summary: "List buyer's site visit appointments",
				operationId: "buyerListAppointments",
			},
			query: "AppointmentSearchFilter",
			response: {
				200: "AppointmentSearchResult",
			},
		},
	)
	.patch(
		"/appointments/:id/cancel",
		async ({ params, user, status }) => {
			const data = await BuyerService.cancelAppointment(params.id, user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forUpdate,
				summary: "Cancel buyer's site visit appointment",
				operationId: "buyerCancelAppointment",
			},
			response: {
				200: "AppointmentDetails",
			},
		},
	);
