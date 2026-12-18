import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { properties, propertyMedia, users, wishlists, type Property, type PropertyMedia } from "../db/schema";
import { UuidSchema } from "../db/typebox";
import {
  Errors,
  PaginationQuerySchema,
  buildPaginatedResult,
  normalizePagination,
  resolveServiceContext,
  validateSchema,
  type Actor,
  type PaginatedResult,
  type PaginationQuery,
  type ResolvedServiceContext,
  type ServiceContext,
} from "./shared";

export interface WishlistedPropertyItem {
  savedAt: Date;
  property: Property;
  primaryMedia: PropertyMedia | null;
  ownerSummary: {
    id: string;
    accountCode: string;
    fullName: string;
    isVerified: boolean;
  };
}

export class WishlistsService {
  private readonly ctx: ResolvedServiceContext;

  constructor(ctx?: ServiceContext) {
    this.ctx = resolveServiceContext(ctx);
  }

  private async ensureWishlistableProperty(propertyId: string) {
    const [property] = await this.ctx.db
      .select({
        id: properties.id,
        moderationStatus: properties.moderationStatus,
      })
      .from(properties)
      .where(and(eq(properties.id, propertyId), isNull(properties.deletedAt)))
      .limit(1);

    if (!property || property.moderationStatus !== "approved") {
      throw Errors.notFound("Property listing not found");
    }
    return property;
  }

  async add(actor: Actor, propertyId: string): Promise<{ saved: true }> {
    validateSchema(UuidSchema, propertyId);
    await this.ensureWishlistableProperty(propertyId);

    const now = this.ctx.clock();
    await this.ctx.db
      .insert(wishlists)
      .values({
        buyerId: actor.id,
        propertyId,
        createdAt: now,
      })
      .onConflictDoNothing({
        target: [wishlists.buyerId, wishlists.propertyId],
      });

    return { saved: true };
  }

  async remove(
    actor: Actor,
    propertyId: string,
  ): Promise<{ removed: boolean }> {
    validateSchema(UuidSchema, propertyId);
    const deleted = await this.ctx.db
      .delete(wishlists)
      .where(
        and(
          eq(wishlists.buyerId, actor.id),
          eq(wishlists.propertyId, propertyId),
        ),
      )
      .returning({ propertyId: wishlists.propertyId });

    return { removed: deleted.length > 0 };
  }

  async toggle(actor: Actor, propertyId: string): Promise<{ saved: boolean }> {
    validateSchema(UuidSchema, propertyId);
    const existing = await this.ctx.db
      .select({ propertyId: wishlists.propertyId })
      .from(wishlists)
      .where(
        and(
          eq(wishlists.buyerId, actor.id),
          eq(wishlists.propertyId, propertyId),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      await this.remove(actor, propertyId);
      return { saved: false };
    }

    await this.add(actor, propertyId);
    return { saved: true };
  }

  async isSaved(actor: Actor, propertyId: string): Promise<boolean> {
    validateSchema(UuidSchema, propertyId);
    const rows = await this.ctx.db
      .select({ propertyId: wishlists.propertyId })
      .from(wishlists)
      .where(
        and(
          eq(wishlists.buyerId, actor.id),
          eq(wishlists.propertyId, propertyId),
        ),
      )
      .limit(1);
    return rows.length > 0;
  }

  async listMine(
    actor: Actor,
    pagination?: PaginationQuery,
  ): Promise<PaginatedResult<WishlistedPropertyItem>> {
    const parsed = validateSchema(PaginationQuerySchema, pagination ?? {});
    const { page, pageSize, offset } = normalizePagination(parsed);

    const whereClause = and(
      eq(wishlists.buyerId, actor.id),
      isNull(properties.deletedAt),
      eq(properties.moderationStatus, "approved"),
    );

    const [countRow] = await this.ctx.db
      .select({ count: sql<number>`count(*)::int` })
      .from(wishlists)
      .innerJoin(properties, eq(wishlists.propertyId, properties.id))
      .where(whereClause);

    const total = countRow?.count ?? 0;
    if (total === 0) {
      return buildPaginatedResult([], 0, page, pageSize);
    }

    const rows = await this.ctx.db
      .select({
        savedAt: wishlists.createdAt,
        property: properties,
        seller: {
          id: users.id,
          accountCode: users.accountCode,
          fullName: users.fullName,
          isVerified: users.isVerified,
        },
      })
      .from(wishlists)
      .innerJoin(properties, eq(wishlists.propertyId, properties.id))
      .innerJoin(users, eq(properties.sellerId, users.id))
      .where(whereClause)
      .orderBy(desc(wishlists.createdAt))
      .limit(pageSize)
      .offset(offset);

    const propertyIds = rows.map((r) => r.property.id);
    const mediaRows = await this.ctx.db
      .select()
      .from(propertyMedia)
      .where(inArray(propertyMedia.propertyId, propertyIds))
      .orderBy(
        desc(propertyMedia.isPrimary),
        asc(propertyMedia.sortOrder),
        asc(propertyMedia.createdAt),
      );

    const mediaMap = new Map<string, PropertyMedia>();
    for (const m of mediaRows) {
      if (!mediaMap.has(m.propertyId)) {
        mediaMap.set(m.propertyId, m);
      }
    }

    const items: WishlistedPropertyItem[] = rows.map((r) => ({
      savedAt: r.savedAt,
      property: r.property,
      primaryMedia: mediaMap.get(r.property.id) ?? null,
      ownerSummary: r.seller,
    }));

    return buildPaginatedResult(items, total, page, pageSize);
  }
}

export function createWishlistsService(
  ctx?: ServiceContext,
): WishlistsService {
  return new WishlistsService(ctx);
}
