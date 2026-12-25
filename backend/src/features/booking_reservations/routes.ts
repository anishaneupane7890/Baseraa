import { elysiaModels } from "@schemas/elysia_models";
import Elysia from "elysia";

import { globalErrorHandler } from "@/error_handler";
import { optionalAuthPlugin } from "@/route-macros/auth-macro";

import { getDetails } from "../open_api_helper";
import { BookingReservationService } from "./service";

const openApiDetails = getDetails("bookingReservations");

export const bookingReservationRoutes = new Elysia({
	name: "booking-reservation-routes",
	prefix: "/booking-reservations",
})
	.use(optionalAuthPlugin)
	.use(elysiaModels)
	.use(globalErrorHandler)
	.get(
		"/",
		async ({ query, user, status }) => {
			const data = await BookingReservationService.search(query, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSearch,
			query: "BookingReservationSearchFilter",
			response: {
				200: "BookingReservationSearchResult",
			},
		},
	)
	.get(
		"/:id",
		async ({ params, user, status }) => {
			const data = await BookingReservationService.selectById(params.id, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSelectById,
			response: {
				200: "BookingReservationDetails",
			},
		},
	)
	.post(
		"/",
		async ({ user, body, status }) => {
			const data = await BookingReservationService.insert(body, user);
			return status(201, data);
		},
		{
			detail: openApiDetails.forInsert,
			body: "BookingReservationInsertBody",
			response: {
				201: "BookingReservation",
			},
			parse: BookingReservationService.bodyParseMethod,
		},
	)
	.patch(
		"/:id",
		async ({ params, body, user, status }) => {
			const data = await BookingReservationService.update(params.id, body, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forUpdate,
			body: "BookingReservationUpdateBody",
			response: {
				200: "BookingReservation",
			},
			parse: BookingReservationService.bodyParseMethod,
		},
	)
	.patch(
		"/:id/cancel",
		async ({ params, user, status }) => {
			const data = await BookingReservationService.cancel(params.id, user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forUpdate,
				summary: "Cancel booking reservation with full refund",
				operationId: "cancelBookingReservation",
			},
			response: {
				200: "BookingReservationDetails",
			},
		},
	)
	.delete(
		"/:id",
		async ({ params, user, status }) => {
			const res = await BookingReservationService.delete(params.id, user);
			return status(200, res);
		},
		{
			detail: openApiDetails.forDelete,
			response: {
				200: "DeleteResponse",
			},
		},
	);
