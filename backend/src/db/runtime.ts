import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { drizzle as drizzlePg } from "drizzle-orm/postgres-js";
import { migrate as migratePg } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { setDefaultDb, type DbClient } from "./index";
import * as schema from "./schema";
import { ENSURE_UUIDV7_SQL } from "./sql/ensure-uuidv7";

export const BACKEND_ROOT = resolve(import.meta.dir, "../..");
export const DEFAULT_DATA_DIR = resolve(BACKEND_ROOT, ".data");
export const DEFAULT_PGLITE_DIR = resolve(DEFAULT_DATA_DIR, "pglite");
export const DEFAULT_UPLOAD_DIR = resolve(DEFAULT_DATA_DIR, "uploads");
const MIGRATIONS_FOLDER = resolve(BACKEND_ROOT, "drizzle");

export interface RuntimeDatabase {
  db: DbClient;
  mode: "postgres" | "pglite";
  location: string;
  close: () => Promise<void>;
}

function redactConnectionUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.password) {
      parsed.password = "****";
    }
    return parsed.toString();
  } catch {
    return rawUrl.replace(/\/\/([^:@/]+):([^@/]+)@/, "//$1:****@");
  }
}

export async function initRuntimeDb(options?: {
  databaseUrl?: string;
  autoMigrate?: boolean;
}): Promise<RuntimeDatabase> {
  const rawUrl = (
    options?.databaseUrl ??
    process.env.DATABASE_URL ??
    ""
  ).trim();
  const shouldMigrate =
    options?.autoMigrate ?? process.env.AUTO_MIGRATE !== "false";

  if (rawUrl.startsWith("postgres://") || rawUrl.startsWith("postgresql://")) {
    const client = postgres(rawUrl);
    try {
      if (shouldMigrate) {
        await client.unsafe(ENSURE_UUIDV7_SQL);
        const migrationDb = drizzlePg(client);
        await migratePg(migrationDb, { migrationsFolder: MIGRATIONS_FOLDER });
      }
      const db = drizzlePg(client, { schema });
      setDefaultDb(db);
      return {
        db,
        mode: "postgres",
        location: redactConnectionUrl(rawUrl),
        close: async () => {
          setDefaultDb(undefined);
          await client.end({ timeout: 5 });
        },
      };
    } catch (err) {
      await client.end({ timeout: 5 }).catch(() => {});
      throw err;
    }
  }

  if (rawUrl === "" || rawUrl === "memory" || rawUrl.startsWith("pglite:")) {
    const isMemory = rawUrl === "memory" || rawUrl === "pglite://memory";
    let pg: PGlite;
    let location: string;

    if (isMemory) {
      pg = new PGlite();
      location = "pglite://memory";
    } else {
      const stripped = rawUrl.startsWith("pglite://")
        ? rawUrl.slice("pglite://".length)
        : rawUrl.startsWith("pglite:")
          ? rawUrl.slice("pglite:".length)
          : "";
      const dataDir = stripped
        ? resolve(BACKEND_ROOT, stripped)
        : DEFAULT_PGLITE_DIR;
      await mkdir(dataDir, { recursive: true });
      pg = new PGlite(dataDir);
      location = dataDir;
    }

    try {
      await pg.exec(ENSURE_UUIDV7_SQL);
      if (shouldMigrate || isMemory) {
        const migrationDb = drizzlePglite(pg);
        await migratePglite(migrationDb, {
          migrationsFolder: MIGRATIONS_FOLDER,
        });
      }
      const db = drizzlePglite(pg, { schema });
      setDefaultDb(db);
      return {
        db,
        mode: "pglite",
        location,
        close: async () => {
          setDefaultDb(undefined);
          await pg.close();
        },
      };
    } catch (err) {
      await pg.close().catch(() => {});
      throw err;
    }
  }

  throw new Error(
    `Unsupported DATABASE_URL scheme "${rawUrl}". Use empty/pglite:// for embedded PostgreSQL or postgresql:// for an external PostgreSQL server.`,
  );
}
