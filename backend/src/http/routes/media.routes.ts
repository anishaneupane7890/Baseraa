import { Elysia } from "elysia";
import { PropertyMediaSelectSchema, UuidSchema } from "../../db/typebox";
import { t } from "elysia";
import {
  MAX_PHOTO_SIZE_BYTES,
  type MediaItemInput,
} from "../../services/properties.service";
import { Errors } from "../../services/shared";
import type { HttpDependencies } from "../plugins";
import {
  AddPropertyMediaBodySchema,
  IdParamSchema,
  MultipartPropertyMediaBodySchema,
  PropertyMediaListResponseSchema,
  RemoveMediaResponseSchema,
  ReorderPropertyMediaBodySchema,
  StandardErrorResponses,
  UpdatePropertyMediaInputSchema,
} from "../schemas";

const PropertyNestedMediaParamsSchema = t.Object({
  id: UuidSchema,
  mediaId: UuidSchema,
});

export function createMediaRoutes(deps: HttpDependencies) {
  async function assertMediaBelongsToProperty(
    propertyId: string,
    mediaId: string,
  ) {
    const gallery = await deps.services.media.listByProperty(propertyId);
    if (!gallery.some((item) => item.id === mediaId)) {
      throw Errors.notFound("Media item not found for this property");
    }
  }

  return new Elysia({
    name: "baseraa.routes.media",
    prefix: "/api/v1/properties",
  })
    .use(deps.authPlugin)
    .get(
      "/:id/media",
      async ({ params, actor }) => {
        const detail = await deps.services.properties.getListingDetail(
          params.id,
          actor,
        );
        return detail.media;
      },
      {
        optionalAuth: true,
        params: IdParamSchema,
        response: {
          200: PropertyMediaListResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Media"],
          summary: "List media gallery items for a property listing",
        },
      },
    )
    .post(
      "/:id/media",
      async ({ actor, params, body, set }) => {
        const inserted = await deps.services.media.addMedia(
          actor,
          params.id,
          body.items,
        );
        set.status = 201;
        return inserted;
      },
      {
        requireAuth: true,
        params: IdParamSchema,
        body: AddPropertyMediaBodySchema,
        response: {
          201: PropertyMediaListResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Media"],
          summary: "Attach pre-uploaded or external media items to a listing",
        },
      },
    )
    .post(
      "/:id/media/upload",
      async ({ actor, params, body, set }) => {
        const rawFiles = Array.isArray(body.files)
          ? body.files
          : [body.files];

        if (rawFiles.length === 0) {
          throw Errors.validation("At least one file must be uploaded");
        }

        let assignedPrimary = false;
        const items: MediaItemInput[] = [];

        for (const file of rawFiles) {
          const mimeType = file.type || "application/octet-stream";
          const isImage = mimeType.startsWith("image/");
          const isVideo = mimeType.startsWith("video/");
          if (!isImage && !isVideo) {
            throw Errors.validation(
              `Unsupported media mimeType '${mimeType}'; expected image/* or video/*`,
            );
          }

          const bytes = new Uint8Array(await file.arrayBuffer());
          if (bytes.byteLength === 0) {
            throw Errors.validation("Uploaded file cannot be empty");
          }
          if (isImage && bytes.byteLength > MAX_PHOTO_SIZE_BYTES) {
            throw Errors.validation(
              `Photo '${file.name || "image"}' exceeds maximum allowed size of ${MAX_PHOTO_SIZE_BYTES} bytes`,
            );
          }

          const shouldMarkPrimary =
            Boolean(body.isPrimaryFirstPhoto) && isImage && !assignedPrimary;
          if (shouldMarkPrimary) {
            assignedPrimary = true;
          }

          items.push({
            mediaType: isVideo ? "video" : "photo",
            altText: body.altText ?? null,
            ...(shouldMarkPrimary ? { isPrimary: true } : {}),
            upload: {
              fileName: file.name || "asset",
              mimeType,
              bytes,
            },
          });
        }

        const inserted = await deps.services.media.addMedia(
          actor,
          params.id,
          items,
        );
        set.status = 201;
        return inserted;
      },
      {
        requireAuth: true,
        params: IdParamSchema,
        body: MultipartPropertyMediaBodySchema,
        response: {
          201: PropertyMediaListResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Media"],
          summary: "Upload one or more media files directly onto a property",
        },
      },
    )
    .put(
      "/:id/media/reorder",
      ({ actor, params, body }) =>
        deps.services.media.reorderMedia(actor, params.id, body.orderedIds),
      {
        requireAuth: true,
        params: IdParamSchema,
        body: ReorderPropertyMediaBodySchema,
        response: {
          200: PropertyMediaListResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Media"],
          summary: "Reorder all media items for a property",
        },
      },
    )
    .post(
      "/:id/media/:mediaId/primary",
      ({ actor, params }) =>
        deps.services.media.setPrimaryPhoto(
          actor,
          params.id,
          params.mediaId,
        ),
      {
        requireAuth: true,
        params: PropertyNestedMediaParamsSchema,
        response: {
          200: PropertyMediaSelectSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Media"],
          summary: "Set a photo as the primary listing photo",
        },
      },
    )
    .patch(
      "/:id/media/:mediaId",
      async ({ actor, params, body }) => {
        await assertMediaBelongsToProperty(params.id, params.mediaId);
        return deps.services.media.updateMedia(actor, params.mediaId, body);
      },
      {
        requireAuth: true,
        params: PropertyNestedMediaParamsSchema,
        body: UpdatePropertyMediaInputSchema,
        response: {
          200: PropertyMediaSelectSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Media"],
          summary: "Update metadata for a property media item",
        },
      },
    )
    .delete(
      "/:id/media/:mediaId",
      async ({ actor, params }) => {
        await assertMediaBelongsToProperty(params.id, params.mediaId);
        return deps.services.media.removeMedia(actor, params.mediaId);
      },
      {
        requireAuth: true,
        params: PropertyNestedMediaParamsSchema,
        response: {
          200: RemoveMediaResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Media"],
          summary: "Remove a media item (cannot delete the last item)",
        },
      },
    );
}
