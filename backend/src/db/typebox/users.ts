import { t, type Static } from "elysia";
import { UserRoleSchema } from "./enums";
import {
  IpAddressSchema,
  LowercaseEmailSchema,
  NonEmptyTextSchema,
  NullableTimestampSchema,
  Sha256HashSchema,
  TimestampSchema,
  UuidSchema,
  makeInsertSchema,
  makeUpdateSchema,
  varcharSchema,
} from "./shared";

export const UserSelectSchema = t.Object({
  id: UuidSchema,
  accountCode: t.String({
    minLength: 1,
    maxLength: 20,
    pattern: "^BSR-(ACC|SLR|ADM)-[0-9]{4,}$",
  }),
  role: UserRoleSchema,
  fullName: varcharSchema(120),
  email: LowercaseEmailSchema,
  passwordHash: NonEmptyTextSchema,
  whatsappNumber: t.Nullable(
    t.String({
      maxLength: 20,
      pattern: "^\\+[1-9][0-9]{6,14}$",
    }),
  ),
  isVerified: t.Boolean(),
  createdAt: TimestampSchema,
  updatedAt: TimestampSchema,
  deletedAt: NullableTimestampSchema,
});

export const UserInsertSchema = makeInsertSchema(UserSelectSchema, [
  "id",
  "whatsappNumber",
  "isVerified",
  "createdAt",
  "updatedAt",
  "deletedAt",
]);

export const UserUpdateSchema = makeUpdateSchema(UserSelectSchema, [
  "id",
  "createdAt",
]);

export const UserPublicSchema = t.Omit(UserSelectSchema, ["passwordHash"]);

export type UserSelect = Static<typeof UserSelectSchema>;
export type UserInsert = Static<typeof UserInsertSchema>;
export type UserUpdate = Static<typeof UserUpdateSchema>;
export type UserPublic = Static<typeof UserPublicSchema>;

export const SessionSelectSchema = t.Object({
  id: UuidSchema,
  userId: UuidSchema,
  tokenHash: Sha256HashSchema,
  userAgent: t.Nullable(varcharSchema(255, 0)),
  ipAddress: t.Nullable(IpAddressSchema),
  expiresAt: TimestampSchema,
  revokedAt: NullableTimestampSchema,
  createdAt: TimestampSchema,
});

export const SessionInsertSchema = makeInsertSchema(SessionSelectSchema, [
  "id",
  "userAgent",
  "ipAddress",
  "revokedAt",
  "createdAt",
]);

export const SessionUpdateSchema = makeUpdateSchema(SessionSelectSchema, [
  "id",
  "userId",
  "createdAt",
]);

export type SessionSelect = Static<typeof SessionSelectSchema>;
export type SessionInsert = Static<typeof SessionInsertSchema>;
export type SessionUpdate = Static<typeof SessionUpdateSchema>;

export const PasswordResetTokenSelectSchema = t.Object({
  id: UuidSchema,
  userId: UuidSchema,
  tokenHash: Sha256HashSchema,
  expiresAt: TimestampSchema,
  usedAt: NullableTimestampSchema,
  createdAt: TimestampSchema,
});

export const PasswordResetTokenInsertSchema = makeInsertSchema(
  PasswordResetTokenSelectSchema,
  ["id", "usedAt", "createdAt"],
);

export const PasswordResetTokenUpdateSchema = makeUpdateSchema(
  PasswordResetTokenSelectSchema,
  ["id", "userId", "createdAt"],
);

export type PasswordResetTokenSelect = Static<
  typeof PasswordResetTokenSelectSchema
>;
export type PasswordResetTokenInsert = Static<
  typeof PasswordResetTokenInsertSchema
>;
export type PasswordResetTokenUpdate = Static<
  typeof PasswordResetTokenUpdateSchema
>;
