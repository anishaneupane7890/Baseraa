import { elysiaModels } from "@schemas/elysia_models";
import Elysia from "elysia";

import { globalErrorHandler } from "@/error_handler";
import { optionalAuthPlugin } from "@/route-macros/auth-macro";

import { getDetails } from "../open_api_helper";
import { PropertyBookingService } from "./service";

const openApiDetails = getDetails("propertyBookings");

export const propertyBookingRoutes = new Elysia({
	name: "property-booking-routes",
	prefix: "/property-bookings",
})
	.use(optionalAuthPlugin)
	.use(elysiaModels)
	.use(globalErrorHandler)
	.get(
		"/",
		async ({ query, user, status }) => {
			const data = await PropertyBookingService.search(query, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSearch,
			query: "PropertyBookingSearchFilter",
			response: {
				200: "PropertyBookingSearchResult",
			},
		},
	)
	.get(
		"/:id",
		async ({ params, user, status }) => {
			const data = await PropertyBookingService.selectById(params.id, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSelectById,
			response: {
				200: "PropertyBookingDetails",
			},
		},
	)
	.post(
		"/",
		async ({ user, body, status }) => {
			const data = await PropertyBookingService.insert(body, user);
			return status(201, data);
		},
		{
			detail: openApiDetails.forInsert,
			body: "PropertyBookingInsertBody",
			response: {
				201: "PropertyBooking",
			},
			parse: PropertyBookingService.bodyParseMethod,
		},
	)
	.patch(
		"/:id/request-cancel",
		async ({ params, body, user, status }) => {
			const data = await PropertyBookingService.requestCancel(params.id, body, user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forUpdate,
				summary: "Request cancellation of a full property booking",
				operationId: "requestPropertyBookingCancel",
			},
			body: "BookingCancelRequestBody",
			response: {
				200: "PropertyBookingDetails",
			},
		},
	)
	.patch(
		"/:id/approve-cancel",
		async ({ params, user, status }) => {
			const data = await PropertyBookingService.approveCancel(params.id, user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forApplicationApprove,
				summary: "Admin approve booking cancellation request",
				operationId: "approvePropertyBookingCancel",
			},
			response: {
				200: "PropertyBookingDetails",
			},
		},
	)
	.delete(
		"/:id",
		async ({ params, user, status }) => {
			const res = await PropertyBookingService.delete(params.id, user);
			return status(200, res);
		},
		{
			detail: openApiDetails.forDelete,
			response: {
				200: "DeleteResponse",
			},
		},
	);
