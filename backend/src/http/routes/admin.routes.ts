import { Elysia } from "elysia";
import {
  BlogPostSelectSchema,
  PropertySelectSchema,
  UserPublicSchema,
} from "../../db/typebox";
import type { HttpDependencies } from "../plugins";
import {
  AdminDashboardResponseSchema,
  AdminListUsersFilterSchema,
  AdminModerationQueueFilterSchema,
  CreateAdminInputSchema,
  CreateBlogPostInputSchema,
  CreateUserByAdminInputSchema,
  DeletedOnlyResponseSchema,
  IdParamSchema,
  ListAppointmentsFilterSchema,
  ListBlogFilterSchema,
  ListEscrowFilterSchema,
  ModerateListingInputSchema,
  PaginatedAppointmentsResponseSchema,
  PaginatedBlogPostsResponseSchema,
  PaginatedEscrowSummaryResponseSchema,
  PaginatedModerationQueueResponseSchema,
  PaginatedUsersResponseSchema,
  SetFeaturedBodySchema,
  SetTitleVerifiedBodySchema,
  SetUserVerifiedBodySchema,
  StandardErrorResponses,
  SweepExpiredUltimatumsResponseSchema,
  UpdateBlogPostInputSchema,
} from "../schemas";

export function createAdminRoutes(deps: HttpDependencies) {
  return new Elysia({ name: "baseraa.routes.admin", prefix: "/api/v1/admin" })
    .use(deps.authPlugin)
    .get(
      "/dashboard",
      ({ actor }) => deps.services.dashboards.getAdminDashboard(actor),
      {
        requireAdmin: true,
        response: {
          200: AdminDashboardResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Admin", "Dashboards"],
          summary: "Get platform-wide admin dashboard metrics",
        },
      },
    )
    .post(
      "/accounts",
      async ({ actor, body, set }) => {
        const created = await deps.services.auth.createAdminAccount(
          actor,
          body,
        );
        set.status = 201;
        return created;
      },
      {
        optionalAuth: true,
        body: CreateAdminInputSchema,
        response: {
          201: UserPublicSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Admin"],
          summary:
            "Create an admin account (first bootstrap or authorized by an admin)",
        },
      },
    )
    .get(
      "/users",
      ({ actor, query }) => deps.services.admin.listUsers(actor, query),
      {
        requireAdmin: true,
        query: AdminListUsersFilterSchema,
        response: {
          200: PaginatedUsersResponseSchema,
          ...StandardErrorResponses,
        },
        detail: { tags: ["Admin"], summary: "List platform users" },
      },
    )
    .post(
      "/users",
      async ({ actor, body, set }) => {
        const created = await deps.services.admin.createUserAccount(
          actor,
          body,
        );
        set.status = 201;
        return created;
      },
      {
        requireAdmin: true,
        body: CreateUserByAdminInputSchema,
        response: {
          201: UserPublicSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Admin"],
          summary: "Create a user or admin account directly as an admin",
        },
      },
    )
    .patch(
      "/users/:id/verified",
      ({ actor, params, body }) =>
        deps.services.admin.setUserVerified(actor, params.id, body.isVerified),
      {
        requireAdmin: true,
        params: IdParamSchema,
        body: SetUserVerifiedBodySchema,
        response: {
          200: UserPublicSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Admin"],
          summary: "Verify or unverify a user account badge",
        },
      },
    )
    .get(
      "/properties/moderation-queue",
      ({ actor, query }) =>
        deps.services.admin.listModerationQueue(actor, query),
      {
        requireAdmin: true,
        query: AdminModerationQueueFilterSchema,
        response: {
          200: PaginatedModerationQueueResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Admin", "Properties"],
          summary: "List property listings in the moderation queue",
        },
      },
    )
    .patch(
      "/properties/:id/moderation",
      ({ actor, params, body }) =>
        deps.services.admin.moderateListing(actor, params.id, body),
      {
        requireAdmin: true,
        params: IdParamSchema,
        body: ModerateListingInputSchema,
        response: {
          200: PropertySelectSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Admin", "Properties"],
          summary: "Approve or reject a property listing",
        },
      },
    )
    .patch(
      "/properties/:id/title-verified",
      ({ actor, params, body }) =>
        deps.services.admin.setListingTitleVerified(
          actor,
          params.id,
          body.isTitleVerified,
        ),
      {
        requireAdmin: true,
        params: IdParamSchema,
        body: SetTitleVerifiedBodySchema,
        response: {
          200: PropertySelectSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Admin", "Properties"],
          summary: "Set title verification flag on a property listing",
        },
      },
    )
    .patch(
      "/properties/:id/featured",
      ({ actor, params, body }) =>
        deps.services.admin.setListingFeatured(
          actor,
          params.id,
          body.isFeatured,
        ),
      {
        requireAdmin: true,
        params: IdParamSchema,
        body: SetFeaturedBodySchema,
        response: {
          200: PropertySelectSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Admin", "Properties"],
          summary: "Mark or unmark an approved property listing as featured",
        },
      },
    )
    .get(
      "/escrow/bookings",
      ({ actor, query }) => deps.services.escrow.listAdminLedger(actor, query),
      {
        requireAdmin: true,
        query: ListEscrowFilterSchema,
        response: {
          200: PaginatedEscrowSummaryResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Admin", "Escrow"],
          summary: "Inspect the full platform escrow ledger",
        },
      },
    )
    .post(
      "/escrow/sweep-expired",
      () => deps.services.escrow.sweepExpiredUltimatums(),
      {
        requireAdmin: true,
        response: {
          200: SweepExpiredUltimatumsResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Admin", "Escrow"],
          summary:
            "Sweep overdue escrow ultimatums and release reserved properties back to available",
        },
      },
    )
    .get(
      "/appointments",
      ({ actor, query }) =>
        deps.services.appointments.listForSeller(actor, query),
      {
        requireAdmin: true,
        query: ListAppointmentsFilterSchema,
        response: {
          200: PaginatedAppointmentsResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Admin", "Appointments"],
          summary: "List all platform appointments",
        },
      },
    )
    .delete(
      "/appointments/:id",
      ({ actor, params }) =>
        deps.services.admin.deleteAppointment(actor, params.id),
      {
        requireAdmin: true,
        params: IdParamSchema,
        response: {
          200: DeletedOnlyResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Admin", "Appointments"],
          summary: "Delete an appointment record",
        },
      },
    )
    .get(
      "/blog/posts",
      ({ actor, query }) => deps.services.blog.listAdminPosts(actor, query),
      {
        requireAdmin: true,
        query: ListBlogFilterSchema,
        response: {
          200: PaginatedBlogPostsResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Admin", "Blog"],
          summary: "List all blog posts including drafts",
        },
      },
    )
    .post(
      "/blog/posts",
      async ({ actor, body, set }) => {
        const created = await deps.services.blog.createPost(actor, body);
        set.status = 201;
        return created;
      },
      {
        requireAdmin: true,
        body: CreateBlogPostInputSchema,
        response: {
          201: BlogPostSelectSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Admin", "Blog"],
          summary: "Create a blog post (draft or published)",
        },
      },
    )
    .patch(
      "/blog/posts/:id",
      ({ actor, params, body }) =>
        deps.services.blog.updatePost(actor, params.id, body),
      {
        requireAdmin: true,
        params: IdParamSchema,
        body: UpdateBlogPostInputSchema,
        response: {
          200: BlogPostSelectSchema,
          ...StandardErrorResponses,
        },
        detail: { tags: ["Admin", "Blog"], summary: "Update a blog post" },
      },
    )
    .post(
      "/blog/posts/:id/publish",
      ({ actor, params }) => deps.services.blog.publishPost(actor, params.id),
      {
        requireAdmin: true,
        params: IdParamSchema,
        response: {
          200: BlogPostSelectSchema,
          ...StandardErrorResponses,
        },
        detail: { tags: ["Admin", "Blog"], summary: "Publish a blog post" },
      },
    )
    .post(
      "/blog/posts/:id/unpublish",
      ({ actor, params }) => deps.services.blog.unpublishPost(actor, params.id),
      {
        requireAdmin: true,
        params: IdParamSchema,
        response: {
          200: BlogPostSelectSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Admin", "Blog"],
          summary: "Revert a published blog post to draft",
        },
      },
    )
    .patch(
      "/blog/posts/:id/featured",
      ({ actor, params, body }) =>
        deps.services.blog.setFeatured(actor, params.id, body.isFeatured),
      {
        requireAdmin: true,
        params: IdParamSchema,
        body: SetFeaturedBodySchema,
        response: {
          200: BlogPostSelectSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Admin", "Blog"],
          summary: "Toggle featured status for a blog post",
        },
      },
    )
    .delete(
      "/blog/posts/:id",
      ({ actor, params }) => deps.services.blog.deletePost(actor, params.id),
      {
        requireAdmin: true,
        params: IdParamSchema,
        response: {
          200: DeletedOnlyResponseSchema,
          ...StandardErrorResponses,
        },
        detail: { tags: ["Admin", "Blog"], summary: "Delete a blog post" },
      },
    );
}
