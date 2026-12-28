import { elysiaModels } from "@schemas/elysia_models";
import Elysia from "elysia";

import { globalErrorHandler } from "@/error_handler";
import { authPlugin } from "@/route-macros/auth-macro";

import { getDetails } from "../open_api_helper";
import { AppointmentService } from "./service";

const openApiDetails = getDetails("appointments");

export const appointmentRoutes = new Elysia({
	name: "appointment-routes",
	prefix: "/appointments",
})
	.use(authPlugin)
	.use(elysiaModels)
	.use(globalErrorHandler)
	.get(
		"/",
		async ({ query, user, status }) => {
			const data = await AppointmentService.search(query, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSearch,
			query: "AppointmentSearchFilter",
			response: {
				200: "AppointmentSearchResult",
			},
		},
	)
	.get(
		"/:id",
		async ({ params, user, status }) => {
			const data = await AppointmentService.selectById(params.id, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSelectById,
			response: {
				200: "AppointmentDetails",
			},
		},
	)
	.post(
		"/",
		async ({ user, body, status }) => {
			const data = await AppointmentService.insert(body, user);
			return status(201, data);
		},
		{
			detail: openApiDetails.forInsert,
			body: "AppointmentInsertBody",
			response: {
				201: "Appointment",
			},
			parse: AppointmentService.bodyParseMethod,
		},
	)
	.patch(
		"/:id/cancel",
		async ({ params, user, status }) => {
			const data = await AppointmentService.cancel(params.id, user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forUpdate,
				summary: "Cancel a site visit appointment",
				operationId: "cancelAppointment",
			},
			response: {
				200: "AppointmentDetails",
			},
		},
	)
	.patch(
		"/:id/decision",
		async ({ params, body, user, status }) => {
			const data = await AppointmentService.decide(params.id, body, user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forApplicationReview,
				summary: "Approve or reject a site visit appointment",
				operationId: "decideAppointment",
			},
			body: "AppointmentDecisionBody",
			response: {
				200: "AppointmentDetails",
			},
		},
	)
	.delete(
		"/:id",
		async ({ params, user, status }) => {
			const res = await AppointmentService.delete(params.id, user);
			return status(200, res);
		},
		{
			detail: openApiDetails.forAdminDelete,
			response: {
				200: "DeleteResponse",
			},
		},
	);
