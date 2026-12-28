// backend/src/build-types.ts
import { existsSync, rmSync } from "node:fs";
import path from "node:path";

import { build } from "tsdown";

// Config — DTO/schema types only (App is built as its own entry)

const TYPE_GLOB_PATTERNS = [
	"typebox_schemas/**/*.ts",
	"src/auth/typebox-types.ts",
	"src/auth/user_class.ts",
	"src/error_handler/typebox_types.ts",
];

/** Packages kept as external imports in .d.mts (installed as frontend devDependencies). */
const KEEP_EXTERNAL = new Set(["elysia", "@sinclair/typebox", "zod", /^zod\/.*/, "better-auth"]);

const EXTERNAL_PATTERNS = [
	...[...KEEP_EXTERNAL].map((pkg) => new RegExp(`^${pkg}(?:/|$)`)),
	/^node:/,
	/^bun:/,
];

interface PackageJson {
	name: string;
	dependencies?: Record<string, string>;
	devDependencies?: Record<string, string>;
}

function findMonorepoRoot(startDir: string): string {
	let dir = path.resolve(startDir);
	while (true) {
		if (
			existsSync(path.join(dir, "backend", "package.json")) &&
			existsSync(path.join(dir, "frontend", "package.json"))
		) {
			return dir;
		}
		const parent = path.dirname(dir);
		if (parent === dir) throw new Error(`Could not find monorepo root from ${startDir}`);
		dir = parent;
	}
}

function isTypeName(name: string): boolean {
	return /^[A-Z]/.test(name);
}

const t0 = performance.now();
const rootDir = findMonorepoRoot(import.meta.dir);
const backendRoot = path.join(rootDir, "backend");
const tempTypesEntry = path.join(backendRoot, "src/__types_entry.tmp.ts");
const tempAppEntry = path.join(backendRoot, "src/__app_entry.tmp.ts");
const tempTsconfig = path.join(backendRoot, "tsconfig.types.tmp.json");
const outDir = path.join(backendRoot, "dist-types");
const bundledDts = path.join(outDir, "index.d.mts");
const bundledAppDts = path.join(outDir, "app.d.mts");
const nextGlobalDts = path.join(rootDir, "frontend/backend.global.d.mts");

const [backendPkg, frontendPkg, ...globResults] = await Promise.all([
	Bun.file(path.join(backendRoot, "package.json")).json() as Promise<PackageJson>,
	Bun.file(path.join(rootDir, "frontend/package.json")).json() as Promise<PackageJson>,
	...TYPE_GLOB_PATTERNS.map(async (pattern) => {
		const files: string[] = [];
		for await (const file of new Bun.Glob(pattern).scan({ cwd: backendRoot })) {
			if (!file.endsWith(".test.ts") && !file.endsWith(".spec.ts")) {
				files.push(file);
			}
		}
		return files;
	}),
]);

const typeExports: string[] = [];
for (const file of [...new Set(globResults.flat())].sort()) {
	const noExt = file.replace(/\.ts$/, "").replace(/\\/g, "/");
	const importPath = noExt.startsWith("src/") ? `./${noExt.slice("src/".length)}` : `../${noExt}`;
	typeExports.push(`export type * from "${importPath}";`);
}

await Promise.all([
	Bun.write(tempTypesEntry, `${typeExports.join("\n")}\n`),
	Bun.write(tempAppEntry, 'export type { App } from "./index";\n'),
	Bun.write(
		tempTsconfig,
		JSON.stringify(
			{
				extends: "./tsconfig.json",
				compilerOptions: {
					composite: false,
					incremental: false,
					declaration: true,
					emitDeclarationOnly: true,
					declarationMap: false,
					sourceMap: false,
					noEmit: false,
					skipLibCheck: true,
					skipDefaultLibCheck: true,
					types: ["bun"],
				},
				files: ["src/__types_entry.tmp.ts", "src/__app_entry.tmp.ts"],
				include: [],
			},
			null,
			2,
		),
	),
]);

try {
	await build({
		cwd: backendRoot,
		entry: {
			index: tempTypesEntry,
			app: tempAppEntry,
		},
		tsconfig: tempTsconfig,
		outDir,
		clean: true,
		fixedExtension: false,
		logLevel: "warn",
		deps: {
			neverBundle: EXTERNAL_PATTERNS,
			alwaysBundle: (id) => !EXTERNAL_PATTERNS.some((re) => re.test(id)),
			onlyBundle: false,
		},
		dts: {
			dtsOnly: true,
			sourcemap: false,
			generator: "tsgo",
			resolver: "oxc",
		},
	});
} finally {
	rmSync(tempTypesEntry, { force: true });
	rmSync(tempAppEntry, { force: true });
	rmSync(tempTsconfig, { force: true });
}

const [rawDts, rawAppDts] = await Promise.all([
	Bun.file(bundledDts).text(),
	Bun.file(bundledAppDts).text(),
]);

if (/^type\s+[A-Za-z_$][\w$]*\s*=\s*any\s*;/m.test(rawDts)) {
	throw new Error(
		"Generated declarations contain a direct 'any' type alias. Fix the source/bundling type loss before publishing backend types.",
	);
}

const globalTypeNames = new Set<string>();

let sanitizedDts = rawDts.replace(/^export\s+(declare\s+(?:const|let|var|function)\b)/gm, "$1");

sanitizedDts = sanitizedDts.replace(
	/^export\s+(?:type\s+)?\{([^}]+)\}\s*;?(?![ \t]*from\b)/gm,
	(_full, exportList: string) => {
		const kept: string[] = [];
		for (const part of exportList.split(",")) {
			const cleaned = part.trim().replace(/^type\s+/, "");
			if (!cleaned) continue;
			const [local, alias] = cleaned.split(/\s+as\s+/);
			const exportedName = (alias ?? local)?.trim();
			if (!exportedName || !isTypeName(exportedName)) continue;
			kept.push(cleaned);
			globalTypeNames.add(exportedName);
		}
		return kept.length > 0 ? `export type { ${kept.join(", ")} };` : "";
	},
);

for (const match of sanitizedDts.matchAll(
	/^export\s+(?:declare\s+)?(?:(?:abstract\s+)?class|(?:const\s+)?enum|interface|type)\s+([A-Za-z0-9_$]+)/gm,
)) {
	const name = match[1];
	if (name && isTypeName(name)) globalTypeNames.add(name);
}

const sortedTypes = [...globalTypeNames].sort();
const globalFile = `// AUTO-GENERATED by backend/src/build-types.ts — do not edit manually.
export {};
import type * as BackendTypes from "${backendPkg.name}/types";

declare global {
// Required so Elysia's Date$1 alias resolves cleanly to Date in the frontend
type Date$1 = Date;
${sortedTypes.map((name) => `  type ${name} = BackendTypes.${name};`).join("\n")}
}
`;

await Promise.all([Bun.write(bundledDts, sanitizedDts), Bun.write(nextGlobalDts, globalFile)]);

const installedInFrontend = new Set([
	...Object.keys(frontendPkg.dependencies ?? {}),
	...Object.keys(frontendPkg.devDependencies ?? {}),
]);

const externalImports = new Set<string>();
for (const src of [sanitizedDts, rawAppDts]) {
	for (const match of src.matchAll(/(?:from\s+|import\()\s*["']([^./][^"']*?)["']/g)) {
		const spec = match[1];
		if (!spec || spec.startsWith("node:") || spec.startsWith("bun:")) continue;
		const pkg = spec.startsWith("@")
			? spec.split("/").slice(0, 2).join("/")
			: (spec.split("/")[0] ?? "");
		if (pkg) externalImports.add(pkg);
	}
}

const missing = [...externalImports].filter((pkg) => !installedInFrontend.has(pkg));
if (missing.length > 0) {
	console.warn(
		`⚠ Add to frontend devDependencies so .d.mts resolves cleanly: ${missing.join(", ")}`,
	);
}

console.log(
	`✓ Wrote ${sortedTypes.length} global types → dist-types/index.d.mts, app.d.mts & frontend/backend.global.d.mts (${(performance.now() - t0).toFixed(0)}ms)`,
);
