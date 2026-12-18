import { and, eq, gt, isNull, ne, or } from "drizzle-orm";
import { t, type Static } from "elysia";
import {
  passwordResetTokens,
  sessions,
  users,
  type Session,
  type User,
} from "../db/schema";
import {
  EmailSchema,
  IpAddressSchema,
  UuidSchema,
  varcharSchema,
  type UserPublic,
  type UserRole,
} from "../db/typebox";
import {
  Errors,
  generateAccountCode,
  generateOpaqueToken,
  getPgConstraintName,
  isPgErrorCode,
  resolveServiceContext,
  sha256Hex,
  validateSchema,
  type Actor,
  type ResolvedServiceContext,
  type ServiceContext,
} from "./shared";

const DEFAULT_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;

export const WhatsappNumberSchema = t.String({
  maxLength: 20,
  pattern: "^\\+[1-9][0-9]{6,14}$",
});

export const RegisterInputSchema = t.Object({
  fullName: varcharSchema(120),
  email: EmailSchema,
  password: t.String({ minLength: 8, maxLength: 128 }),
  whatsappNumber: t.Optional(t.Nullable(WhatsappNumberSchema)),
  userAgent: t.Optional(t.Nullable(varcharSchema(255, 0))),
  ipAddress: t.Optional(t.Nullable(IpAddressSchema)),
  createSession: t.Optional(t.Boolean()),
});
export type RegisterInput = Static<typeof RegisterInputSchema>;

export const CreateAdminInputSchema = t.Object({
  fullName: varcharSchema(120),
  email: EmailSchema,
  password: t.String({ minLength: 8, maxLength: 128 }),
  whatsappNumber: t.Optional(t.Nullable(WhatsappNumberSchema)),
});
export type CreateAdminInput = Static<typeof CreateAdminInputSchema>;

export const LoginInputSchema = t.Object({
  email: EmailSchema,
  password: t.String({ minLength: 1, maxLength: 128 }),
  userAgent: t.Optional(t.Nullable(varcharSchema(255, 0))),
  ipAddress: t.Optional(t.Nullable(IpAddressSchema)),
});
export type LoginInput = Static<typeof LoginInputSchema>;

export const ChangePasswordInputSchema = t.Object({
  currentPassword: t.String({ minLength: 1, maxLength: 128 }),
  newPassword: t.String({ minLength: 8, maxLength: 128 }),
  keepCurrentSessionToken: t.Optional(t.String({ minLength: 1 })),
});
export type ChangePasswordInput = Static<typeof ChangePasswordInputSchema>;

export const RequestPasswordResetInputSchema = t.Object({
  email: EmailSchema,
});
export type RequestPasswordResetInput = Static<
  typeof RequestPasswordResetInputSchema
>;

export const ResetPasswordInputSchema = t.Object({
  token: t.String({ minLength: 16, maxLength: 256 }),
  newPassword: t.String({ minLength: 8, maxLength: 128 }),
});
export type ResetPasswordInput = Static<typeof ResetPasswordInputSchema>;

export interface AuthSessionResult {
  user: UserPublic;
  sessionToken: string;
  session: Session;
}

export interface RegisterResult {
  user: UserPublic;
  sessionToken: string | null;
  session: Session | null;
}

export interface AuthenticatedContext {
  user: UserPublic;
  actor: Actor;
  session: Session;
}

export function toPublicUser(user: User): UserPublic {
  const { passwordHash: _omitted, ...publicUser } = user;
  return publicUser;
}

export class AuthService {
  private readonly ctx: ResolvedServiceContext;

  constructor(ctx?: ServiceContext) {
    this.ctx = resolveServiceContext(ctx);
  }

  private async insertUserWithUniqueAccountCode(values: {
    role: UserRole;
    fullName: string;
    email: string;
    passwordHash: string;
    whatsappNumber: string | null;
    isVerified: boolean;
  }): Promise<User> {
    const maxAttempts = 5;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const accountCode = generateAccountCode(values.role);
      try {
        const [created] = await this.ctx.db
          .insert(users)
          .values({
            accountCode,
            role: values.role,
            fullName: values.fullName,
            email: values.email,
            passwordHash: values.passwordHash,
            whatsappNumber: values.whatsappNumber,
            isVerified: values.isVerified,
          })
          .returning();
        if (!created) {
          throw new Error("Failed to insert user record");
        }
        return created;
      } catch (err) {
        if (isPgErrorCode(err, "23505")) {
          const constraint = getPgConstraintName(err);
          if (constraint === "uq_idx_users_email_active") {
            throw Errors.conflict("An account with this email already exists");
          }
          if (constraint === "uq_users_account_code" && attempt < maxAttempts - 1) {
            continue;
          }
        }
        throw err;
      }
    }
    throw Errors.conflict("Unable to allocate a unique account code");
  }

  private async createSessionRecord(
    userId: string,
    meta?: { userAgent?: string | null; ipAddress?: string | null },
  ): Promise<{ sessionToken: string; session: Session }> {
    const rawToken = generateOpaqueToken(32);
    const tokenHash = sha256Hex(rawToken);
    const now = this.ctx.clock();
    const expiresAt = new Date(now.getTime() + DEFAULT_SESSION_TTL_MS);

    const [session] = await this.ctx.db
      .insert(sessions)
      .values({
        userId,
        tokenHash,
        userAgent: meta?.userAgent ?? null,
        ipAddress: meta?.ipAddress ?? null,
        expiresAt,
        createdAt: now,
      })
      .returning();

    if (!session) {
      throw new Error("Failed to create session record");
    }
    return { sessionToken: rawToken, session };
  }

  /**
   * Registers a unified Baseraa user (`role = 'user'`). Any user can both
   * browse/buy/book and list properties as a seller without separate logins.
   */
  async register(input: RegisterInput): Promise<RegisterResult> {
    const data = validateSchema(RegisterInputSchema, input);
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

    const user = await this.insertUserWithUniqueAccountCode({
      role: "user",
      fullName,
      email,
      passwordHash,
      whatsappNumber: data.whatsappNumber ?? null,
      isVerified: false,
    });

    if (data.createSession === false) {
      return {
        user: toPublicUser(user),
        sessionToken: null,
        session: null,
      };
    }

    const { sessionToken, session } = await this.createSessionRecord(user.id, {
      userAgent: data.userAgent,
      ipAddress: data.ipAddress,
    });

    return {
      user: toPublicUser(user),
      sessionToken,
      session,
    };
  }

  /**
   * Creates an Admin account (`role = 'admin'`, `BSR-ADM-*`).
   * Permitted only during initial bootstrap (when zero active admins exist)
   * or when invoked by an existing authenticated admin.
   */
  async createAdminAccount(
    actor: Actor | null,
    input: CreateAdminInput,
  ): Promise<UserPublic> {
    const data = validateSchema(CreateAdminInputSchema, input);

    if (actor) {
      if (actor.role !== "admin") {
        throw Errors.forbidden("Only admins can create admin accounts");
      }
    } else {
      const existingAdmins = await this.ctx.db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.role, "admin"), isNull(users.deletedAt)))
        .limit(1);
      if (existingAdmins.length > 0) {
        throw Errors.forbidden(
          "Admin bootstrap already completed; an existing admin must authorize new admin accounts",
        );
      }
    }

    const email = data.email.trim().toLowerCase();
    const fullName = data.fullName.trim();
    if (fullName.length === 0) {
      throw Errors.validation("Full name cannot be blank");
    }

    const passwordHash = await Bun.password.hash(data.password, {
      algorithm: "argon2id",
    });

    const user = await this.insertUserWithUniqueAccountCode({
      role: "admin",
      fullName,
      email,
      passwordHash,
      whatsappNumber: data.whatsappNumber ?? null,
      isVerified: true,
    });

    return toPublicUser(user);
  }

  async login(input: LoginInput): Promise<AuthSessionResult> {
    const data = validateSchema(LoginInputSchema, input);
    const email = data.email.trim().toLowerCase();

    const [user] = await this.ctx.db
      .select()
      .from(users)
      .where(and(eq(users.email, email), isNull(users.deletedAt)))
      .limit(1);

    if (!user) {
      throw Errors.unauthorized("Invalid email or password");
    }

    const matches = await Bun.password.verify(data.password, user.passwordHash);
    if (!matches) {
      throw Errors.unauthorized("Invalid email or password");
    }

    const { sessionToken, session } = await this.createSessionRecord(user.id, {
      userAgent: data.userAgent,
      ipAddress: data.ipAddress,
    });

    return {
      user: toPublicUser(user),
      sessionToken,
      session,
    };
  }

  async authenticateSession(rawToken: string): Promise<AuthenticatedContext> {
    if (!rawToken || rawToken.trim().length === 0) {
      throw Errors.unauthorized("Missing session token");
    }
    const tokenHash = sha256Hex(rawToken);
    const now = this.ctx.clock();

    const rows = await this.ctx.db
      .select({
        session: sessions,
        user: users,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(
        and(
          eq(sessions.tokenHash, tokenHash),
          isNull(sessions.revokedAt),
          gt(sessions.expiresAt, now),
          isNull(users.deletedAt),
        ),
      )
      .limit(1);

    const row = rows[0];
    if (!row) {
      throw Errors.unauthorized("Session is invalid or has expired");
    }

    return {
      user: toPublicUser(row.user),
      actor: { id: row.user.id, role: row.user.role },
      session: row.session,
    };
  }

  async logout(rawToken: string): Promise<{ revoked: boolean }> {
    if (!rawToken || rawToken.trim().length === 0) {
      return { revoked: false };
    }
    const tokenHash = sha256Hex(rawToken);
    const now = this.ctx.clock();
    const updated = await this.ctx.db
      .update(sessions)
      .set({ revokedAt: now })
      .where(and(eq(sessions.tokenHash, tokenHash), isNull(sessions.revokedAt)))
      .returning({ id: sessions.id });

    return { revoked: updated.length > 0 };
  }

  async revokeAllUserSessions(
    actor: Actor,
    userId: string,
  ): Promise<{ revokedCount: number }> {
    validateSchema(UuidSchema, userId);
    if (actor.role !== "admin" && actor.id !== userId) {
      throw Errors.forbidden("Cannot revoke sessions for another user");
    }
    const now = this.ctx.clock();
    const updated = await this.ctx.db
      .update(sessions)
      .set({ revokedAt: now })
      .where(and(eq(sessions.userId, userId), isNull(sessions.revokedAt)))
      .returning({ id: sessions.id });

    return { revokedCount: updated.length };
  }

  async changePassword(
    actor: Actor,
    input: ChangePasswordInput,
  ): Promise<{ updated: true }> {
    const data = validateSchema(ChangePasswordInputSchema, input);
    const [user] = await this.ctx.db
      .select()
      .from(users)
      .where(and(eq(users.id, actor.id), isNull(users.deletedAt)))
      .limit(1);

    if (!user) {
      throw Errors.notFound("User account not found");
    }

    const valid = await Bun.password.verify(
      data.currentPassword,
      user.passwordHash,
    );
    if (!valid) {
      throw Errors.unauthorized("Current password is incorrect");
    }

    const newHash = await Bun.password.hash(data.newPassword, {
      algorithm: "argon2id",
    });
    const now = this.ctx.clock();
    const keepHash = data.keepCurrentSessionToken
      ? sha256Hex(data.keepCurrentSessionToken)
      : null;

    await this.ctx.db.transaction(async (tx) => {
      await tx
        .update(users)
        .set({ passwordHash: newHash, updatedAt: now })
        .where(eq(users.id, actor.id));

      await tx
        .update(sessions)
        .set({ revokedAt: now })
        .where(
          keepHash
            ? and(
                eq(sessions.userId, actor.id),
                isNull(sessions.revokedAt),
                ne(sessions.tokenHash, keepHash),
              )
            : and(eq(sessions.userId, actor.id), isNull(sessions.revokedAt)),
        );
    });

    return { updated: true };
  }

  async requestPasswordReset(
    input: RequestPasswordResetInput,
  ): Promise<{ accepted: true }> {
    const data = validateSchema(RequestPasswordResetInputSchema, input);
    const email = data.email.trim().toLowerCase();

    const [user] = await this.ctx.db
      .select()
      .from(users)
      .where(and(eq(users.email, email), isNull(users.deletedAt)))
      .limit(1);

    if (!user) {
      return { accepted: true };
    }

    const rawToken = generateOpaqueToken(32);
    const tokenHash = sha256Hex(rawToken);
    const now = this.ctx.clock();
    const expiresAt = new Date(now.getTime() + PASSWORD_RESET_TTL_MS);

    await this.ctx.db.transaction(async (tx) => {
      await tx
        .update(passwordResetTokens)
        .set({ usedAt: now })
        .where(
          and(
            eq(passwordResetTokens.userId, user.id),
            isNull(passwordResetTokens.usedAt),
          ),
        );

      await tx.insert(passwordResetTokens).values({
        userId: user.id,
        tokenHash,
        expiresAt,
        createdAt: now,
      });
    });

    await this.ctx.mailer.sendPasswordReset({
      to: user.email,
      fullName: user.fullName,
      resetToken: rawToken,
      expiresAt,
    });

    return { accepted: true };
  }

  async resetPassword(
    input: ResetPasswordInput,
  ): Promise<{ reset: true }> {
    const data = validateSchema(ResetPasswordInputSchema, input);
    const tokenHash = sha256Hex(data.token);
    const now = this.ctx.clock();

    const rows = await this.ctx.db
      .select({
        token: passwordResetTokens,
        user: users,
      })
      .from(passwordResetTokens)
      .innerJoin(users, eq(passwordResetTokens.userId, users.id))
      .where(
        and(
          eq(passwordResetTokens.tokenHash, tokenHash),
          isNull(users.deletedAt),
        ),
      )
      .limit(1);

    const row = rows[0];
    if (!row || row.token.usedAt !== null) {
      throw Errors.unauthorized("Password reset token is invalid");
    }
    if (row.token.expiresAt <= now) {
      throw Errors.expired("Password reset token has expired");
    }

    const newHash = await Bun.password.hash(data.newPassword, {
      algorithm: "argon2id",
    });

    await this.ctx.db.transaction(async (tx) => {
      const consumed = await tx
        .update(passwordResetTokens)
        .set({ usedAt: now })
        .where(
          and(
            eq(passwordResetTokens.id, row.token.id),
            isNull(passwordResetTokens.usedAt),
          ),
        )
        .returning({ id: passwordResetTokens.id });

      if (consumed.length === 0) {
        throw Errors.unauthorized("Password reset token has already been used");
      }

      await tx
        .update(users)
        .set({ passwordHash: newHash, updatedAt: now })
        .where(eq(users.id, row.user.id));

      await tx
        .update(sessions)
        .set({ revokedAt: now })
        .where(
          and(
            eq(sessions.userId, row.user.id),
            or(isNull(sessions.revokedAt), gt(sessions.expiresAt, now)),
          ),
        );
    });

    return { reset: true };
  }
}

export function createAuthService(ctx?: ServiceContext): AuthService {
  return new AuthService(ctx);
}
