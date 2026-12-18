import { createApp, resolveDefaultStorageAdapter } from "./app";
import { createServices } from "./services";

export * from "./app";
export * from "./http/schemas";
export * from "./services";
export * from "./db";

if (import.meta.main) {
  const port = Number(process.env.PORT ?? 3001);
  const hostname = process.env.HOSTNAME ?? "0.0.0.0";
  const sweepIntervalMs = Number(
    process.env.ESCROW_SWEEP_INTERVAL_MS ?? 60_000,
  );

  const storage = resolveDefaultStorageAdapter();
  const services = createServices({ storage });
  const app = createApp({ services, storage });

  app.listen({ port, hostname });

  console.log(
    `Baseraa API listening at http://${app.server?.hostname ?? hostname}:${app.server?.port ?? port}`,
  );

  let sweepTimer: ReturnType<typeof setInterval> | undefined;
  if (
    process.env.DATABASE_URL &&
    Number.isFinite(sweepIntervalMs) &&
    sweepIntervalMs > 0
  ) {
    sweepTimer = setInterval(() => {
      services.escrow.sweepExpiredUltimatums().catch((err) => {
        console.error("[escrow-sweep] failed:", err);
      });
    }, sweepIntervalMs);
    sweepTimer.unref?.();
  }

  const shutdown = () => {
    if (sweepTimer) {
      clearInterval(sweepTimer);
    }
    app.stop(true).catch(() => {});
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
