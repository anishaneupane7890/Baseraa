import { and, desc, eq, ilike, isNull, or, sql, type SQL } from "drizzle-orm";
import { t, type Static } from "elysia";
import {
  appointments,
  properties,
  propertyMedia,
  users,
  type Property,
} from "../db/schema";
import {
  AvailabilityStatusSchema,
  EmailSchema,
  ModerationStatusSchema,
  UserRoleSchema,
  UuidSchema,
  varcharSchema,
  type UserPublic,
} from "../db/typebox";
import { toPublicUser, WhatsappNumberSchema } from "./auth.service";
import {
  Errors,
  buildPaginatedResult,
  generateAccountCode,
  getPgConstraintName,
  isPgErrorCode,
  normalizePagination,
  resolveServiceContext,
  validateSchema,
  type Actor,
  type PaginatedResult,
  type ResolvedServiceContext,
  type ServiceContext,
} from "./shared";

export const ModerateListingInputSchema = t.Object({
  status: t.UnionEnum(["approved", "rejected"] as const, {
    default: undefined,
  }),
});
export type ModerateListingInput = Static<typeof ModerateListingInputSchema>;

export const AdminModerationQueueFilterSchema = t.Object({
  moderationStatus: t.Optional(ModerationStatusSchema),
  availabilityStatus: t.Optional(AvailabilityStatusSchema),
  query: t.Optional(t.String()),
  page: t.Optional(t.Integer({ minimum: 1 })),
  pageSize: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
});
export type AdminModerationQueueFilter = Static<
  typeof AdminModerationQueueFilterSchema
>;

export const CreateUserByAdminInputSchema = t.Object({
  role: UserRoleSchema,
  fullName: varcharSchema(120),
  email: EmailSchema,
  password: t.String({ minLength: 8, maxLength: 128 }),
  whatsappNumber: t.Optional(t.Nullable(WhatsappNumberSchema)),
  isVerified: t.Optional(t.Boolean()),
});
export type CreateUserByAdminInput = Static<typeof CreateUserByAdminInputSchema>;

export const AdminListUsersFilterSchema = t.Object({
  role: t.Optional(UserRoleSchema),
  isVerified: t.Optional(t.Boolean()),
  query: t.Optional(t.String()),
  page: t.Optional(t.Integer({ minimum: 1 })),
  pageSize: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
});
export type AdminListUsersFilter = Static<typeof AdminListUsersFilterSchema>;

export interface ModerationQueueItem {
  property: Property;
  seller: {
    id: string;
    accountCode: string;
    fullName: string;
    isVerified: boolean;
  };
  mediaCount: number;
}

export class AdminService {
  private readonly ctx: ResolvedServiceContext;

  constructor(ctx?: ServiceContext) {
    this.ctx = resolveServiceContext(ctx);
  }

  private assertAdmin(actor: Actor) {
    if (actor.role !== "admin") {
      throw Errors.forbidden("Admin privileges are required");
    }
  }

  async moderateListing(
    adminActor: Actor,
    propertyId: string,
    input: ModerateListingInput,
  ): Promise<Property> {
    this.assertAdmin(adminActor);
    validateSchema(UuidSchema, propertyId);
    const data = validateSchema(ModerateListingInputSchema, input);
    const now = this.ctx.clock();

    const [property] = await this.ctx.db
      .select()
      .from(properties)
      .where(and(eq(properties.id, propertyId), isNull(properties.deletedAt)))
      .limit(1);

    if (!property) {
      throw Errors.notFound("Property listing not found");
    }

    if (data.status === "approved") {
      const [mediaCountRow] = await this.ctx.db
        .select({ count: sql<number>`count(*)::int` })
        .from(propertyMedia)
        .where(eq(propertyMedia.propertyId, propertyId));

      if ((mediaCountRow?.count ?? 0) < 1) {
        throw Errors.precondition(
          "Cannot approve a listing without at least one photo or video",
        );
      }
    }

    const [updated] = await this.ctx.db
      .update(properties)
      .set({
        moderationStatus: data.status,
        moderatedBy: adminActor.id,
        moderatedAt: now,
        ...(data.status === "rejected" ? { isFeatured: false } : {}),
        updatedAt: now,
      })
      .where(eq(properties.id, propertyId))
      .returning();

    return updated!;
  }

  async setListingTitleVerified(
    adminActor: Actor,
    propertyId: string,
    isTitleVerified: boolean,
  ): Promise<Property> {
    this.assertAdmin(adminActor);
    validateSchema(UuidSchema, propertyId);
    validateSchema(t.Boolean(), isTitleVerified);

    const [updated] = await this.ctx.db
      .update(properties)
      .set({
        isTitleVerified,
        updatedAt: this.ctx.clock(),
      })
      .where(and(eq(properties.id, propertyId), isNull(properties.deletedAt)))
      .returning();

    if (!updated) {
      throw Errors.notFound("Property listing not found");
    }
    return updated;
  }

  async setListingFeatured(
    adminActor: Actor,
    propertyId: string,
    isFeatured: boolean,
  ): Promise<Property> {
    this.assertAdmin(adminActor);
    validateSchema(UuidSchema, propertyId);
    validateSchema(t.Boolean(), isFeatured);

    const [property] = await this.ctx.db
      .select()
      .from(properties)
      .where(and(eq(properties.id, propertyId), isNull(properties.deletedAt)))
      .limit(1);

    if (!property) {
      throw Errors.notFound("Property listing not found");
    }

    if (isFeatured && property.moderationStatus !== "approved") {
      throw Errors.precondition(
        "Only approved listings can be featured",
      );
    }

    const [updated] = await this.ctx.db
      .update(properties)
      .set({
        isFeatured,
        updatedAt: this.ctx.clock(),
      })
      .where(eq(properties.id, propertyId))
      .returning();

    return updated!;
  }

  async setUserVerified(
    adminActor: Actor,
    userId: string,
    isVerified: boolean,
  ): Promise<UserPublic> {
    this.assertAdmin(adminActor);
    validateSchema(UuidSchema, userId);
    validateSchema(t.Boolean(), isVerified);

    const [updated] = await this.ctx.db
      .update(users)
      .set({
        isVerified,
        updatedAt: this.ctx.clock(),
      })
      .where(and(eq(users.id, userId), isNull(users.deletedAt)))
      .returning();

    if (!updated) {
      throw Errors.notFound("User account not found");
    }
    return toPublicUser(updated);
  }

  async listModerationQueue(
    adminActor: Actor,
    filters?: AdminModerationQueueFilter,
  ): Promise<PaginatedResult<ModerationQueueItem>> {
    this.assertAdmin(adminActor);
    const parsed = validateSchema(
      AdminModerationQueueFilterSchema,
      filters ?? {},
    );
    const { page, pageSize, offset } = normalizePagination(parsed);

    const conditions: SQL[] = [isNull(properties.deletedAt)];
    if (parsed.moderationStatus) {
      conditions.push(eq(properties.moderationStatus, parsed.moderationStatus));
    }
    if (parsed.availabilityStatus) {
      conditions.push(
        eq(properties.availabilityStatus, parsed.availabilityStatus),
      );
    }
    if (parsed.query && parsed.query.trim().length > 0) {
      const pattern = `%${parsed.query.trim()}%`;
      conditions.push(
        or(
          ilike(properties.title, pattern),
          ilike(properties.listingCode, pattern),
          ilike(properties.city, pattern),
          ilike(properties.locality, pattern),
          ilike(users.fullName, pattern),
        )!,
      );
    }

    const whereClause = and(...conditions);

    const [countRow] = await this.ctx.db
      .select({ count: sql<number>`count(*)::int` })
      .from(properties)
      .innerJoin(users, eq(properties.sellerId, users.id))
      .where(whereClause);

    const total = countRow?.count ?? 0;
    if (total === 0) {
      return buildPaginatedResult([], 0, page, pageSize);
    }

    const rows = await this.ctx.db
      .select({
        property: properties,
        seller: {
          id: users.id,
          accountCode: users.accountCode,
          fullName: users.fullName,
          isVerified: users.isVerified,
        },
        mediaCount: sql<number>`(SELECT count(*)::int FROM property_media pm WHERE pm.property_id = ${properties.id})`,
      })
      .from(properties)
      .innerJoin(users, eq(properties.sellerId, users.id))
      .where(whereClause)
      .orderBy(desc(properties.createdAt))
      .limit(pageSize)
      .offset(offset);

    return buildPaginatedResult(rows, total, page, pageSize);
  }

  async listUsers(
    adminActor: Actor,
    filters?: AdminListUsersFilter,
  ): Promise<PaginatedResult<UserPublic>> {
    this.assertAdmin(adminActor);
    const parsed = validateSchema(AdminListUsersFilterSchema, filters ?? {});
    const { page, pageSize, offset } = normalizePagination(parsed);

    const conditions: SQL[] = [isNull(users.deletedAt)];
    if (parsed.role) {
      conditions.push(eq(users.role, parsed.role));
    }
    if (parsed.isVerified !== undefined) {
      conditions.push(eq(users.isVerified, parsed.isVerified));
    }
    if (parsed.query && parsed.query.trim().length > 0) {
      const pattern = `%${parsed.query.trim()}%`;
      conditions.push(
        or(
          ilike(users.fullName, pattern),
          ilike(users.email, pattern),
          ilike(users.accountCode, pattern),
        )!,
      );
    }

    const whereClause = and(...conditions);

    const [countRow] = await this.ctx.db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(whereClause);

    const total = countRow?.count ?? 0;
    if (total === 0) {
      return buildPaginatedResult([], 0, page, pageSize);
    }

    const rows = await this.ctx.db
      .select()
      .from(users)
      .where(whereClause)
      .orderBy(desc(users.createdAt))
      .limit(pageSize)
      .offset(offset);

    return buildPaginatedResult(rows.map(toPublicUser), total, page, pageSize);
  }

  async createUserAccount(
    adminActor: Actor,
    input: CreateUserByAdminInput,
  ): Promise<UserPublic> {
    this.assertAdmin(adminActor);
    const data = validateSchema(CreateUserByAdminInputSchema, input);
    const email = data.email.trim().toLowerCase();
    const fullName = data.fullName.trim();
    if (fullName.length === 0) {
      throw Errors.validation("Full name cannot be blank");
    }

    const existing = await this.ctx.db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.email, email), isNull(users.deletedAt)))
      .limit(1);

    if (existing.length > 0) {
      throw Errors.conflict("An account with this email already exists");
    }

    const passwordHash = await Bun.password.hash(data.password, {
      algorithm: "argon2id",
    });

    const isVerified = data.isVerified ?? data.role === "admin";
    const maxAttempts = 5;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const accountCode = generateAccountCode(data.role);
      try {
        const [created] = await this.ctx.db
          .insert(users)
          .values({
            accountCode,
            role: data.role,
            fullName,
            email,
            passwordHash,
            whatsappNumber: data.whatsappNumber ?? null,
            isVerified,
          })
          .returning();
        if (!created) {
          throw new Error("Failed to insert user record");
        }
        return toPublicUser(created);
      } catch (err) {
        if (isPgErrorCode(err, "23505")) {
          const constraint = getPgConstraintName(err);
          if (constraint === "uq_idx_users_email_active") {
            throw Errors.conflict("An account with this email already exists");
          }
          if (
            constraint === "uq_users_account_code" &&
            attempt < maxAttempts - 1
          ) {
            continue;
          }
        }
        throw err;
      }
    }

    throw Errors.conflict("Unable to allocate a unique account code");
  }

  async deleteAppointment(
    adminActor: Actor,
    appointmentId: string,
  ): Promise<{ deleted: true }> {
    this.assertAdmin(adminActor);
    validateSchema(UuidSchema, appointmentId);

    const deleted = await this.ctx.db
      .delete(appointments)
      .where(eq(appointments.id, appointmentId))
      .returning({ id: appointments.id });

    if (deleted.length === 0) {
      throw Errors.notFound("Appointment not found");
    }

    return { deleted: true };
  }
}

export function createAdminService(ctx?: ServiceContext): AdminService {
  return new AdminService(ctx);
}
