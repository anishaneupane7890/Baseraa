import Elysia, { t } from "elysia";

import {
	buildOrderByFieldEnum,
	buildSearchFieldEnum,
	buildSearchFilterSchema,
} from "./search_filters";
import {
	baseSelectSchemaProperties,
	booleanIndicator,
	dateTime,
	numericValue,
	optional,
	Ref,
	withPagination,
	type Infer,
} from "./utility_types";

export const adminUserRoleSchema = t.UnionEnum(["user", "admin"] as const, {
	$id: "AdminUserRole",
	description: "Role assignable to a user by an admin",
});
export type AdminUserRole = Infer<typeof adminUserRoleSchema>;

export const adminDashboardStatsSchema = t.Object(
	{
		users: t.Object({
			total: numericValue({ description: "Total registered users" }),
			admins: numericValue({ description: "Total admin users" }),
			banned: numericValue({ description: "Total banned users" }),
		}),
		properties: t.Object({
			total: numericValue({ description: "Total active (non-deleted) properties" }),
			available: numericValue({ description: "Total available properties" }),
			booked: numericValue({ description: "Total booked properties" }),
			sold: numericValue({ description: "Total sold properties" }),
		}),
		escrow: t.Object({
			activeReservations: numericValue({
				description: "Count of active (reserved) booking reservations",
			}),
			activeBookings: numericValue({
				description: "Count of active (non-cancelled) property bookings",
			}),
			pendingCancelRequests: numericValue({
				description: "Count of bookings with pending cancellation requests",
			}),
			pendingAdminTransferReviews: numericValue({
				description:
					"Count of dual-verified ownership transfers awaiting admin verification",
			}),
			pendingPayoutReleases: numericValue({
				description: "Count of dual-verified ownership transfers awaiting payout release",
			}),
			completedTransfers: numericValue({
				description: "Count of ownership transfers with payout released",
			}),
		}),
		appointments: t.Object({
			total: numericValue({ description: "Total scheduled appointments" }),
			pending: numericValue({ description: "Count of pending appointments" }),
			approved: numericValue({ description: "Count of approved appointments" }),
		}),
		blogPosts: t.Object({
			total: numericValue({ description: "Total blog posts" }),
			published: numericValue({ description: "Total published blog posts" }),
			drafts: numericValue({ description: "Total draft blog posts" }),
		}),
	},
	{
		$id: "AdminDashboardStats",
		description: "Aggregated platform statistics for the admin dashboard",
	},
);

export type AdminDashboardStats = Infer<typeof adminDashboardStatsSchema>;

export const adminUserSchema = t.Object(
	{
		...baseSelectSchemaProperties,
		name: t.String({ description: "Full name of the user" }),
		email: t.String({ description: "Email address of the user" }),
		emailVerified: booleanIndicator("whether the user has verified their email"),
		image: optional(t.String({ description: "Profile image URL or storage key" })),
		whatsappNumber: optional(t.String({ description: "WhatsApp contact number" })),
		role: t.String({ description: "User role (user or admin)" }),
		banned: optional(booleanIndicator("whether the user is currently banned")),
		banReason: optional(t.String({ description: "Reason for banning the user" })),
		banExpires: optional(dateTime("ban expiration")),
	},
	{
		$id: "AdminUser",
		description: "User record exposed to administrators",
	},
);

export type AdminUser = Infer<typeof adminUserSchema>;

export const adminUserSearchResultSchema = withPagination(adminUserSchema);
export type AdminUserSearchResult = Infer<typeof adminUserSearchResultSchema>;

export const adminUserSearchFields = ["name", "email"] as const;
export type AdminUserSearchFields = (typeof adminUserSearchFields)[number];

export const adminUserOrderByFields = ["created_at", "name", "email"] as const;
export type AdminUserOrderByFields = (typeof adminUserOrderByFields)[number];

export const adminUserSearchFieldSchema = buildSearchFieldEnum(adminUserSearchFields, {
	itemName: "adminUser",
});

export const adminUserOrderByFieldSchema = buildOrderByFieldEnum(adminUserOrderByFields, {
	itemName: "adminUser",
});

const _adminUserSearchFilterSchema = buildSearchFilterSchema({
	itemName: "adminUser",
	searchFields: adminUserSearchFieldSchema,
	orderByFields: adminUserOrderByFieldSchema,
	queryExamples: ["ram@example.com", "Sita"],
});

export const adminUserSearchFilterSchema = t.Object(
	{
		..._adminUserSearchFilterSchema.properties,
		role: optional(Ref(adminUserRoleSchema)),
		banned: optional(booleanIndicator("filter users by banned status")),
	},
	{
		$id: "AdminUserSearchFilter",
		title: "AdminUserSearchFilter",
		description: "The search filter for AdminUser",
	},
);

export type AdminUserSearchFilter = Infer<typeof adminUserSearchFilterSchema>;
export type AdminUserSearchFilterTSchema = typeof adminUserSearchFilterSchema;

export const adminBanUserBodySchema = t.Object(
	{
		banned: booleanIndicator("whether to ban (true) or unban (false) the user"),
		banReason: optional(
			t.String({
				maxLength: 500,
				description: "Optional reason for banning the user",
				examples: ["Repeated policy violations"],
			}),
		),
		banExpires: optional(dateTime("ban expiration")),
	},
	{
		$id: "AdminBanUserBody",
		description: "Payload to ban or unban a user",
	},
);

export type AdminBanUserBody = Infer<typeof adminBanUserBodySchema>;

export const adminUpdateUserRoleBodySchema = t.Object(
	{
		role: Ref(adminUserRoleSchema),
	},
	{
		$id: "AdminUpdateUserRoleBody",
		description: "Payload to update a user's role",
	},
);

export type AdminUpdateUserRoleBody = Infer<typeof adminUpdateUserRoleBodySchema>;

export const adminElysiaModels = new Elysia({
	name: "admin-models",
}).model({
	AdminUserRole: adminUserRoleSchema,
	AdminDashboardStats: adminDashboardStatsSchema,
	AdminUser: adminUserSchema,
	AdminUserSearchResult: adminUserSearchResultSchema,
	AdminUserSearchFilter: adminUserSearchFilterSchema,
	AdminUserSearchField: adminUserSearchFieldSchema,
	AdminUserSortField: adminUserOrderByFieldSchema,
	AdminBanUserBody: adminBanUserBodySchema,
	AdminUpdateUserRoleBody: adminUpdateUserRoleBodySchema,
});
