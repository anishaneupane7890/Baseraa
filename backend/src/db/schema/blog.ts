import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { blogCategoryEnum, blogStatusEnum } from "./enums";
import { users } from "./users";

export const blogPosts = pgTable(
  "blog_posts",
  {
    id: uuid("id")
      .notNull()
      .default(sql`uuidv7()`),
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
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    primaryKey({ name: "pk_blog_posts", columns: [t.id] }),
    foreignKey({
      name: "fk_blog_posts_author",
      columns: [t.authorId],
      foreignColumns: [users.id],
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
      .on(t.category, t.publishedAt.desc())
      .where(sql`${t.status} = 'published'`),
    index("idx_blog_posts_recent_published")
      .on(t.publishedAt.desc())
      .where(sql`${t.status} = 'published'`),
    index("idx_blog_posts_author").on(t.authorId, t.createdAt.desc()),
  ],
);
