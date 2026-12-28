import { defineConfig } from "drizzle-kit";
import path from "node:path";

export default defineConfig({
  dialect: "sqlite",
  out: "././.drizzle_basera//sqlite",
  schema: path.resolve(import.meta.dir, "./database/tables"),
});
