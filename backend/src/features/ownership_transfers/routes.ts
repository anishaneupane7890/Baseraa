import { elysiaModels } from "@schemas/elysia_models";
import Elysia from "elysia";

import { globalErrorHandler } from "@/error_handler";
import { optionalAuthPlugin } from "@/route-macros/auth-macro";

import { getDetails } from "../open_api_helper";
import { OwnershipTransferService } from "./service";

const openApiDetails = getDetails("ownershipTransfers");

export const ownershipTransferRoutes = new Elysia({
	name: "ownership-transfer-routes",
	prefix: "/ownership-transfers",
})
	.use(optionalAuthPlugin)
	.use(elysiaModels)
	.use(globalErrorHandler)
	.get(
		"/",
		async ({ query, user, status }) => {
			const data = await OwnershipTransferService.search(query, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSearch,
			query: "OwnershipTransferSearchFilter",
			response: {
				200: "OwnershipTransferSearchResult",
			},
		},
	)
	.get(
		"/:id",
		async ({ params, user, status }) => {
			const data = await OwnershipTransferService.selectById(params.id, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSelectById,
			response: {
				200: "OwnershipTransferDetails",
			},
		},
	)
	.post(
		"/",
		async ({ user, body, status }) => {
			const data = await OwnershipTransferService.insert(body, user);
			return status(201, data);
		},
		{
			detail: openApiDetails.forInsert,
			body: "OwnershipTransferInsertBody",
			response: {
				201: "OwnershipTransfer",
			},
			parse: OwnershipTransferService.bodyParseMethod,
		},
	)
	.patch(
		"/:id/admin-review",
		async ({ params, body, user, status }) => {
			const data = await OwnershipTransferService.reviewByAdmin(params.id, body, user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forApplicationReview,
				summary: "Admin approve or reject seller ownership transfer proof",
				operationId: "adminReviewOwnershipTransfer",
			},
			body: "AdminTransferReviewBody",
			response: {
				200: "OwnershipTransferDetails",
			},
		},
	)
	.patch(
		"/:id/buyer-approve",
		async ({ params, body, user, status }) => {
			const data = await OwnershipTransferService.approveByBuyer(params.id, body, user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forApplicationApprove,
				summary: "Buyer approve property ownership transfer",
				operationId: "buyerApproveOwnershipTransfer",
			},
			body: "BuyerTransferApprovalBody",
			response: {
				200: "OwnershipTransferDetails",
			},
		},
	)
	.patch(
		"/:id/release-payout",
		async ({ params, body, user, status }) => {
			const data = await OwnershipTransferService.releasePayout(params.id, body, user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forApplicationReview,
				summary: "Admin release escrowed payout to seller after dual verification",
				operationId: "releaseOwnershipTransferPayout",
			},
			body: "AdminPayoutReleaseBody",
			response: {
				200: "OwnershipTransferDetails",
			},
		},
	)
	.delete(
		"/:id",
		async ({ params, user, status }) => {
			const res = await OwnershipTransferService.delete(params.id, user);
			return status(200, res);
		},
		{
			detail: openApiDetails.forDelete,
			response: {
				200: "DeleteResponse",
			},
		},
	);
