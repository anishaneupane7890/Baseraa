import { blogPosts, postLikes } from "@database/tables";
import { db } from "@orm/client";
import { ilike } from "@orm/core";
import {
	blogPostSearchFilterSchema,
	type BlogPost,
	type BlogPostDetails,
	type BlogPostInsertBody,
	type BlogPostSearchFilter,
	type BlogPostSearchFilterTSchema,
	type BlogPostSearchResult,
	type BlogPostUpdateBody,
} from "@schemas/blog_post_models";
import type { InferOrderByMap, InferSearchFieldMap } from "@schemas/search_filters";
import type { ToggleLikeResponse } from "@schemas/utility_types";
import { and, eq, sql, type AnyColumn } from "drizzle-orm";
import type { ContentType } from "elysia/types";

import type { AppUser, AuthUser } from "@/auth/user_class";

import {
	BaseService,
	qualifiedCol,
	type BaseTable,
	type InsertPrepare,
	type SqlQuery,
} from "../base_service";

function getBlogPostExtraFields(user: AppUser, postIdCol: AnyColumn = blogPosts.id) {
	return {
		likesCount:
			sql<number>`(select count(*) from ${postLikes} where ${qualifiedCol(postLikes.postId)} = ${qualifiedCol(postIdCol)})`
				.mapWith(Number)
				.as("likesCount"),
		isLiked: user.id
			? sql<boolean>`exists(select 1 from ${postLikes} where ${qualifiedCol(postLikes.postId)} = ${qualifiedCol(postIdCol)} and ${qualifiedCol(postLikes.userId)} = ${user.id})`
					.mapWith(Boolean)
					.as("isLiked")
			: sql<boolean>`false`.mapWith(Boolean).as("isLiked"),
	};
}

class _BlogPostService extends BaseService<
	BlogPostInsertBody,
	BlogPostUpdateBody,
	BlogPost,
	BlogPostDetails,
	BlogPostSearchResult,
	BlogPostSearchFilterTSchema,
	BlogPostSearchFilter
> {
	constructor() {
		super("blog_posts", blogPostSearchFilterSchema);
	}

	override get table(): BaseTable {
		return blogPosts;
	}

	override get bodyParseMethod(): ContentType {
		return "multipart/form-data";
	}

	override getSearchMap(query: string): InferSearchFieldMap<BlogPostSearchFilterTSchema> {
		return {
			title: ilike(blogPosts.title, query),
			content: ilike(blogPosts.content, query),
		};
	}

	override get orderFieldMap(): InferOrderByMap<BlogPostSearchFilterTSchema> {
		return {
			created_at: blogPosts.createdAt,
			title: blogPosts.title,
		};
	}

	override async insertImpl(
		data: InsertPrepare<BlogPostInsertBody>,
		user: AuthUser,
	): Promise<void> {
		user.ensureAdmin({ operation: "insert blog_posts" });

		const images = data.images ? await this.saveAllFiles(data.images, user) : [];

		await db.insert(blogPosts).values({
			id: data.id,
			createdAt: data.createdAt,
			updatedAt: data.updatedAt,
			authorId: user.id,
			title: data.title,
			content: data.content,
			images,
		});
	}

	override async updateImpl(id: string, data: BlogPostUpdateBody, user: AuthUser): Promise<void> {
		user.ensureAdmin({ operation: "update blog_posts" });
		const existing = await this.selectById(id, user);

		const newImages = data.images ? await this.saveAllFiles(data.images, user) : undefined;

		await db
			.update(blogPosts)
			.set({
				...(data.title !== undefined ? { title: data.title } : {}),
				...(data.content !== undefined ? { content: data.content } : {}),
				...(newImages !== undefined ? { images: newImages } : {}),
			})
			.where(eq(blogPosts.id, id));

		if (newImages && existing.images.length > 0) {
			await this.deleteAllFiles(existing.images, user);
		}
	}

	override async deleteImpl(id: string, user: AuthUser): Promise<void> {
		user.ensureAdmin({ operation: "delete blog_posts" });
		const existing = await this.selectById(id, user);

		await db.delete(blogPosts).where(eq(blogPosts.id, id));

		if (existing.images.length > 0) {
			await this.deleteAllFiles(existing.images, user);
		}
	}

	override async selectByIdImpl(
		id: string,
		user: AppUser,
		baseConditions: SqlQuery[] = [],
	): Promise<BlogPostDetails | undefined> {
		return await db.query.blogPosts.findFirst({
			where: and(eq(blogPosts.id, id), ...baseConditions),
			extras: (fields) => getBlogPostExtraFields(user, fields.id),
			with: {
				author: true,
			},
		});
	}

	override async search(
		filters: BlogPostSearchFilter,
		user: AppUser,
		baseConditions: SqlQuery[] = [],
	): Promise<BlogPostSearchResult> {
		const conditions: SqlQuery[] = [
			...baseConditions,
			this.buildTimeRangeCondition(blogPosts.createdAt, filters.timeRange),
		];

		const dbFilters = this.buildDbFilters(filters, conditions);

		const [data, count] = await Promise.all([
			db.query.blogPosts.findMany({
				...dbFilters,
				extras: (fields) => getBlogPostExtraFields(user, fields.id),
				with: {
					author: true,
				},
			}),
			db.$count(blogPosts, dbFilters.where),
		]);

		const meta = this.getMeta(filters, count);
		return { data, meta };
	}

	async toggleLike(postId: string, user: AppUser): Promise<ToggleLikeResponse> {
		user.ensureLoggedIn();
		await this.ensureExists(postId, {
			user: user.errorContext,
			operation: "toggle blog post like",
		});

		return await db.transaction(async (tx) => {
			const deleted = await tx
				.delete(postLikes)
				.where(and(eq(postLikes.postId, postId), eq(postLikes.userId, user.id)))
				.returning({ postId: postLikes.postId });

			let isLiked: boolean;
			if (deleted.length > 0) {
				isLiked = false;
			} else {
				await tx.insert(postLikes).values({ postId, userId: user.id });
				isLiked = true;
			}

			const likesCount = await tx.$count(postLikes, eq(postLikes.postId, postId));
			return { isLiked, newLikes: likesCount };
		});
	}
}

export const BlogPostService = new _BlogPostService();
