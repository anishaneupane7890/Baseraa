import { t, type Static } from "elysia";
import type { Session } from "../../db/schema";
import {
  EmailSchema,
  SessionSelectSchema,
  TimestampSchema,
  UserPublicSchema,
  UuidSchema,
  varcharSchema,
} from "../../db/typebox";
import {
  CreateAdminInputSchema,
  RequestPasswordResetInputSchema,
  ResetPasswordInputSchema,
  WhatsappNumberSchema,
} from "../../services/auth.service";
import { UpdateProfileInputSchema } from "../../services/users.service";

export {
  CreateAdminInputSchema,
  RequestPasswordResetInputSchema,
  ResetPasswordInputSchema,
  UpdateProfileInputSchema,
};

export const SessionPublicSchema = t.Omit(SessionSelectSchema, ["tokenHash"]);
export type SessionPublic = Static<typeof SessionPublicSchema>;

export function toPublicSession(session: Session): SessionPublic {
  const { tokenHash: _omitted, ...publicSession } = session;
  return publicSession;
}

export const RegisterBodySchema = t.Object({
  fullName: varcharSchema(120),
  email: EmailSchema,
  password: t.String({ minLength: 8, maxLength: 128 }),
  whatsappNumber: t.Optional(t.Nullable(WhatsappNumberSchema)),
  createSession: t.Optional(t.Boolean()),
});
export type RegisterBody = Static<typeof RegisterBodySchema>;

export const LoginBodySchema = t.Object({
  email: EmailSchema,
  password: t.String({ minLength: 1, maxLength: 128 }),
});
export type LoginBody = Static<typeof LoginBodySchema>;

export const ChangePasswordBodySchema = t.Object({
  currentPassword: t.String({ minLength: 1, maxLength: 128 }),
  newPassword: t.String({ minLength: 8, maxLength: 128 }),
  keepCurrentSession: t.Optional(t.Boolean()),
});
export type ChangePasswordBody = Static<typeof ChangePasswordBodySchema>;

export const RegisterResponseSchema = t.Object({
  user: UserPublicSchema,
  sessionToken: t.Nullable(t.String()),
  session: t.Nullable(SessionPublicSchema),
});
export type RegisterResponse = Static<typeof RegisterResponseSchema>;

export const AuthSessionResponseSchema = t.Object({
  user: UserPublicSchema,
  sessionToken: t.String(),
  session: SessionPublicSchema,
});
export type AuthSessionResponse = Static<typeof AuthSessionResponseSchema>;

export const CurrentAuthResponseSchema = t.Object({
  user: UserPublicSchema,
  session: SessionPublicSchema,
});
export type CurrentAuthResponse = Static<typeof CurrentAuthResponseSchema>;

export const LogoutResponseSchema = t.Object({
  revoked: t.Boolean(),
});
export type LogoutResponse = Static<typeof LogoutResponseSchema>;

export const RevokeSessionsResponseSchema = t.Object({
  revokedCount: t.Integer({ minimum: 0 }),
});
export type RevokeSessionsResponse = Static<typeof RevokeSessionsResponseSchema>;

export const PasswordChangedResponseSchema = t.Object({
  updated: t.Literal(true),
});
export type PasswordChangedResponse = Static<typeof PasswordChangedResponseSchema>;

export const PasswordResetRequestedResponseSchema = t.Object({
  accepted: t.Literal(true),
});
export type PasswordResetRequestedResponse = Static<
  typeof PasswordResetRequestedResponseSchema
>;

export const PasswordResetCompletedResponseSchema = t.Object({
  reset: t.Literal(true),
});
export type PasswordResetCompletedResponse = Static<
  typeof PasswordResetCompletedResponseSchema
>;

export const PublicOwnerSummarySchema = t.Object({
  id: UuidSchema,
  accountCode: t.String(),
  fullName: t.String(),
  isVerified: t.Boolean(),
  createdAt: TimestampSchema,
});
export type PublicOwnerSummaryResponse = Static<typeof PublicOwnerSummarySchema>;

export const UserProfileLookupResponseSchema = t.Union([
  UserPublicSchema,
  PublicOwnerSummarySchema,
]);
export type UserProfileLookupResponse = Static<
  typeof UserProfileLookupResponseSchema
>;
