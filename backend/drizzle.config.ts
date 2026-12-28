import path from "node:path";

import { defineConfig } from "drizzle-kit";

export default defineConfig({
	dialect: "sqlite",
	out: "././.drizzle_basera//sqlite",
	schema: "./database/tables",
});
