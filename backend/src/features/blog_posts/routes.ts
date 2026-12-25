import { elysiaModels } from "@schemas/elysia_models";
import Elysia from "elysia";

import { globalErrorHandler } from "@/error_handler";
import { optionalAuthPlugin } from "@/route-macros/auth-macro";

import { getDetails } from "../open_api_helper";
import { BlogPostService } from "./service";

const openApiDetails = getDetails("blogPosts");

export const blogPostRoutes = new Elysia({
	name: "blog-post-routes",
	prefix: "/blog-posts",
})
	.use(optionalAuthPlugin)
	.use(elysiaModels)
	.use(globalErrorHandler)
	.get(
		"/",
		async ({ query, user, status }) => {
			const data = await BlogPostService.search(query, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSearch,
			query: "BlogPostSearchFilter",
			response: {
				200: "BlogPostSearchResult",
			},
		},
	)
	.get(
		"/:id",
		async ({ params, user, status }) => {
			const data = await BlogPostService.selectById(params.id, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSelectById,
			response: {
				200: "BlogPostDetails",
			},
		},
	)
	.post(
		"/",
		async ({ user, body, status }) => {
			const data = await BlogPostService.insert(body, user);
			return status(201, data);
		},
		{
			detail: openApiDetails.forInsert,
			body: "BlogPostInsertBody",
			response: {
				201: "BlogPost",
			},
			parse: BlogPostService.bodyParseMethod,
		},
	)
	.patch(
		"/:id",
		async ({ params, body, user, status }) => {
			const data = await BlogPostService.update(params.id, body, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forUpdate,
			body: "BlogPostUpdateBody",
			response: {
				200: "BlogPost",
			},
			parse: BlogPostService.bodyParseMethod,
		},
	)
	.delete(
		"/:id",
		async ({ params, user, status }) => {
			const res = await BlogPostService.delete(params.id, user);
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
			const data = await BlogPostService.toggleLike(params.id, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forToggleLike,
			response: {
				200: "BlogPostLikeResponse",
			},
		},
	);
