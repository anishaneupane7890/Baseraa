# Baseraa Backend Rules & Architecture

## 1. Elysia TypeBox & Drizzle Schema Conventions
- Always import TypeBox primitives from `elysia` (`import { t, type Static } from "elysia"` and `TypeCompiler` from `"elysia/type-system"`). **Never** import `@sinclair/typebox` directly.
- Convert PostgreSQL `pgEnum` value arrays using `t.UnionEnum(readonlyValues)` and resolve TypeScript types with `Static<typeof Schema>`.
- Keep `src/db/typebox/*` strictly aligned with Drizzle `$inferSelect` and `$inferInsert` (verified via compile-time `Expect<Equal<...>>` checks in `src/db/typebox/typebox.test.ts`).
- When evolving Drizzle schemas in `src/db/schema/*`, generate forward migrations (`bun run db:generate`), verify `bun run db:check`, and update `../DATABASE_SCHEMA.md`. Never edit already-applied historical migrations.

## 2. Domain Service Layer Patterns (`src/services/*`)
- Services are framework-decoupled classes with factory functions (`createXService(ctx?: ServiceContext)`) accepting `{ db, clock, storage, mailer }`.
- Use `DbClient` (`PgDatabase<any, typeof schema>`) from `src/db/index.ts` so services accept production `postgres-js` clients, Drizzle transactions (`tx`), and PGlite test clients identically.
- Validate all DTO inputs at the service boundary using Elysia TypeBox schemas via `validateSchema(...)`.
- Throw typed `ServiceError` (`UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `VALIDATION_ERROR`, `PRECONDITION_FAILED`, `EXPIRED`) from `src/services/shared/errors.ts`.
- Perform monetary comparisons and arithmetic in exact 2-decimal `BigInt` minor units (`parseMoneyToMinor`, `subtractMoney`, `compareMoney`), never IEEE-754 floats.

## 3. Core Baseraa Domain Invariants
- **Unified User Role**: `users.role` is `'user' | 'admin'` (`BSR-ACC-*` / `BSR-ADM-*`). Any `'user'` acts as buyer on others' listings and seller on their own `sellerId` listings—never introduce separate buyer/seller logins.
- **Listing Media & Re-Moderation**: Creating a listing requires `>= 1` media item in an atomic transaction (with auto-assigned primary photo); deleting the last media item is forbidden. Non-admin owner edits on non-pending listings reset `moderationStatus` to `'pending'`.
- **Contact Gating vs. Appointments**: Public listing details redact owner `email`, `whatsappNumber`, and `whatsappDirectUrl` unless the viewer is the owner, `'admin'`, or has a booking reservation for that property with `transferStatus = 'verified'`. Authenticated users may still schedule site-visit appointments prior to paying a booking fee.
- **Escrow Settlement & Ultimatum Flow**:
  1. Buyer submits booking fee -> Admin verifies fee (`transferStatus = 'verified'`, unlocks contact).
  2. Seller approves with future `ultimatumDeadlineAt` (property becomes `'reserved'`) or rejects.
  3. Buyer submits remaining balance (`price - feeAmount`) before `ultimatumDeadlineAt`; missed deadlines expire (`dealStatus = 'expired'`) and release the property back to `'available'` (verified fees remain refundable via Admin).
  4. Admin verifies full funds -> Seller confirms property transfer -> Admin releases payout (`dealStatus = 'completed'`, property becomes `'sold'` or `'rented'`).

## 4. Verification Requirements
- Run `bun test` (includes real-Postgres `@electric-sql/pglite` tests executing `./drizzle` migrations), `bun run typecheck`, and `bun run db:check` after any schema or service change.
