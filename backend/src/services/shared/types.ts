import { t, type Static } from "elysia";
import { db as defaultDb, type DbClient } from "../../db";
import { UserRoleSchema, UuidSchema } from "../../db/typebox";
import {
  InMemoryStorageAdapter,
  NoopMailAdapter,
  type MailAdapter,
  type StorageAdapter,
} from "./adapters";

export const ActorSchema = t.Object({
  id: UuidSchema,
  role: UserRoleSchema,
});
export type Actor = Static<typeof ActorSchema>;

export const PaginationQuerySchema = t.Object({
  page: t.Optional(t.Integer({ minimum: 1 })),
  pageSize: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
});
export type PaginationQuery = Static<typeof PaginationQuerySchema>;

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export function normalizePagination(query?: PaginationQuery): {
  page: number;
  pageSize: number;
  offset: number;
} {
  const page = query?.page ?? 1;
  const pageSize = query?.pageSize ?? 20;
  return {
    page,
    pageSize,
    offset: (page - 1) * pageSize,
  };
}

export function buildPaginatedResult<T>(
  items: T[],
  total: number,
  page: number,
  pageSize: number,
): PaginatedResult<T> {
  return {
    items,
    total,
    page,
    pageSize,
    totalPages: total === 0 ? 0 : Math.ceil(total / pageSize),
  };
}

export interface ServiceContext {
  db?: DbClient;
  clock?: () => Date;
  storage?: StorageAdapter;
  mailer?: MailAdapter;
}

export interface ResolvedServiceContext {
  db: DbClient;
  clock: () => Date;
  storage: StorageAdapter;
  mailer: MailAdapter;
}

export function resolveServiceContext(
  ctx?: ServiceContext,
): ResolvedServiceContext {
  return {
    db: ctx?.db ?? defaultDb,
    clock: ctx?.clock ?? (() => new Date()),
    storage: ctx?.storage ?? new InMemoryStorageAdapter(),
    mailer: ctx?.mailer ?? new NoopMailAdapter(),
  };
}
