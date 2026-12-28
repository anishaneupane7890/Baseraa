import { afterAll, beforeAll, describe, expect, it } from "bun:test";

import { db } from "@orm/client";
import { session as sessionTable, user as userTable } from "@tables/auth";
import { eq, inArray } from "drizzle-orm";
import { Elysia } from "elysia";

import type { AuthSession } from "@/auth/typebox-types";
import { AuthUser, SuperUser, type AdminUser } from "@/auth/user_class";
import { adminRoutes } from "@/features/admin/routes";
import { AdminService } from "@/features/admin/service";

const testApp = new Elysia({ normalize: "typebox" }).use(adminRoutes);

function makeSession(id: string, email: string, name: string, role: "user" | "admin"): AuthSession {
	const now = new Date();
	return {
		user: {
			id,
			email,
			name,
			role,
			emailVerified: true,
			image: null,
			createdAt: now,
			updatedAt: now,
		},
		session: {
			id: crypto.randomUUID(),
			userId: id,
			token: `admin-tok-${id}`,
			expiresAt: new Date(now.getTime() + 60 * 60 * 1000),
			createdAt: now,
			updatedAt: now,
			ipAddress: null,
			userAgent: null,
		},
	};
}

describe("Admin Module (/admin/*)", () => {
	const suffix = crypto.randomUUID().slice(0, 8);
	const adminId = crypto.randomUUID();
	const normalUserId = crypto.randomUUID();
	const targetUserId = crypto.randomUUID();
	const targetEmail = `admin-target-${suffix}@test.local`;

	const adminUser = new SuperUser(
		makeSession(adminId, `admin-primary-${suffix}@test.local`, "Primary Admin", "admin"),
	) as AdminUser;
	const normalUser = new AuthUser(
		makeSession(normalUserId, `admin-normal-${suffix}@test.local`, "Normal User", "user"),
	);

	beforeAll(async () => {
		const now = new Date();
		await db.insert(userTable).values([
			{
				id: adminId,
				name: "Primary Admin",
				email: `admin-primary-${suffix}@test.local`,
				emailVerified: true,
				role: "admin",
				createdAt: now,
				updatedAt: now,
			},
			{
				id: normalUserId,
				name: "Normal User",
				email: `admin-normal-${suffix}@test.local`,
				emailVerified: true,
				role: "user",
				createdAt: now,
				updatedAt: now,
			},
			{
				id: targetUserId,
				name: "Target User",
				email: targetEmail,
				emailVerified: true,
				role: "user",
				createdAt: now,
				updatedAt: now,
			},
		]);

		await db.insert(sessionTable).values({
			id: crypto.randomUUID(),
			userId: targetUserId,
			token: `target-session-${suffix}`,
			expiresAt: new Date(Date.now() + 60 * 60 * 1000),
			createdAt: now,
			updatedAt: now,
		});
	});

	afterAll(async () => {
		await db
			.delete(userTable)
			.where(inArray(userTable.id, [adminId, normalUserId, targetUserId]));
	});

	it("blocks unauthenticated route requests and non-admin service calls", async () => {
		const unauthRes = await testApp.handle(new Request("http://localhost/admin/stats"));
		expect([401, 403]).toContain(unauthRes.status);

		await expect(AdminService.getStats(normalUser as unknown as AdminUser)).rejects.toThrow();
	});

	it("returns aggregated dashboard stats for admin", async () => {
		const stats = await AdminService.getStats(adminUser);

		expect(stats.users.total).toBeGreaterThanOrEqual(3);
		expect(stats.users.admins).toBeGreaterThanOrEqual(1);
		expect(typeof stats.properties.total).toBe("number");
		expect(typeof stats.escrow.activeReservations).toBe("number");
		expect(typeof stats.appointments.total).toBe("number");
		expect(typeof stats.blogPosts.total).toBe("number");
	});

	it("lists and filters users by searchQuery and role", async () => {
		const result = await AdminService.listUsers(
			{
				searchQuery: targetEmail,
				role: "user",
			},
			adminUser,
		);

		expect(result.meta.totalItems).toBe(1);
		expect(result.data[0]?.id).toBe(targetUserId);
	});

	it("bans and unbans a user, revokes sessions on ban, and forbids self-ban", async () => {
		// Self-ban forbidden
		await expect(
			AdminService.setUserBan(adminId, { banned: true, banReason: "Self test" }, adminUser),
		).rejects.toThrow();

		// Ban target user
		const bannedUser = await AdminService.setUserBan(
			targetUserId,
			{ banned: true, banReason: "Spam" },
			adminUser,
		);
		expect(bannedUser.banned).toBe(true);
		expect(bannedUser.banReason).toBe("Spam");

		// Verify sessions were revoked
		const remainingSessions = await db.$count(
			sessionTable,
			eq(sessionTable.userId, targetUserId),
		);
		expect(remainingSessions).toBe(0);

		// Unban target user
		const unbannedUser = await AdminService.setUserBan(
			targetUserId,
			{ banned: false },
			adminUser,
		);
		expect(unbannedUser.banned).toBe(false);
		expect(unbannedUser.banReason).toBeNull();
	});

	it("toggles user role and forbids self-demote", async () => {
		// Self-demote forbidden
		await expect(
			AdminService.setUserRole(adminId, { role: "user" }, adminUser),
		).rejects.toThrow();

		// Promote target user to admin
		const promoted = await AdminService.setUserRole(targetUserId, { role: "admin" }, adminUser);
		expect(promoted.role).toBe("admin");

		// Demote back to user
		const demoted = await AdminService.setUserRole(targetUserId, { role: "user" }, adminUser);
		expect(demoted.role).toBe("user");
	});
});
