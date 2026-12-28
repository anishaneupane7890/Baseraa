import { appointments } from "@database/tables/appointments";
import { session, user as userTable } from "@database/tables/auth";
import { blogPosts } from "@database/tables/blog";
import {
	bookingReservations,
	ownershipTransfers,
	propertyBookings,
} from "@database/tables/buyer_seller";
import { properties } from "@database/tables/properties";
import { BadRequestError, NotFoundError } from "@error";
import { db } from "@orm/client";
import { ilike } from "@orm/core";
import type {
	AdminBanUserBody,
	AdminDashboardStats,
	AdminUpdateUserRoleBody,
	AdminUser,
	AdminUserSearchFilter,
	AdminUserSearchResult,
} from "@schemas/admin_models";
import { and, asc, desc, eq, isNull, or, type SQL } from "drizzle-orm";

import type { AdminUser as AdminAuthUser } from "@/auth/user_class";

class _AdminService {
	async getStats(admin: AdminAuthUser): Promise<AdminDashboardStats> {
		admin.ensureAdmin({ operation: "admin get stats" });

		const [
			totalUsers,
			adminUsers,
			bannedUsers,
			totalProperties,
			availableProperties,
			bookedProperties,
			soldProperties,
			activeReservations,
			activeBookings,
			pendingCancelRequests,
			pendingAdminTransferReviews,
			pendingPayoutReleases,
			completedTransfers,
			totalAppointments,
			pendingAppointments,
			approvedAppointments,
			totalBlogPosts,
			publishedBlogPosts,
			draftBlogPosts,
		] = await Promise.all([
			db.$count(userTable),
			db.$count(userTable, eq(userTable.role, "admin")),
			db.$count(userTable, eq(userTable.banned, true)),

			db.$count(properties, isNull(properties.deletedAt)),
			db.$count(
				properties,
				and(isNull(properties.deletedAt), eq(properties.status, "available")),
			),
			db.$count(
				properties,
				and(isNull(properties.deletedAt), eq(properties.status, "booked")),
			),
			db.$count(properties, and(isNull(properties.deletedAt), eq(properties.status, "sold"))),

			db.$count(bookingReservations, eq(bookingReservations.bookingStatus, "reserved")),
			db.$count(propertyBookings, isNull(propertyBookings.cancelledAt)),
			db.$count(
				propertyBookings,
				and(
					eq(propertyBookings.cancelRequested, true),
					isNull(propertyBookings.cancelledAt),
				),
			),
			db.$count(
				ownershipTransfers,
				and(
					eq(ownershipTransfers.sellerVerified, true),
					eq(ownershipTransfers.buyerVerified, true),
					eq(ownershipTransfers.adminStatus, "pending"),
				),
			),
			db.$count(
				ownershipTransfers,
				and(
					eq(ownershipTransfers.sellerVerified, true),
					eq(ownershipTransfers.buyerVerified, true),
					eq(ownershipTransfers.payoutReleased, false),
				),
			),
			db.$count(ownershipTransfers, eq(ownershipTransfers.payoutReleased, true)),

			db.$count(appointments),
			db.$count(appointments, eq(appointments.status, "pending")),
			db.$count(appointments, eq(appointments.status, "approved")),

			db.$count(blogPosts),
			db.$count(blogPosts, eq(blogPosts.status, "published")),
			db.$count(blogPosts, eq(blogPosts.status, "draft")),
		]);

		return {
			users: {
				total: totalUsers,
				admins: adminUsers,
				banned: bannedUsers,
			},
			properties: {
				total: totalProperties,
				available: availableProperties,
				booked: bookedProperties,
				sold: soldProperties,
			},
			escrow: {
				activeReservations,
				activeBookings,
				pendingCancelRequests,
				pendingAdminTransferReviews,
				pendingPayoutReleases,
				completedTransfers,
			},
			appointments: {
				total: totalAppointments,
				pending: pendingAppointments,
				approved: approvedAppointments,
			},
			blogPosts: {
				total: totalBlogPosts,
				published: publishedBlogPosts,
				drafts: draftBlogPosts,
			},
		};
	}

	async listUsers(
		filters: AdminUserSearchFilter,
		admin: AdminAuthUser,
	): Promise<AdminUserSearchResult> {
		admin.ensureAdmin({ operation: "admin list users" });

		const conditions: SQL[] = [];

		if (filters.searchQuery && filters.searchQuery.trim().length > 0) {
			const pattern = `%${filters.searchQuery.trim()}%`;
			if (filters.searchField === "name") {
				conditions.push(ilike(userTable.name, pattern));
			} else if (filters.searchField === "email") {
				conditions.push(ilike(userTable.email, pattern));
			} else {
				const searchCond = or(
					ilike(userTable.name, pattern),
					ilike(userTable.email, pattern),
				);
				if (searchCond) conditions.push(searchCond);
			}
		}

		if (filters.role != null) {
			conditions.push(eq(userTable.role, filters.role));
		}

		if (filters.banned != null) {
			if (filters.banned) {
				conditions.push(eq(userTable.banned, true));
			} else {
				const notBannedCond = or(eq(userTable.banned, false), isNull(userTable.banned));
				if (notBannedCond) conditions.push(notBannedCond);
			}
		}

		const where = conditions.length > 0 ? and(...conditions) : undefined;

		const sortColumn =
			filters.SortField === "name"
				? userTable.name
				: filters.SortField === "email"
					? userTable.email
					: userTable.createdAt;
		const orderBy =
			filters.orderByDirection === "ascending" ? asc(sortColumn) : desc(sortColumn);

		const page = filters.page ?? 1;
		const limit = filters.limit ?? 20;
		const offset = (page - 1) * limit;

		const [data, total] = await Promise.all([
			db.select().from(userTable).where(where).orderBy(orderBy).limit(limit).offset(offset),
			db.$count(userTable, where),
		]);

		const totalPages = Math.ceil(total / limit);

		return {
			data,
			meta: {
				totalItems: total,
				page,
				limit,
				totalPages,
				hasNextPage: page < totalPages,
				hasPreviousPage: page > 1,
			},
		};
	}

	async setUserBan(
		targetUserId: string,
		body: AdminBanUserBody,
		admin: AdminAuthUser,
	): Promise<AdminUser> {
		admin.ensureAdmin({ operation: "admin ban user" });

		if (targetUserId === admin.id) {
			throw BadRequestError("You cannot ban or unban your own account.", {
				user: admin.errorContext,
				operation: "admin ban user",
			});
		}

		const [existing] = await db
			.select()
			.from(userTable)
			.where(eq(userTable.id, targetUserId))
			.limit(1);

		if (!existing) {
			throw NotFoundError(`User with id ${targetUserId} not found`, {
				user: admin.errorContext,
				operation: "admin ban user",
			});
		}

		const updated = await db.transaction(async (tx) => {
			const [row] = await tx
				.update(userTable)
				.set({
					banned: body.banned,
					banReason: body.banned ? (body.banReason ?? null) : null,
					banExpires: body.banned ? (body.banExpires ?? null) : null,
					updatedAt: new Date(),
				})
				.where(eq(userTable.id, targetUserId))
				.returning();

			if (body.banned) {
				await tx.delete(session).where(eq(session.userId, targetUserId));
			}

			return row;
		});

		if (!updated) {
			throw NotFoundError(`User with id ${targetUserId} not found`, {
				user: admin.errorContext,
				operation: "admin ban user",
			});
		}

		return updated;
	}

	async setUserRole(
		targetUserId: string,
		body: AdminUpdateUserRoleBody,
		admin: AdminAuthUser,
	): Promise<AdminUser> {
		admin.ensureAdmin({ operation: "admin update user role" });

		if (targetUserId === admin.id && body.role !== "admin") {
			throw BadRequestError("You cannot demote your own admin account.", {
				user: admin.errorContext,
				operation: "admin update user role",
			});
		}

		const [existing] = await db
			.select()
			.from(userTable)
			.where(eq(userTable.id, targetUserId))
			.limit(1);

		if (!existing) {
			throw NotFoundError(`User with id ${targetUserId} not found`, {
				user: admin.errorContext,
				operation: "admin update user role",
			});
		}

		const [updated] = await db
			.update(userTable)
			.set({
				role: body.role,
				updatedAt: new Date(),
			})
			.where(eq(userTable.id, targetUserId))
			.returning();

		if (!updated) {
			throw NotFoundError(`User with id ${targetUserId} not found`, {
				user: admin.errorContext,
				operation: "admin update user role",
			});
		}

		return updated;
	}
}

export const AdminService = new _AdminService();
