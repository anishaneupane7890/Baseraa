import { t, type Static } from "elysia";
import { BlogCategorySchema, BlogStatusSchema } from "./enums";
import {
  NonEmptyTextSchema,
  NullableTimestampSchema,
  TimestampSchema,
  UrlReferenceSchema,
  UuidSchema,
  makeInsertSchema,
  makeUpdateSchema,
  smallintSchema,
  varcharSchema,
} from "./shared";

export const BlogPostSelectSchema = t.Object({
  id: UuidSchema,
  authorId: UuidSchema,
  slug: varcharSchema(160),
  title: varcharSchema(200),
  excerpt: NonEmptyTextSchema,
  content: NonEmptyTextSchema,
  coverImageUrl: t.Nullable(UrlReferenceSchema),
  coverImageAlt: t.Nullable(varcharSchema(255, 0)),
  category: BlogCategorySchema,
  readTimeMinutes: smallintSchema({ minimum: 1 }),
  isFeatured: t.Boolean(),
  status: BlogStatusSchema,
  publishedAt: NullableTimestampSchema,
  createdAt: TimestampSchema,
  updatedAt: TimestampSchema,
});

export const BlogPostInsertSchema = makeInsertSchema(BlogPostSelectSchema, [
  "id",
  "coverImageUrl",
  "coverImageAlt",
  "isFeatured",
  "status",
  "publishedAt",
  "createdAt",
  "updatedAt",
]);

export const BlogPostUpdateSchema = makeUpdateSchema(BlogPostSelectSchema, [
  "id",
  "authorId",
  "createdAt",
]);

export type BlogPostSelect = Static<typeof BlogPostSelectSchema>;
export type BlogPostInsert = Static<typeof BlogPostInsertSchema>;
export type BlogPostUpdate = Static<typeof BlogPostUpdateSchema>;
