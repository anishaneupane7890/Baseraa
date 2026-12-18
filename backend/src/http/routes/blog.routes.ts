import { Elysia } from "elysia";
import type { HttpDependencies } from "../plugins";
import {
  BlogPostWithAuthorSchema,
  FeaturedBlogPostResponseSchema,
  PaginatedBlogPostsResponseSchema,
  PublicListBlogQuerySchema,
  SlugParamSchema,
  StandardErrorResponses,
} from "../schemas";

export function createBlogRoutes(deps: HttpDependencies) {
  return new Elysia({ name: "baseraa.routes.blog", prefix: "/api/v1/blog" })
    .use(deps.authPlugin)
    .get(
      "/posts",
      ({ query }) => deps.services.blog.listPublished(query),
      {
        query: PublicListBlogQuerySchema,
        response: {
          200: PaginatedBlogPostsResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Blog"],
          summary: "List published market news and real estate articles",
        },
      },
    )
    .get(
      "/posts/featured",
      async () => ({
        item: await deps.services.blog.getFeatured(),
      }),
      {
        response: {
          200: FeaturedBlogPostResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Blog"],
          summary: "Get the currently featured published blog post",
        },
      },
    )
    .get(
      "/posts/:slug",
      ({ params, actor }) => deps.services.blog.getBySlug(params.slug, actor),
      {
        optionalAuth: true,
        params: SlugParamSchema,
        response: {
          200: BlogPostWithAuthorSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Blog"],
          summary: "Get a blog post by slug (drafts visible to admins only)",
        },
      },
    );
}
