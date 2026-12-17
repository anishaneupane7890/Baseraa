import { sql } from "drizzle-orm";
import {
  boolean,
  char,
  check,
  foreignKey,
  index,
  inet,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { userRoleEnum } from "./enums";

export const users = pgTable(
  "users",
  {
    id: uuid("id")
      .notNull()
      .default(sql`uuidv7()`),
    accountCode: varchar("account_code", { length: 20 }).notNull(),
    role: userRoleEnum("role").notNull(),
    fullName: varchar("full_name", { length: 120 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    passwordHash: text("password_hash").notNull(),
    whatsappNumber: varchar("whatsapp_number", { length: 20 }),
    isVerified: boolean("is_verified").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    primaryKey({ name: "pk_users", columns: [t.id] }),
    unique("uq_users_account_code").on(t.accountCode),
    check("ck_users_email_lower", sql`${t.email} = lower(${t.email})`),
    check(
      "ck_users_account_code_role",
      sql`(${t.role} = 'buyer' AND ${t.accountCode} ~ '^BSR-ACC-[0-9]{4,}$') OR (${t.role} = 'seller' AND ${t.accountCode} ~ '^BSR-SLR-[0-9]{4,}$') OR (${t.role} = 'admin' AND ${t.accountCode} ~ '^BSR-ADM-[0-9]{4,}$')`,
    ),
    check(
      "ck_users_whatsapp_e164",
      sql`${t.whatsappNumber} IS NULL OR ${t.whatsappNumber} ~ '^\\+[1-9][0-9]{6,14}$'`,
    ),
    uniqueIndex("uq_idx_users_email_active")
      .on(t.email)
      .where(sql`${t.deletedAt} IS NULL`),
    index("idx_users_role_created")
      .on(t.role, t.createdAt.desc())
      .where(sql`${t.deletedAt} IS NULL`),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id")
      .notNull()
      .default(sql`uuidv7()`),
    userId: uuid("user_id").notNull(),
    tokenHash: char("token_hash", { length: 64 }).notNull(),
    userAgent: varchar("user_agent", { length: 255 }),
    ipAddress: inet("ip_address"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ name: "pk_sessions", columns: [t.id] }),
    foreignKey({
      name: "fk_sessions_user",
      columns: [t.userId],
      foreignColumns: [users.id],
    }).onDelete("cascade"),
    unique("uq_sessions_token_hash").on(t.tokenHash),
    check("ck_sessions_expiry", sql`${t.expiresAt} > ${t.createdAt}`),
    index("idx_sessions_user_active")
      .on(t.userId, t.expiresAt)
      .where(sql`${t.revokedAt} IS NULL`),
  ],
);

export const passwordResetTokens = pgTable(
  "password_reset_tokens",
  {
    id: uuid("id")
      .notNull()
      .default(sql`uuidv7()`),
    userId: uuid("user_id").notNull(),
    tokenHash: char("token_hash", { length: 64 }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ name: "pk_password_reset_tokens", columns: [t.id] }),
    foreignKey({
      name: "fk_pwd_reset_user",
      columns: [t.userId],
      foreignColumns: [users.id],
    }).onDelete("cascade"),
    unique("uq_pwd_reset_token_hash").on(t.tokenHash),
    check("ck_pwd_reset_expiry", sql`${t.expiresAt} > ${t.createdAt}`),
    index("idx_pwd_reset_user_unused")
      .on(t.userId, t.expiresAt)
      .where(sql`${t.usedAt} IS NULL`),
  ],
);
