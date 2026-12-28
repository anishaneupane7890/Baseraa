import { elysiaModels } from "@schemas/elysia_models";
import Elysia from "elysia";

import { globalErrorHandler } from "@/error_handler";
import { authPlugin } from "@/route-macros/auth-macro";

import { getDetails } from "../open_api_helper";
import { OwnershipTransferService } from "../ownership_transfers/service";
import { PropertyService } from "../properties/service";
import { SellerService } from "./service";

const openApiDetails = getDetails("seller");

export const sellerRoutes = new Elysia({
	name: "seller-routes",
	prefix: "/seller",
})
	.use(authPlugin)
	.use(elysiaModels)
	.use(globalErrorHandler)
	.get(
		"/properties",
		async ({ query, user, status }) => {
			const data = await SellerService.listProperties(query, user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forSearch,
				summary: "List seller's properties (available, booked, or sold)",
				operationId: "sellerListProperties",
			},
			query: "PropertySearchFilter",
			response: {
				200: "PropertySearchResult",
			},
		},
	)
	.patch(
		"/properties/:id",
		async ({ params, body, user, status }) => {
			const data = await SellerService.updateProperty(params.id, body, user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forUpdate,
				summary: "Update seller's own property listing",
				operationId: "sellerUpdateProperty",
			},
			body: "PropertyUpdateBody",
			response: {
				200: "Property",
			},
			parse: PropertyService.bodyParseMethod,
		},
	)
	.get(
		"/reservations",
		async ({ query, user, status }) => {
			const data = await SellerService.listReservations(query, user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forSearch,
				summary: "List reservations on seller's properties",
				operationId: "sellerListReservations",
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
			const data = await SellerService.listBookings(query, user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forSearch,
				summary: "List full bookings on seller's properties",
				operationId: "sellerListBookings",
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
			const data = await SellerService.listTransfers(query, user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forSearch,
				summary: "List ownership transfer applications on seller's properties",
				operationId: "sellerListTransfers",
			},
			query: "OwnershipTransferSearchFilter",
			response: {
				200: "OwnershipTransferSearchResult",
			},
		},
	)
	.post(
		"/transfers",
		async ({ body, user, status }) => {
			const data = await SellerService.showTransfer(body, user);
			return status(201, data);
		},
		{
			detail: {
				...openApiDetails.forInsert,
				summary: "Submit ownership transfer application for buyer approval",
				operationId: "sellerSubmitTransfer",
			},
			body: "OwnershipTransferInsertBody",
			response: {
				201: "OwnershipTransfer",
			},
			parse: OwnershipTransferService.bodyParseMethod,
		},
	)
	.get(
		"/appointments",
		async ({ query, user, status }) => {
			const data = await SellerService.listAppointments(query, user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forSearch,
				summary: "List site visit appointments on seller's properties",
				operationId: "sellerListAppointments",
			},
			query: "AppointmentSearchFilter",
			response: {
				200: "AppointmentSearchResult",
			},
		},
	)
	.patch(
		"/appointments/:id/decision",
		async ({ params, body, user, status }) => {
			const data = await SellerService.decideAppointment(params.id, body, user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forApplicationReview,
				summary: "Approve or reject a site visit appointment on seller's property",
				operationId: "sellerDecideAppointment",
			},
			body: "AppointmentDecisionBody",
			response: {
				200: "AppointmentDetails",
			},
		},
	);
