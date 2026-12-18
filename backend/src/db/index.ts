import type { PgDatabase } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

function resolveConnectionString(connectionString?: string): string {
  const url = connectionString ?? process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Define it in backend/.env or pass a connection string to createDb().",
    );
  }
  return url;
}

export function createDb(connectionString?: string) {
  const client = postgres(resolveConnectionString(connectionString));
  return drizzle(client, { schema });
}

export type Database = ReturnType<typeof createDb>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type DbClient = PgDatabase<any, typeof schema>;

let cachedDb: Database | undefined;

export function getDb(): Database {
  if (!cachedDb) {
    cachedDb = createDb();
  }
  return cachedDb;
}

export const db: Database = new Proxy({} as Database, {
  get(_target, prop, receiver) {
    const instance = getDb();
    const value = Reflect.get(instance, prop, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

export { schema };
export * from "./schema";
export * from "./typebox";
