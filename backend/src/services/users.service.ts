import { and, eq, inArray, isNull, or } from "drizzle-orm";
import { t, type Static } from "elysia";
import {
  appointments,
  bookingReservations,
  properties,
  sessions,
  users,
} from "../db/schema";
import { UuidSchema, varcharSchema, type UserPublic } from "../db/typebox";
import { toPublicUser, WhatsappNumberSchema } from "./auth.service";
import {
  Errors,
  resolveServiceContext,
  validateSchema,
  type Actor,
  type ResolvedServiceContext,
  type ServiceContext,
} from "./shared";

export const UpdateProfileInputSchema = t.Object({
  fullName: t.Optional(varcharSchema(120)),
  whatsappNumber: t.Optional(t.Nullable(WhatsappNumberSchema)),
});
export type UpdateProfileInput = Static<typeof UpdateProfileInputSchema>;

export interface PublicOwnerSummary {
  id: string;
  accountCode: string;
  fullName: string;
  isVerified: boolean;
  createdAt: Date;
}

export class UsersService {
  private readonly ctx: ResolvedServiceContext;

  constructor(ctx?: ServiceContext) {
    this.ctx = resolveServiceContext(ctx);
  }

  async getMe(actor: Actor): Promise<UserPublic> {
    const [user] = await this.ctx.db
      .select()
      .from(users)
      .where(and(eq(users.id, actor.id), isNull(users.deletedAt)))
      .limit(1);

    if (!user) {
      throw Errors.notFound("Authenticated user account was not found");
    }
    return toPublicUser(user);
  }

  /**
   * Returns full `UserPublic` for self or Admin, and redacted `PublicOwnerSummary`
   * (without email or WhatsApp contact info) for other viewers.
   */
  async getById(
    actor: Actor | null,
    userId: string,
  ): Promise<UserPublic | PublicOwnerSummary> {
    validateSchema(UuidSchema, userId);

    const [user] = await this.ctx.db
      .select()
      .from(users)
      .where(and(eq(users.id, userId), isNull(users.deletedAt)))
      .limit(1);

    if (!user) {
      throw Errors.notFound("User account not found");
    }

    if (actor && (actor.role === "admin" || actor.id === user.id)) {
      return toPublicUser(user);
    }

    return {
      id: user.id,
      accountCode: user.accountCode,
      fullName: user.fullName,
      isVerified: user.isVerified,
      createdAt: user.createdAt,
    };
  }

  async updateProfile(
    actor: Actor,
    userId: string,
    input: UpdateProfileInput,
  ): Promise<UserPublic> {
    validateSchema(UuidSchema, userId);
    const data = validateSchema(UpdateProfileInputSchema, input);

    if (actor.role !== "admin" && actor.id !== userId) {
      throw Errors.forbidden("You can only update your own profile");
    }

    const patch: {
      fullName?: string;
      whatsappNumber?: string | null;
      updatedAt: Date;
    } = {
      updatedAt: this.ctx.clock(),
    };

    if (data.fullName !== undefined) {
      const trimmed = data.fullName.trim();
      if (trimmed.length === 0) {
        throw Errors.validation("Full name cannot be blank");
      }
      patch.fullName = trimmed;
    }

    if (data.whatsappNumber !== undefined) {
      patch.whatsappNumber = data.whatsappNumber;
    }

    const [updated] = await this.ctx.db
      .update(users)
      .set(patch)
      .where(and(eq(users.id, userId), isNull(users.deletedAt)))
      .returning();

    if (!updated) {
      throw Errors.notFound("User account not found");
    }

    return toPublicUser(updated);
  }

  /**
   * Soft-deletes a user account after verifying no active escrow obligations exist
   * either as a buyer or as a property owner.
   */
  async softDeleteAccount(
    actor: Actor,
    userId: string,
  ): Promise<{ deleted: true; deletedAt: Date }> {
    validateSchema(UuidSchema, userId);
    if (actor.role !== "admin" && actor.id !== userId) {
      throw Errors.forbidden("You can only delete your own account");
    }

    const now = this.ctx.clock();

    await this.ctx.db.transaction(async (tx) => {
      const [target] = await tx
        .select()
        .from(users)
        .where(and(eq(users.id, userId), isNull(users.deletedAt)))
        .limit(1);

      if (!target) {
        throw Errors.notFound("User account not found");
      }

      // Check active buyer escrow deals
      const buyerActiveBookings = await tx
        .select({ id: bookingReservations.id })
        .from(bookingReservations)
        .where(
          and(
            eq(bookingReservations.buyerId, userId),
            eq(bookingReservations.dealStatus, "active"),
          ),
        )
        .limit(1);

      if (buyerActiveBookings.length > 0) {
        throw Errors.precondition(
          "Cannot delete account while you have active escrow booking reservations",
        );
      }

      // Check owned properties with active escrow holds or reserved status
      const ownedListings = await tx
        .select({
          id: properties.id,
          availabilityStatus: properties.availabilityStatus,
        })
        .from(properties)
        .where(and(eq(properties.sellerId, userId), isNull(properties.deletedAt)));

      const ownedIds = ownedListings.map((p) => p.id);
      if (ownedListings.some((p) => p.availabilityStatus === "reserved")) {
        throw Errors.precondition(
          "Cannot delete account while an owned property is currently reserved in escrow",
        );
      }

      if (ownedIds.length > 0) {
        const activeSellerBookings = await tx
          .select({ id: bookingReservations.id })
          .from(bookingReservations)
          .where(
            and(
              inArray(bookingReservations.propertyId, ownedIds),
              eq(bookingReservations.dealStatus, "active"),
            ),
          )
          .limit(1);

        if (activeSellerBookings.length > 0) {
          throw Errors.precondition(
            "Cannot delete account while an owned listing has an active booking reservation",
          );
        }

        // Cancel pending/approved appointments on owned properties and soft-delete available listings
        await tx
          .update(appointments)
          .set({ status: "cancelled", updatedAt: now })
          .where(
            and(
              inArray(appointments.propertyId, ownedIds),
              inArray(appointments.status, ["pending", "approved"]),
            ),
          );

        await tx
          .update(properties)
          .set({ deletedAt: now, updatedAt: now })
          .where(
            and(
              inArray(properties.id, ownedIds),
              eq(properties.availabilityStatus, "available"),
              isNull(properties.deletedAt),
            ),
          );
      }

      // Cancel buyer's own pending/approved appointments
      await tx
        .update(appointments)
        .set({ status: "cancelled", updatedAt: now })
        .where(
          and(
            eq(appointments.buyerId, userId),
            inArray(appointments.status, ["pending", "approved"]),
          ),
        );

      // Revoke active sessions and soft-delete user
      await tx
        .update(sessions)
        .set({ revokedAt: now })
        .where(and(eq(sessions.userId, userId), isNull(sessions.revokedAt)));

      await tx
        .update(users)
        .set({ deletedAt: now, updatedAt: now })
        .where(
          and(
            eq(users.id, userId),
            or(isNull(users.deletedAt)),
          ),
        );
    });

    return { deleted: true, deletedAt: now };
  }
}

export function createUsersService(ctx?: ServiceContext): UsersService {
  return new UsersService(ctx);
}
