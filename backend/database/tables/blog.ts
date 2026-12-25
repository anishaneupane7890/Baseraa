import {
	getBaseColumns,
	getTimeStampColumns,
	index,
	jsonb,
	pgTable,
	primaryKey,
	text,
	uuid,
} from "@orm/core";
import { sql } from "drizzle-orm";

import { user } from "./auth";

export const blogPosts = pgTable(
	"blog_posts",
	{
		...getBaseColumns(),

		authorId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),

		title: text("title").notNull(),
		content: text("content").notNull().default(""),

		images: jsonb("image_urls").$type<string[]>().default([]).notNull(),
	},
	(t) => [
		index("posts_user_id_idx").on(t.authorId),
		index("posts_fts_idx").using(
			"gin",
			sql`to_tsvector('english', coalesce(${t.title}, '') || ' ' || coalesce(${t.content}, ''))`,
		),
		index("posts_title_idx").on(t.title),
	],
);

export type BlogPostDbInsert = typeof blogPosts.$inferInsert;
export type BlogPostDbSelect = typeof blogPosts.$inferSelect;
export type BlogPostDbUpdate = Partial<BlogPostDbInsert>;

export const postLikes = pgTable(
	"post_likes",
	{
		...getTimeStampColumns(),
		postId: uuid("post_id")
			.notNull()
			.references(() => blogPosts.id, { onDelete: "cascade" }),

		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
	},
	(t) => [primaryKey({ name: "pk_post_likes", columns: [t.postId, t.userId] })],
);

export type PostLikeDbInsert = typeof postLikes.$inferInsert;
export type PostLikeDbSelect = typeof postLikes.$inferSelect;
export type PostLikeDbUpdate = Partial<PostLikeDbInsert>;
