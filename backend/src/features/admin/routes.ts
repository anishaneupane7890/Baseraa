import { adminElysiaModels } from "@schemas/admin_models";
import { elysiaModels } from "@schemas/elysia_models";
import Elysia from "elysia";

import { globalErrorHandler } from "@/error_handler";
import { adminOnlyProtection } from "@/route-macros/auth-macro";

import { AdminService } from "./service";

const ADMIN_TAGS = ["Admin Releted routes"];

export const adminRoutes = new Elysia({
	name: "admin-routes",
	prefix: "/admin",
})
	.use(adminOnlyProtection)
	.use(elysiaModels)
	.use(adminElysiaModels)
	.use(globalErrorHandler)
	.get(
		"/stats",
		async ({ user, status }) => {
			const data = await AdminService.getStats(user);
			return status(200, data);
		},
		{
			detail: {
				summary: "Get admin dashboard statistics",
				description:
					"Returns aggregated platform metrics across users, properties, escrow, appointments, and blog posts.",
				tags: ADMIN_TAGS,
				operationId: "getAdminStats",
			},
			response: {
				200: "AdminDashboardStats",
			},
		},
	)
	.get(
		"/users",
		async ({ query, user, status }) => {
			const data = await AdminService.listUsers(query, user);
			return status(200, data);
		},
		{
			detail: {
				summary: "List and search users",
				description:
					"Returns a paginated list of users with optional search, role, and ban filters.",
				tags: ADMIN_TAGS,
				operationId: "listAdminUsers",
			},
			query: "AdminUserSearchFilter",
			response: {
				200: "AdminUserSearchResult",
			},
		},
	)
	.patch(
		"/users/:id/ban",
		async ({ params, body, user, status }) => {
			const data = await AdminService.setUserBan(params.id, body, user);
			return status(200, data);
		},
		{
			detail: {
				summary: "Ban or unban a user",
				description:
					"Updates a user's ban status and revokes active sessions when banning. Self-ban is forbidden.",
				tags: ADMIN_TAGS,
				operationId: "setAdminUserBan",
			},
			params: "IdParam",
			body: "AdminBanUserBody",
			response: {
				200: "AdminUser",
			},
		},
	)
	.patch(
		"/users/:id/role",
		async ({ params, body, user, status }) => {
			const data = await AdminService.setUserRole(params.id, body, user);
			return status(200, data);
		},
		{
			detail: {
				summary: "Update a user's role",
				description:
					"Promotes or demotes a user between 'user' and 'admin'. Self-demotion is forbidden.",
				tags: ADMIN_TAGS,
				operationId: "setAdminUserRole",
			},
			params: "IdParam",
			body: "AdminUpdateUserRoleBody",
			response: {
				200: "AdminUser",
			},
		},
	);
