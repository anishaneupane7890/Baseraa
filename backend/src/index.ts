import { createApp } from "./app";
import { DEFAULT_UPLOAD_DIR, initRuntimeDb } from "./db/runtime";
import { DEMO_ACCOUNTS, seedIfEmpty } from "./db/seed";
import { createServices } from "./services";
import {
  InMemoryStorageAdapter,
  LocalDiskStorageAdapter,
  type StorageAdapter,
} from "./services/shared";

export * from "./app";
export * from "./http/schemas";
export * from "./services";
export * from "./db";
export * from "./db/runtime";
export * from "./db/seed";

function resolveServerStorageAdapter(): {
  storage: StorageAdapter;
  location: string;
} {
  const configured = process.env.UPLOAD_DIR?.trim();
  if (configured === "memory") {
    return { storage: new InMemoryStorageAdapter(), location: "memory" };
  }
  const uploadDir = configured || DEFAULT_UPLOAD_DIR;
  return {
    storage: new LocalDiskStorageAdapter(uploadDir),
    location: uploadDir,
  };
}

if (import.meta.main) {
  const port = Number(process.env.PORT ?? 3001);
  const hostname = process.env.HOSTNAME ?? "0.0.0.0";
  const sweepIntervalMs = Number(
    process.env.ESCROW_SWEEP_INTERVAL_MS ?? 60_000,
  );

  const runtimeDb = await initRuntimeDb();
  const { storage, location: uploadLocation } = resolveServerStorageAdapter();
  const services = createServices({ db: runtimeDb.db, storage });

  let seeded = false;
  if (process.env.AUTO_SEED !== "false") {
    seeded = await seedIfEmpty(services, runtimeDb.db);
  }

  const app = createApp({ services, storage });
  app.listen({ port, hostname });

  console.log(
    `Baseraa API listening at http://${app.server?.hostname ?? hostname}:${app.server?.port ?? port}`,
  );
  console.log(`Database: ${runtimeDb.mode} (${runtimeDb.location})`);
  console.log(`Uploads:  ${uploadLocation}`);
  if (seeded) {
    console.log("Seeded demo accounts (password: Password123!):");
    console.log(`  Admin:  ${DEMO_ACCOUNTS.admin.email}`);
    console.log(`  Seller: ${DEMO_ACCOUNTS.seller.email}`);
    console.log(`  Buyer:  ${DEMO_ACCOUNTS.buyer.email}`);
  }

  let sweepTimer: ReturnType<typeof setInterval> | undefined;
  if (Number.isFinite(sweepIntervalMs) && sweepIntervalMs > 0) {
    sweepTimer = setInterval(() => {
      services.escrow.sweepExpiredUltimatums().catch((err) => {
        console.error("[escrow-sweep] failed:", err);
      });
    }, sweepIntervalMs);
    sweepTimer.unref?.();
  }

  let isShuttingDown = false;
  const shutdown = async () => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    if (sweepTimer) {
      clearInterval(sweepTimer);
    }
    await app.stop(true).catch(() => {});
    await runtimeDb.close().catch(() => {});
    process.exit(0);
  };

  process.on("SIGINT", () => {
    void shutdown();
  });
  process.on("SIGTERM", () => {
    void shutdown();
  });
}
