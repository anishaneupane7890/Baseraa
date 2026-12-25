import {
	boolean,
	check,
	foreignKey,
	getBaseColumns,
	index,
	pgTable,
	smallint,
	text,
	timestamp,
	unique,
	uniqueIndex,
	uuid,
	varchar,
} from "@orm/core";
import { sql } from "drizzle-orm";

import { user } from "./auth";
import { blogCategoryEnum, blogStatusEnum } from "./enums";

export const blogPosts = pgTable(
	"blog_posts",
	{
		...getBaseColumns(),
		authorId: uuid("author_id").notNull(),
		slug: varchar("slug", { length: 160 }).notNull(),
		title: varchar("title", { length: 200 }).notNull(),
		excerpt: text("excerpt").notNull(),
		content: text("content").notNull(),
		coverImageUrl: text("cover_image_url"),
		coverImageAlt: varchar("cover_image_alt", { length: 255 }),
		category: blogCategoryEnum("category").notNull(),
		readTimeMinutes: smallint("read_time_minutes").notNull(),
		isFeatured: boolean("is_featured").notNull().default(false),
		status: blogStatusEnum("status").notNull().default("draft"),
		publishedAt: timestamp("published_at", { withTimezone: true }),
	},
	(t) => [
		foreignKey({
			name: "fk_blog_posts_author",
			columns: [t.authorId],
			foreignColumns: [user.id],
		}).onDelete("restrict"),
		unique("uq_blog_posts_slug").on(t.slug),
		check("ck_blog_posts_read_time", sql`${t.readTimeMinutes} > 0`),
		check(
			"ck_blog_posts_publish_state",
			sql`(${t.status} = 'draft' AND ${t.publishedAt} IS NULL) OR (${t.status} = 'published' AND ${t.publishedAt} IS NOT NULL)`,
		),
		uniqueIndex("uq_idx_blog_posts_featured")
			.on(t.isFeatured)
			.where(sql`${t.isFeatured} = true AND ${t.status} = 'published'`),
		index("idx_blog_posts_feed")
			.on(t.category, t.publishedAt)
			.where(sql`${t.status} = 'published'`),
		index("idx_blog_posts_recent_published")
			.on(t.publishedAt)
			.where(sql`${t.status} = 'published'`),
		index("idx_blog_posts_author").on(t.authorId, t.createdAt),
	],
);

export type BlogPostDbInsert = typeof blogPosts.$inferInsert;
export type BlogPostDbSelect = typeof blogPosts.$inferSelect;
export type BlogPostDbUpdate = Partial<BlogPostDbInsert>;
