import { elysiaModels } from "@schemas/elysia_models";
import Elysia from "elysia";

import { globalErrorHandler } from "@/error_handler";
import { optionalAuthPlugin } from "@/route-macros/auth-macro";

import { getDetails } from "../open_api_helper";
import { PropertyService } from "./service";

const openApiDetails = getDetails("properties");

export const propertyRoutes = new Elysia({
	name: "property-routes",
	prefix: "/properties",
})
	.use(optionalAuthPlugin)
	.use(elysiaModels)
	.use(globalErrorHandler)
	.get(
		"/",
		async ({ query, user, status }) => {
			const data = await PropertyService.search(query, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSearch,
			query: "PropertySearchFilter",
			response: {
				200: "PropertySearchResult",
			},
		},
	)
	.get(
		"/:id",
		async ({ params, user, status }) => {
			const data = await PropertyService.selectById(params.id, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSelectById,
			response: {
				200: "PropertyDetails",
			},
		},
	)
	.post(
		"/",
		async ({ user, body, status }) => {
			const data = await PropertyService.insert(body, user);
			return status(201, data);
		},
		{
			detail: openApiDetails.forInsert,
			body: "PropertyInsertBody",
			response: {
				201: "Property",
			},
			parse: PropertyService.bodyParseMethod,
		},
	)
	.patch(
		"/:id",
		async ({ params, body, user, status }) => {
			const data = await PropertyService.update(params.id, body, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forUpdate,
			body: "PropertyUpdateBody",
			response: {
				200: "Property",
			},
			parse: PropertyService.bodyParseMethod,
		},
	)
	.delete(
		"/:id",
		async ({ params, user, status }) => {
			const res = await PropertyService.delete(params.id, user);
			return status(200, res);
		},
		{
			detail: openApiDetails.forDelete,
			response: {
				200: "DeleteResponse",
			},
		},
	);
