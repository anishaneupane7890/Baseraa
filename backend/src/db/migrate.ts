import { initRuntimeDb } from "./runtime";

const runtime = await initRuntimeDb({ autoMigrate: true });
try {
  console.log(
    `Database migrations applied successfully (${runtime.mode}: ${runtime.location}).`,
  );
} finally {
  await runtime.close();
}
