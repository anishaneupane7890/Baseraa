import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { ENSURE_UUIDV7_SQL } from "./sql/ensure-uuidv7";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL is not set. Define it in backend/.env before running migrations.",
  );
}

const migrationClient = postgres(databaseUrl, { max: 1 });

try {
  await migrationClient.unsafe(ENSURE_UUIDV7_SQL);
  const db = drizzle(migrationClient);
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("Database migrations applied successfully.");
} finally {
  await migrationClient.end();
}
