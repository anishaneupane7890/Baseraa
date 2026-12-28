import { afterAll, beforeAll, describe, expect, it } from "bun:test";

import { db } from "@orm/client";
import { user as userTable } from "@tables/auth";
import { blogPosts } from "@tables/blog";
import { eq, inArray } from "drizzle-orm";

import type { AuthSession } from "@/auth/typebox-types";
import { AuthUser, OptionalUser, SuperUser } from "@/auth/user_class";
import { BlogPostService } from "@/features/blog_posts/service";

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
			token: `blog-tok-${id}`,
			expiresAt: new Date(now.getTime() + 60 * 60 * 1000),
			createdAt: now,
			updatedAt: now,
			ipAddress: null,
			userAgent: null,
		},
	};
}

describe("Blog Posts Metadata Enrichment", () => {
	const suffix = crypto.randomUUID().slice(0, 8);
	const adminId = crypto.randomUUID();
	const normalUserId = crypto.randomUUID();

	const adminUser = new SuperUser(
		makeSession(adminId, `blog-admin-${suffix}@test.local`, "Blog Admin", "admin"),
	);
	const normalUser = new AuthUser(
		makeSession(normalUserId, `blog-user-${suffix}@test.local`, "Blog User", "user"),
	);
	const guestUser = new OptionalUser(null);

	const createdPostIds: string[] = [];

	beforeAll(async () => {
		const now = new Date();
		await db.insert(userTable).values([
			{
				id: adminId,
				name: "Blog Admin",
				email: `blog-admin-${suffix}@test.local`,
				emailVerified: true,
				role: "admin",
				createdAt: now,
				updatedAt: now,
			},
			{
				id: normalUserId,
				name: "Blog User",
				email: `blog-user-${suffix}@test.local`,
				emailVerified: true,
				role: "user",
				createdAt: now,
				updatedAt: now,
			},
		]);
	});

	afterAll(async () => {
		if (createdPostIds.length > 0) {
			await db.delete(blogPosts).where(inArray(blogPosts.id, createdPostIds));
		}
		await db.delete(userTable).where(inArray(userTable.id, [adminId, normalUserId]));
	});

	it("auto-derives excerpt, readTimeMinutes, and publishedAt on insert", async () => {
		const longContent = Array.from({ length: 420 }, (_, i) => `word${i}`).join(" ");

		const created = await BlogPostService.insert(
			{
				title: "Kathmandu Valley Market Outlook 2026",
				content: longContent,
				category: "buyer_guides",
			},
			adminUser,
		);
		createdPostIds.push(created.id);

		expect(created.category).toBe("buyer_guides");
		expect(created.excerpt.length).toBeGreaterThan(0);
		expect(created.excerpt.length).toBeLessThanOrEqual(200);
		expect(created.readTimeMinutes).toBe(3);
		expect(created.isFeatured).toBe(false);
		expect(created.status).toBe("published");
		expect(created.publishedAt).not.toBeNull();
	});

	it("creates draft with null publishedAt and hides it from non-admins", async () => {
		const draft = await BlogPostService.insert(
			{
				title: "Upcoming Financing Guide Draft",
				content: "Draft content about home loans in Nepal.",
				category: "financing",
				status: "draft",
			},
			adminUser,
		);
		createdPostIds.push(draft.id);

		expect(draft.status).toBe("draft");
		expect(draft.publishedAt).toBeNull();

		// Non-admin and guest cannot fetch draft by ID
		await expect(BlogPostService.selectById(draft.id, normalUser)).rejects.toThrow();
		await expect(BlogPostService.selectById(draft.id, guestUser)).rejects.toThrow();

		// Admin can fetch draft by ID
		const adminFetched = await BlogPostService.selectById(draft.id, adminUser);
		expect(adminFetched.id).toBe(draft.id);

		// Non-admin search hides drafts even if status=draft is passed
		const userSearch = await BlogPostService.search({ status: "draft" }, normalUser);
		expect(userSearch.data.some((p) => p.id === draft.id)).toBe(false);

		// Admin search with status=draft returns the draft
		const adminSearch = await BlogPostService.search({ status: "draft" }, adminUser);
		expect(adminSearch.data.some((p) => p.id === draft.id)).toBe(true);
	});

	it("unsets previous featured post when a new post is marked featured", async () => {
		const post1 = await BlogPostService.insert(
			{
				title: "Featured Post One",
				content: "First featured post content.",
				isFeatured: true,
			},
			adminUser,
		);
		createdPostIds.push(post1.id);
		expect(post1.isFeatured).toBe(true);

		const post2 = await BlogPostService.insert(
			{
				title: "Featured Post Two",
				content: "Second featured post content.",
				isFeatured: true,
			},
			adminUser,
		);
		createdPostIds.push(post2.id);
		expect(post2.isFeatured).toBe(true);

		const [refreshedPost1] = await db
			.select({ isFeatured: blogPosts.isFeatured })
			.from(blogPosts)
			.where(eq(blogPosts.id, post1.id));
		expect(refreshedPost1?.isFeatured).toBe(false);
	});
});
