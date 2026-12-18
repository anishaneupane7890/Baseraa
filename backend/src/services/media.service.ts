import { and, asc, eq, isNull } from "drizzle-orm";
import { t, type Static } from "elysia";
import { properties, propertyMedia, type PropertyMedia } from "../db/schema";
import {
  UrlReferenceSchema,
  UuidSchema,
  smallintSchema,
  varcharSchema,
} from "../db/typebox";
import { MediaItemInputSchema, prepareMediaItems, type MediaItemInput } from "./properties.service";
import {
  Errors,
  resolveServiceContext,
  validateSchema,
  type Actor,
  type ResolvedServiceContext,
  type ServiceContext,
} from "./shared";

export const AddPropertyMediaInputSchema = t.Object({
  items: t.Array(MediaItemInputSchema, { minItems: 1 }),
});
export type AddPropertyMediaInput = Static<typeof AddPropertyMediaInputSchema>;

export const UpdatePropertyMediaInputSchema = t.Object({
  altText: t.Optional(t.Nullable(varcharSchema(255, 0))),
  thumbnailUrl: t.Optional(t.Nullable(UrlReferenceSchema)),
  sortOrder: t.Optional(smallintSchema({ minimum: 0 })),
});
export type UpdatePropertyMediaInput = Static<
  typeof UpdatePropertyMediaInputSchema
>;

export class PropertyMediaService {
  private readonly ctx: ResolvedServiceContext;

  constructor(ctx?: ServiceContext) {
    this.ctx = resolveServiceContext(ctx);
  }

  private async loadAuthorizedProperty(actor: Actor, propertyId: string) {
    const [property] = await this.ctx.db
      .select()
      .from(properties)
      .where(and(eq(properties.id, propertyId), isNull(properties.deletedAt)))
      .limit(1);

    if (!property) {
      throw Errors.notFound("Property listing not found");
    }
    if (actor.role !== "admin" && actor.id !== property.sellerId) {
      throw Errors.forbidden("Only the property owner or an admin can manage listing media");
    }
    return property;
  }

  async listByProperty(propertyId: string): Promise<PropertyMedia[]> {
    validateSchema(UuidSchema, propertyId);
    return this.ctx.db
      .select()
      .from(propertyMedia)
      .where(eq(propertyMedia.propertyId, propertyId))
      .orderBy(asc(propertyMedia.sortOrder), asc(propertyMedia.createdAt));
  }

  async addMedia(
    actor: Actor,
    propertyId: string,
    items: MediaItemInput[],
  ): Promise<PropertyMedia[]> {
    validateSchema(UuidSchema, propertyId);
    const data = validateSchema(AddPropertyMediaInputSchema, { items });

    const property = await this.loadAuthorizedProperty(actor, propertyId);
    const existing = await this.listByProperty(propertyId);
    const hasExistingPrimary = existing.some((m) => m.isPrimary);

    const prepared = await prepareMediaItems(data.items, this.ctx, {
      requirePrimaryPhotoIfAnyPhoto: !hasExistingPrimary,
    });

    const maxSort = existing.reduce(
      (max, item) => Math.max(max, item.sortOrder),
      -1,
    );
    const now = this.ctx.clock();
    const wantsNewPrimary = prepared.some((m) => m.isPrimary);

    const inserted = await this.ctx.db.transaction(async (tx) => {
      if (wantsNewPrimary && hasExistingPrimary) {
        await tx
          .update(propertyMedia)
          .set({ isPrimary: false })
          .where(
            and(
              eq(propertyMedia.propertyId, propertyId),
              eq(propertyMedia.isPrimary, true),
            ),
          );
      }

      const rows = await tx
        .insert(propertyMedia)
        .values(
          prepared.map((m, idx) => ({
            propertyId,
            mediaType: m.mediaType,
            url: m.url,
            thumbnailUrl: m.thumbnailUrl,
            altText: m.altText,
            fileSizeBytes: m.fileSizeBytes,
            sortOrder: maxSort + 1 + idx,
            isPrimary: m.isPrimary,
            createdAt: now,
          })),
        )
        .returning();

      if (actor.role !== "admin" && property.moderationStatus !== "pending") {
        await tx
          .update(properties)
          .set({
            moderationStatus: "pending",
            moderatedBy: null,
            moderatedAt: null,
            updatedAt: now,
          })
          .where(eq(properties.id, propertyId));
      }

      return rows;
    });

    return inserted.sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async updateMedia(
    actor: Actor,
    mediaId: string,
    input: UpdatePropertyMediaInput,
  ): Promise<PropertyMedia> {
    validateSchema(UuidSchema, mediaId);
    const patch = validateSchema(UpdatePropertyMediaInputSchema, input);

    const [existing] = await this.ctx.db
      .select()
      .from(propertyMedia)
      .where(eq(propertyMedia.id, mediaId))
      .limit(1);

    if (!existing) {
      throw Errors.notFound("Media item not found");
    }

    await this.loadAuthorizedProperty(actor, existing.propertyId);

    const [updated] = await this.ctx.db
      .update(propertyMedia)
      .set({
        altText: patch.altText !== undefined ? patch.altText : existing.altText,
        thumbnailUrl:
          patch.thumbnailUrl !== undefined
            ? patch.thumbnailUrl
            : existing.thumbnailUrl,
        sortOrder:
          patch.sortOrder !== undefined ? patch.sortOrder : existing.sortOrder,
      })
      .where(eq(propertyMedia.id, mediaId))
      .returning();

    if (!updated) {
      throw Errors.notFound("Media item not found");
    }
    return updated;
  }

  async setPrimaryPhoto(
    actor: Actor,
    propertyId: string,
    mediaId: string,
  ): Promise<PropertyMedia> {
    validateSchema(UuidSchema, propertyId);
    validateSchema(UuidSchema, mediaId);

    await this.loadAuthorizedProperty(actor, propertyId);

    const [target] = await this.ctx.db
      .select()
      .from(propertyMedia)
      .where(
        and(
          eq(propertyMedia.id, mediaId),
          eq(propertyMedia.propertyId, propertyId),
        ),
      )
      .limit(1);

    if (!target) {
      throw Errors.notFound("Media item not found for this property");
    }
    if (target.mediaType !== "photo") {
      throw Errors.validation("Only photo media items can be set as primary");
    }

    return this.ctx.db.transaction(async (tx) => {
      await tx
        .update(propertyMedia)
        .set({ isPrimary: false })
        .where(
          and(
            eq(propertyMedia.propertyId, propertyId),
            eq(propertyMedia.isPrimary, true),
          ),
        );

      const [updated] = await tx
        .update(propertyMedia)
        .set({ isPrimary: true })
        .where(eq(propertyMedia.id, mediaId))
        .returning();

      if (!updated) {
        throw Errors.notFound("Media item not found");
      }
      return updated;
    });
  }

  async reorderMedia(
    actor: Actor,
    propertyId: string,
    orderedIds: string[],
  ): Promise<PropertyMedia[]> {
    validateSchema(UuidSchema, propertyId);
    validateSchema(t.Array(UuidSchema, { minItems: 1 }), orderedIds);

    await this.loadAuthorizedProperty(actor, propertyId);

    const existing = await this.listByProperty(propertyId);
    const existingIds = new Set(existing.map((m) => m.id));
    if (
      orderedIds.length !== existing.length ||
      new Set(orderedIds).size !== existing.length ||
      orderedIds.some((id) => !existingIds.has(id))
    ) {
      throw Errors.validation(
        "orderedIds must contain every media ID of the property exactly once",
      );
    }

    await this.ctx.db.transaction(async (tx) => {
      for (let i = 0; i < orderedIds.length; i++) {
        await tx
          .update(propertyMedia)
          .set({ sortOrder: i })
          .where(
            and(
              eq(propertyMedia.id, orderedIds[i]!),
              eq(propertyMedia.propertyId, propertyId),
            ),
          );
      }
    });

    return this.listByProperty(propertyId);
  }

  async removeMedia(
    actor: Actor,
    mediaId: string,
  ): Promise<{ deleted: true; promotedPrimaryId: string | null }> {
    validateSchema(UuidSchema, mediaId);

    const [target] = await this.ctx.db
      .select()
      .from(propertyMedia)
      .where(eq(propertyMedia.id, mediaId))
      .limit(1);

    if (!target) {
      throw Errors.notFound("Media item not found");
    }

    const property = await this.loadAuthorizedProperty(actor, target.propertyId);
    const gallery = await this.listByProperty(target.propertyId);

    if (gallery.length <= 1) {
      throw Errors.precondition(
        "Cannot remove the last remaining media item; every property listing must keep at least one photo or video",
      );
    }

    const remaining = gallery.filter((m) => m.id !== mediaId);
    const nextPhoto = target.isPrimary
      ? remaining.find((m) => m.mediaType === "photo") ?? null
      : null;
    const now = this.ctx.clock();

    await this.ctx.db.transaction(async (tx) => {
      await tx.delete(propertyMedia).where(eq(propertyMedia.id, mediaId));

      if (nextPhoto) {
        await tx
          .update(propertyMedia)
          .set({ isPrimary: true })
          .where(eq(propertyMedia.id, nextPhoto.id));
      }

      if (actor.role !== "admin" && property.moderationStatus !== "pending") {
        await tx
          .update(properties)
          .set({
            moderationStatus: "pending",
            moderatedBy: null,
            moderatedAt: null,
            updatedAt: now,
          })
          .where(eq(properties.id, target.propertyId));
      }
    });

    await this.ctx.storage.delete(target.url);

    return {
      deleted: true,
      promotedPrimaryId: nextPhoto?.id ?? null,
    };
  }
}

export function createPropertyMediaService(
  ctx?: ServiceContext,
): PropertyMediaService {
  return new PropertyMediaService(ctx);
}
