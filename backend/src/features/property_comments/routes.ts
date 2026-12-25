import { elysiaModels } from "@schemas/elysia_models";
import Elysia from "elysia";

import { globalErrorHandler } from "@/error_handler";
import { optionalAuthPlugin } from "@/route-macros/auth-macro";

import { getDetails } from "../open_api_helper";
import { PropertyCommentService } from "./service";

const openApiDetails = getDetails("propertyComments");

export const propertyCommentsRoutes = new Elysia({
	name: "property-comments-routes",
	prefix: "/property-comments",
})
	.use(optionalAuthPlugin)
	.use(elysiaModels)
	.use(globalErrorHandler)
	.get(
		"/",
		async ({ query, user, status }) => {
			const data = await PropertyCommentService.search(query, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSearch,
			query: "PropertyCommentSearchFilter",
			response: {
				200: "PropertyCommentDetailsSearchResult",
			},
		},
	)
	.get(
		"/:id",
		async ({ params, user, status }) => {
			const data = await PropertyCommentService.selectById(params.id, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSelectById,
			response: {
				200: "PropertyCommentDetails",
			},
		},
	)
	.post(
		"/",
		async ({ user, body, status }) => {
			const data = await PropertyCommentService.insert(body, user);
			return status(201, data);
		},
		{
			detail: openApiDetails.forInsert,
			body: "PropertyCommentInsertBody",
			response: {
				201: "PropertyComment",
			},
			parse: PropertyCommentService.bodyParseMethod,
		},
	)
	.patch(
		"/:id",
		async ({ params, body, user, status }) => {
			const data = await PropertyCommentService.update(params.id, body, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forUpdate,
			body: "PropertyCommentUpdateBody",
			response: {
				200: "PropertyComment",
			},
			parse: PropertyCommentService.bodyParseMethod,
		},
	)
	.delete(
		"/:id",
		async ({ params, user, status }) => {
			const res = await PropertyCommentService.delete(params.id, user);
			return status(200, res);
		},
		{
			detail: openApiDetails.forDelete,
			response: {
				200: "DeleteResponse",
			},
		},
	)
	.patch(
		"/:id/like",
		async ({ params, user, status }) => {
			const data = await PropertyCommentService.toggleLike(params.id, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forToggleLike,
			response: {
				200: "PropertyCommentLikeResponse",
			},
		},
	);
