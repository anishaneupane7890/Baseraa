import { properties, propertyCommentLikes, propertyComments } from "@database/tables";
import { db } from "@orm/client";
import { ilike } from "@orm/core";
import {
	propertyCommentSearchFilterSchema,
	type PropertyComment,
	type PropertyCommentDetails,
	type PropertyCommentInsertBody,
	type PropertyCommentSearchFilter,
	type PropertyCommentSearchFilterTSchema,
	type PropertyCommentSearchResult,
	type PropertyCommentUpdateBody,
} from "@schemas/property_comment_models";
import type { InferOrderByMap, InferSearchFieldMap } from "@schemas/search_filters";
import type { ToggleLikeResponse } from "@schemas/utility_types";
import { and, eq, sql, type AnyColumn } from "drizzle-orm";

import type { AppUser, AuthUser } from "@/auth/user_class";
import { BadRequestError, ForbiddenError } from "@/error_handler";

import {
	BaseService,
	checkIdExists,
	qualifiedCol,
	type BaseTable,
	type InsertPrepare,
	type SqlQuery,
} from "../base_service";

export function getPropertyCommentExtraFields(
	user: AppUser,
	commentIdCol: AnyColumn = propertyComments.id,
) {
	return {
		totalLikes:
			sql<number>`(select count(*) from ${propertyCommentLikes} where ${qualifiedCol(propertyCommentLikes.commentId)} = ${qualifiedCol(commentIdCol)})`
				.mapWith(Number)
				.as("totalLikes"),
		isLiked: user.id
			? sql<boolean>`exists(select 1 from ${propertyCommentLikes} where ${qualifiedCol(propertyCommentLikes.commentId)} = ${qualifiedCol(commentIdCol)} and ${qualifiedCol(propertyCommentLikes.userId)} = ${user.id})`
					.mapWith(Boolean)
					.as("isLiked")
			: sql<boolean>`false`.mapWith(Boolean).as("isLiked"),
	};
}

class _PropertyCommentService extends BaseService<
	PropertyCommentInsertBody,
	PropertyCommentUpdateBody,
	PropertyComment,
	PropertyCommentDetails,
	PropertyCommentSearchResult,
	PropertyCommentSearchFilterTSchema,
	PropertyCommentSearchFilter
> {
	constructor() {
		super("property_comments", propertyCommentSearchFilterSchema);
	}

	override get table(): BaseTable {
		return propertyComments;
	}

	override getSearchMap(query: string): InferSearchFieldMap<PropertyCommentSearchFilterTSchema> {
		return {
			body: ilike(propertyComments.body, query),
		};
	}

	override get orderFieldMap(): InferOrderByMap<PropertyCommentSearchFilterTSchema> {
		return {
			created_at: propertyComments.createdAt,
		};
	}

	override async insertImpl(
		data: InsertPrepare<PropertyCommentInsertBody>,
		user: AuthUser,
	): Promise<void> {
		const propertyExists = await checkIdExists(properties, data.propertyId);
		if (!propertyExists) {
			throw BadRequestError("The selected property does not exist", {
				user: user.errorContext,
				cause: `Property ${data.propertyId} not found`,
				operation: "insert property_comments",
			});
		}

		if (data.parentId) {
			const parentExists = await checkIdExists(propertyComments, data.parentId);
			if (!parentExists) {
				throw BadRequestError("The parent comment does not exist", {
					user: user.errorContext,
					cause: `Parent comment ${data.parentId} not found`,
					operation: "insert property_comments",
				});
			}
		}

		await db.insert(propertyComments).values({
			...data,
			userId: user.id,
		});
	}

	override async updateImpl(
		id: string,
		data: PropertyCommentUpdateBody,
		user: AuthUser,
	): Promise<void> {
		const condition = user.isAdmin()
			? eq(propertyComments.id, id)
			: and(eq(propertyComments.id, id), eq(propertyComments.userId, user.id));

		const updated = await db
			.update(propertyComments)
			.set(data)
			.where(condition)
			.returning({ id: propertyComments.id });

		if (updated.length === 0) {
			throw ForbiddenError("You can only edit your own comments", {
				user: user.errorContext,
				operation: "update property_comments",
			});
		}
	}

	override async deleteImpl(id: string, user: AuthUser): Promise<void> {
		const condition = user.isAdmin()
			? eq(propertyComments.id, id)
			: and(eq(propertyComments.id, id), eq(propertyComments.userId, user.id));

		const deleted = await db
			.delete(propertyComments)
			.where(condition)
			.returning({ id: propertyComments.id });

		if (deleted.length === 0) {
			throw ForbiddenError("You can only delete your own comments", {
				user: user.errorContext,
				operation: "delete property_comments",
			});
		}
	}

	override async selectByIdImpl(
		id: string,
		user: AppUser,
		_baseConditions?: SqlQuery[],
	): Promise<PropertyCommentDetails | undefined> {
		return await db.query.propertyComments.findFirst({
			where: eq(propertyComments.id, id),
			extras: (fields) => getPropertyCommentExtraFields(user, fields.id),
			with: {
				replies: {
					orderBy: (replies, { asc }) => [asc(replies.createdAt)],
					extras: (fields) => getPropertyCommentExtraFields(user, fields.id),
					with: {
						author: true,
					},
				},
				author: true,
			},
		});
	}

	override async search(
		_filters: PropertyCommentSearchFilter,
		_user: AppUser,
		_baseConditions: SqlQuery[] = [],
	): Promise<PropertyCommentSearchResult> {
		throw BadRequestError("Comments cannot be searched directly");
	}

	async toggleLike(commentId: string, user: AppUser): Promise<ToggleLikeResponse> {
		user.ensureLoggedIn();
		await this.ensureExists(commentId, {
			user: user.errorContext,
			operation: "toggle property comment like",
		});

		return await db.transaction(async (tx) => {
			const deleted = await tx
				.delete(propertyCommentLikes)
				.where(
					and(
						eq(propertyCommentLikes.commentId, commentId),
						eq(propertyCommentLikes.userId, user.id),
					),
				)
				.returning({ commentId: propertyCommentLikes.commentId });

			let isLiked: boolean;
			if (deleted.length > 0) {
				isLiked = false;
			} else {
				await tx.insert(propertyCommentLikes).values({ commentId, userId: user.id });
				isLiked = true;
			}

			const likesCount = await tx.$count(
				propertyCommentLikes,
				eq(propertyCommentLikes.commentId, commentId),
			);
			return { isLiked, newLikes: likesCount };
		});
	}
}

export const PropertyCommentService = new _PropertyCommentService();
