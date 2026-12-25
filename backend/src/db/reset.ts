import { rm } from "node:fs/promises";
import { createServices } from "../services";
import { DEFAULT_DATA_DIR, initRuntimeDb } from "./runtime";
import { DEMO_ACCOUNTS, seedDemoData } from "./seed";

const rawUrl = (process.env.DATABASE_URL ?? "").trim();
const isExternalPostgres =
  rawUrl.startsWith("postgres://") || rawUrl.startsWith("postgresql://");

if (isExternalPostgres && process.env.FORCE_DB_RESET !== "true") {
  console.error(
    "Refusing to reset external PostgreSQL DATABASE_URL automatically. Set FORCE_DB_RESET=true only if you intend to proceed.",
  );
  process.exit(1);
}

if (!isExternalPostgres) {
  await rm(DEFAULT_DATA_DIR, { recursive: true, force: true });
  console.log(`Cleared local embedded data directory: ${DEFAULT_DATA_DIR}`);
}

const runtime = await initRuntimeDb({ autoMigrate: true });
try {
  const services = createServices({ db: runtime.db });
  const result = await seedDemoData(services, runtime.db);
  console.log(
    `Database reset and re-seeded (${runtime.mode}: ${runtime.location}) — users: +${result.usersCreated}, properties: +${result.propertiesCreated}, blog posts: +${result.blogPostsCreated}.`,
  );
  console.log("Demo accounts (password: Password123!):");
  console.log(`  Admin:  ${DEMO_ACCOUNTS.admin.email}`);
  console.log(`  Seller: ${DEMO_ACCOUNTS.seller.email}`);
  console.log(`  Buyer:  ${DEMO_ACCOUNTS.buyer.email}`);
} finally {
  await runtime.close();
}
