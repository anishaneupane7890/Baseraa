import { and, desc, eq, ilike, ne, or, sql, type SQL } from "drizzle-orm";
import { t, type Static } from "elysia";
import { blogPosts, users, type BlogPost } from "../db/schema";
import {
  BlogCategorySchema,
  BlogStatusSchema,
  NonEmptyTextSchema,
  UrlReferenceSchema,
  UuidSchema,
  smallintSchema,
  varcharSchema,
} from "../db/typebox";
import {
  Errors,
  appendSlugSuffix,
  buildPaginatedResult,
  getPgConstraintName,
  isPgErrorCode,
  normalizePagination,
  resolveServiceContext,
  slugify,
  validateSchema,
  type Actor,
  type PaginatedResult,
  type ResolvedServiceContext,
  type ServiceContext,
} from "./shared";

export const CreateBlogPostInputSchema = t.Object({
  title: varcharSchema(200),
  slug: t.Optional(varcharSchema(160)),
  excerpt: NonEmptyTextSchema,
  content: NonEmptyTextSchema,
  coverImageUrl: t.Optional(t.Nullable(UrlReferenceSchema)),
  coverImageAlt: t.Optional(t.Nullable(varcharSchema(255, 0))),
  category: BlogCategorySchema,
  readTimeMinutes: t.Optional(smallintSchema({ minimum: 1 })),
  isFeatured: t.Optional(t.Boolean()),
  status: t.Optional(BlogStatusSchema),
});
export type CreateBlogPostInput = Static<typeof CreateBlogPostInputSchema>;

export const UpdateBlogPostInputSchema = t.Object({
  title: t.Optional(varcharSchema(200)),
  slug: t.Optional(varcharSchema(160)),
  excerpt: t.Optional(NonEmptyTextSchema),
  content: t.Optional(NonEmptyTextSchema),
  coverImageUrl: t.Optional(t.Nullable(UrlReferenceSchema)),
  coverImageAlt: t.Optional(t.Nullable(varcharSchema(255, 0))),
  category: t.Optional(BlogCategorySchema),
  readTimeMinutes: t.Optional(smallintSchema({ minimum: 1 })),
  isFeatured: t.Optional(t.Boolean()),
});
export type UpdateBlogPostInput = Static<typeof UpdateBlogPostInputSchema>;

export const ListBlogFilterSchema = t.Object({
  category: t.Optional(BlogCategorySchema),
  query: t.Optional(t.String()),
  status: t.Optional(BlogStatusSchema),
  page: t.Optional(t.Integer({ minimum: 1 })),
  pageSize: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
});
export type ListBlogFilter = Static<typeof ListBlogFilterSchema>;

export interface BlogPostWithAuthor {
  post: BlogPost;
  author: {
    id: string;
    accountCode: string;
    fullName: string;
  };
}

function estimateReadTimeMinutes(content: string): number {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export class BlogService {
  private readonly ctx: ResolvedServiceContext;

  constructor(ctx?: ServiceContext) {
    this.ctx = resolveServiceContext(ctx);
  }

  async listPublished(
    filters?: Omit<ListBlogFilter, "status">,
  ): Promise<PaginatedResult<BlogPostWithAuthor>> {
    const parsed = validateSchema(ListBlogFilterSchema, {
      ...(filters ?? {}),
      status: "published",
    });
    return this.queryPosts(parsed, true);
  }

  async listAdminPosts(
    adminActor: Actor,
    filters?: ListBlogFilter,
  ): Promise<PaginatedResult<BlogPostWithAuthor>> {
    if (adminActor.role !== "admin") {
      throw Errors.forbidden("Only admins can list all blog drafts and posts");
    }
    const parsed = validateSchema(ListBlogFilterSchema, filters ?? {});
    return this.queryPosts(parsed, false);
  }

  async getFeatured(): Promise<BlogPostWithAuthor | null> {
    const [row] = await this.ctx.db
      .select({
        post: blogPosts,
        author: {
          id: users.id,
          accountCode: users.accountCode,
          fullName: users.fullName,
        },
      })
      .from(blogPosts)
      .innerJoin(users, eq(blogPosts.authorId, users.id))
      .where(
        and(eq(blogPosts.status, "published"), eq(blogPosts.isFeatured, true)),
      )
      .limit(1);

    return row ?? null;
  }

  async getBySlug(
    slug: string,
    viewer?: Actor | null,
  ): Promise<BlogPostWithAuthor> {
    const cleanSlug = slug.trim();
    if (!cleanSlug) {
      throw Errors.validation("Blog slug is required");
    }

    const [row] = await this.ctx.db
      .select({
        post: blogPosts,
        author: {
          id: users.id,
          accountCode: users.accountCode,
          fullName: users.fullName,
        },
      })
      .from(blogPosts)
      .innerJoin(users, eq(blogPosts.authorId, users.id))
      .where(eq(blogPosts.slug, cleanSlug))
      .limit(1);

    if (!row) {
      throw Errors.notFound("Blog post not found");
    }
    if (row.post.status !== "published" && viewer?.role !== "admin") {
      throw Errors.notFound("Blog post not found");
    }
    return row;
  }

  async createPost(
    adminActor: Actor,
    input: CreateBlogPostInput,
  ): Promise<BlogPost> {
    if (adminActor.role !== "admin") {
      throw Errors.forbidden("Only admins can create blog posts");
    }
    const data = validateSchema(CreateBlogPostInputSchema, input);
    const now = this.ctx.clock();
    const status = data.status ?? "draft";
    const isFeatured = Boolean(data.isFeatured);
    const readTimeMinutes =
      data.readTimeMinutes ?? estimateReadTimeMinutes(data.content);
    const baseSlug = data.slug ? slugify(data.slug, 160) : slugify(data.title);

    const maxAttempts = data.slug ? 1 : 5;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const slug =
        attempt === 0 ? baseSlug : appendSlugSuffix(baseSlug, 160);
      try {
        return await this.ctx.db.transaction(async (tx) => {
          if (isFeatured && status === "published") {
            await tx
              .update(blogPosts)
              .set({ isFeatured: false, updatedAt: now })
              .where(
                and(
                  eq(blogPosts.status, "published"),
                  eq(blogPosts.isFeatured, true),
                ),
              );
          }

          const [created] = await tx
            .insert(blogPosts)
            .values({
              authorId: adminActor.id,
              slug,
              title: data.title.trim(),
              excerpt: data.excerpt.trim(),
              content: data.content.trim(),
              coverImageUrl: data.coverImageUrl ?? null,
              coverImageAlt: data.coverImageAlt ?? null,
              category: data.category,
              readTimeMinutes,
              isFeatured,
              status,
              publishedAt: status === "published" ? now : null,
              createdAt: now,
              updatedAt: now,
            })
            .returning();

          if (!created) {
            throw new Error("Failed to insert blog post");
          }
          return created;
        });
      } catch (err) {
        if (
          isPgErrorCode(err, "23505") &&
          getPgConstraintName(err) === "uq_blog_posts_slug"
        ) {
          if (!data.slug && attempt < maxAttempts - 1) {
            continue;
          }
          throw Errors.conflict("A blog post with this slug already exists");
        }
        throw err;
      }
    }

    throw Errors.conflict("Unable to allocate unique blog slug");
  }

  async updatePost(
    adminActor: Actor,
    postId: string,
    input: UpdateBlogPostInput,
  ): Promise<BlogPost> {
    if (adminActor.role !== "admin") {
      throw Errors.forbidden("Only admins can update blog posts");
    }
    validateSchema(UuidSchema, postId);
    const patch = validateSchema(UpdateBlogPostInputSchema, input);
    const now = this.ctx.clock();

    try {
      return await this.ctx.db.transaction(async (tx) => {
        const [existing] = await tx
          .select()
          .from(blogPosts)
          .where(eq(blogPosts.id, postId))
          .limit(1);

        if (!existing) {
          throw Errors.notFound("Blog post not found");
        }

        const nextIsFeatured =
          patch.isFeatured !== undefined
            ? patch.isFeatured
            : existing.isFeatured;

        if (nextIsFeatured && existing.status === "published") {
          await tx
            .update(blogPosts)
            .set({ isFeatured: false, updatedAt: now })
            .where(
              and(
                eq(blogPosts.status, "published"),
                eq(blogPosts.isFeatured, true),
                ne(blogPosts.id, postId),
              ),
            );
        }

        const [updated] = await tx
          .update(blogPosts)
          .set({
            title:
              patch.title !== undefined ? patch.title.trim() : existing.title,
            slug:
              patch.slug !== undefined
                ? slugify(patch.slug, 160)
                : existing.slug,
            excerpt:
              patch.excerpt !== undefined
                ? patch.excerpt.trim()
                : existing.excerpt,
            content:
              patch.content !== undefined
                ? patch.content.trim()
                : existing.content,
            coverImageUrl:
              patch.coverImageUrl !== undefined
                ? patch.coverImageUrl
                : existing.coverImageUrl,
            coverImageAlt:
              patch.coverImageAlt !== undefined
                ? patch.coverImageAlt
                : existing.coverImageAlt,
            category: patch.category ?? existing.category,
            readTimeMinutes:
              patch.readTimeMinutes ??
              (patch.content !== undefined
                ? estimateReadTimeMinutes(patch.content)
                : existing.readTimeMinutes),
            isFeatured: nextIsFeatured,
            updatedAt: now,
          })
          .where(eq(blogPosts.id, postId))
          .returning();

        return updated!;
      });
    } catch (err) {
      if (
        isPgErrorCode(err, "23505") &&
        getPgConstraintName(err) === "uq_blog_posts_slug"
      ) {
        throw Errors.conflict("A blog post with this slug already exists");
      }
      throw err;
    }
  }

  async publishPost(adminActor: Actor, postId: string): Promise<BlogPost> {
    if (adminActor.role !== "admin") {
      throw Errors.forbidden("Only admins can publish blog posts");
    }
    validateSchema(UuidSchema, postId);
    const now = this.ctx.clock();

    return this.ctx.db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(blogPosts)
        .where(eq(blogPosts.id, postId))
        .limit(1);

      if (!existing) {
        throw Errors.notFound("Blog post not found");
      }
      if (existing.status === "published") {
        return existing;
      }

      if (existing.isFeatured) {
        await tx
          .update(blogPosts)
          .set({ isFeatured: false, updatedAt: now })
          .where(
            and(
              eq(blogPosts.status, "published"),
              eq(blogPosts.isFeatured, true),
              ne(blogPosts.id, postId),
            ),
          );
      }

      const [updated] = await tx
        .update(blogPosts)
        .set({
          status: "published",
          publishedAt: now,
          updatedAt: now,
        })
        .where(eq(blogPosts.id, postId))
        .returning();

      return updated!;
    });
  }

  async unpublishPost(adminActor: Actor, postId: string): Promise<BlogPost> {
    if (adminActor.role !== "admin") {
      throw Errors.forbidden("Only admins can unpublish blog posts");
    }
    validateSchema(UuidSchema, postId);
    const now = this.ctx.clock();

    const [updated] = await this.ctx.db
      .update(blogPosts)
      .set({
        status: "draft",
        publishedAt: null,
        isFeatured: false,
        updatedAt: now,
      })
      .where(eq(blogPosts.id, postId))
      .returning();

    if (!updated) {
      throw Errors.notFound("Blog post not found");
    }
    return updated;
  }

  async setFeatured(
    adminActor: Actor,
    postId: string,
    isFeatured: boolean,
  ): Promise<BlogPost> {
    if (adminActor.role !== "admin") {
      throw Errors.forbidden("Only admins can feature blog posts");
    }
    validateSchema(UuidSchema, postId);
    const now = this.ctx.clock();

    return this.ctx.db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(blogPosts)
        .where(eq(blogPosts.id, postId))
        .limit(1);

      if (!existing) {
        throw Errors.notFound("Blog post not found");
      }

      if (isFeatured && existing.status === "published") {
        await tx
          .update(blogPosts)
          .set({ isFeatured: false, updatedAt: now })
          .where(
            and(
              eq(blogPosts.status, "published"),
              eq(blogPosts.isFeatured, true),
              ne(blogPosts.id, postId),
            ),
          );
      }

      const [updated] = await tx
        .update(blogPosts)
        .set({ isFeatured, updatedAt: now })
        .where(eq(blogPosts.id, postId))
        .returning();

      return updated!;
    });
  }

  async deletePost(
    adminActor: Actor,
    postId: string,
  ): Promise<{ deleted: true }> {
    if (adminActor.role !== "admin") {
      throw Errors.forbidden("Only admins can delete blog posts");
    }
    validateSchema(UuidSchema, postId);

    const deleted = await this.ctx.db
      .delete(blogPosts)
      .where(eq(blogPosts.id, postId))
      .returning({ id: blogPosts.id });

    if (deleted.length === 0) {
      throw Errors.notFound("Blog post not found");
    }
    return { deleted: true };
  }

  private async queryPosts(
    parsed: ListBlogFilter,
    publishedOnly: boolean,
  ): Promise<PaginatedResult<BlogPostWithAuthor>> {
    const { page, pageSize, offset } = normalizePagination(parsed);
    const conditions: SQL[] = [];

    if (publishedOnly) {
      conditions.push(eq(blogPosts.status, "published"));
    } else if (parsed.status) {
      conditions.push(eq(blogPosts.status, parsed.status));
    }

    if (parsed.category) {
      conditions.push(eq(blogPosts.category, parsed.category));
    }

    if (parsed.query && parsed.query.trim().length > 0) {
      const pattern = `%${parsed.query.trim()}%`;
      conditions.push(
        or(
          ilike(blogPosts.title, pattern),
          ilike(blogPosts.excerpt, pattern),
        )!,
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [countRow] = await this.ctx.db
      .select({ count: sql<number>`count(*)::int` })
      .from(blogPosts)
      .where(whereClause);

    const total = countRow?.count ?? 0;
    if (total === 0) {
      return buildPaginatedResult([], 0, page, pageSize);
    }

    const rows = await this.ctx.db
      .select({
        post: blogPosts,
        author: {
          id: users.id,
          accountCode: users.accountCode,
          fullName: users.fullName,
        },
      })
      .from(blogPosts)
      .innerJoin(users, eq(blogPosts.authorId, users.id))
      .where(whereClause)
      .orderBy(
        desc(blogPosts.isFeatured),
        desc(blogPosts.publishedAt),
        desc(blogPosts.createdAt),
      )
      .limit(pageSize)
      .offset(offset);

    return buildPaginatedResult(rows, total, page, pageSize);
  }
}

export function createBlogService(ctx?: ServiceContext): BlogService {
  return new BlogService(ctx);
}
