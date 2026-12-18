import { Elysia } from "elysia";
import { MAX_PHOTO_SIZE_BYTES } from "../../services/properties.service";
import { Errors } from "../../services/shared";
import type { HttpDependencies } from "../plugins";
import {
  MultipartUploadBodySchema,
  StandardErrorResponses,
  UploadedAssetResponseSchema,
} from "../schemas";

export function createUploadsRoutes(deps: HttpDependencies) {
  return new Elysia({ name: "baseraa.routes.uploads" })
    .use(deps.authPlugin)
    .post(
      "/api/v1/media/upload",
      async ({ body, set }) => {
        const mimeType = body.file.type || "application/octet-stream";
        const isImage = mimeType.startsWith("image/");
        const isVideo = mimeType.startsWith("video/");
        if (!isImage && !isVideo) {
          throw Errors.validation(
            "Only image/* and video/* media files are supported",
          );
        }

        const mediaType = isVideo ? ("video" as const) : ("photo" as const);
        const bytes = new Uint8Array(await body.file.arrayBuffer());
        if (bytes.byteLength === 0) {
          throw Errors.validation("Uploaded file cannot be empty");
        }
        if (mediaType === "photo" && bytes.byteLength > MAX_PHOTO_SIZE_BYTES) {
          throw Errors.validation(
            `Photo exceeds maximum allowed size of ${MAX_PHOTO_SIZE_BYTES} bytes`,
          );
        }

        const folder =
          body.folder === "uploads" || !body.folder
            ? body.folder === "uploads"
              ? "uploads"
              : "uploads/properties"
            : `uploads/${body.folder}`;

        const fileName = body.file.name || "asset";
        const uploaded = await deps.storage.upload({
          fileName,
          mimeType,
          bytes,
          folder,
        });

        set.status = 201;
        return {
          url: uploaded.url,
          fileSizeBytes: uploaded.fileSizeBytes,
          mimeType,
          fileName,
          mediaType,
        };
      },
      {
        requireAuth: true,
        body: MultipartUploadBodySchema,
        response: {
          201: UploadedAssetResponseSchema,
          ...StandardErrorResponses,
        },
        detail: {
          tags: ["Media"],
          summary: "Upload a single media asset via multipart/form-data",
        },
      },
    )
    .get(
      "/uploads/*",
      async ({ params }) => {
        const wildcard = (params["*"] ?? "").replace(/^\/+/, "");
        if (!wildcard || wildcard.includes("..")) {
          throw Errors.notFound("Uploaded asset not found");
        }

        if (!deps.storage.read) {
          throw Errors.notFound("Direct upload serving is not enabled");
        }

        const stored =
          (await deps.storage.read(`/uploads/${wildcard}`)) ??
          (await deps.storage.read(`/${wildcard}`));

        if (!stored) {
          throw Errors.notFound("Uploaded asset not found");
        }

        return new Response(Buffer.from(stored.bytes), {
          status: 200,
          headers: {
            "content-type": stored.mimeType,
            "cache-control": "public, max-age=31536000, immutable",
          },
        });
      },
      {
        detail: {
          tags: ["Media"],
          summary: "Retrieve an uploaded media asset",
        },
      },
    );
}
