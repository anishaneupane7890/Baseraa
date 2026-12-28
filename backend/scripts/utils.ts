import { existsSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

import type { Subprocess } from "bun";

export const logInfo = (msg: string): void => console.error(`▸ ${msg}`);
export const logWarn = (msg: string): void => console.error(`⚠ ${msg}`);
export const logErr = (msg: string): void => console.error(`❌ ${msg}`);

function resolveGitRoot(): string {
	if (!Bun.which("git")) return process.cwd();

	const res = Bun.spawnSync(["git", "rev-parse", "--show-toplevel"], {
		stdout: "pipe",
		stderr: "ignore",
	});

	if (res.exitCode === 0) {
		const out = res.stdout.toString().trim();
		if (out.length > 0) return resolve(out);
	}
	return process.cwd();
}

export const GIT_ROOT = resolveGitRoot();

export const INSIDE_MONOREPO: boolean = (() => {
	const override = process.env.INSIDE_MONOREPO;
	if (override === "true") return true;
	if (override === "false") return false;
	return existsSync(join(GIT_ROOT, "backend")) && existsSync(join(GIT_ROOT, "frontend"));
})();

export const FRONTEND_PATH = INSIDE_MONOREPO ? join(GIT_ROOT, "frontend") : GIT_ROOT;
export const BACKEND_PATH = INSIDE_MONOREPO ? join(GIT_ROOT, "backend") : GIT_ROOT;

export const getRootPath = (target = "."): string => resolve(GIT_ROOT, target);
export const getBackendPath = (target = "."): string => resolve(BACKEND_PATH, target);
export const getFrontendPath = (target = "."): string => resolve(FRONTEND_PATH, target);

export const RUSTFS_HOST = process.env.RUSTFS_HOST ?? "127.0.0.1";
export const RUSTFS_PORT = process.env.RUSTFS_PORT ?? "9000";
export const RUSTFS_CONSOLE_PORT = process.env.RUSTFS_CONSOLE_PORT ?? "9001";
export const RUSTFS_CONSOLE_ADDRESS = `${RUSTFS_HOST}:${RUSTFS_CONSOLE_PORT}`;

export const RUSTFS_ADDRESS = `${RUSTFS_HOST}:${RUSTFS_PORT}`;
export const RUSTFS_DATA_DIR = process.env.RUSTFS_DATA_DIR
	? resolve(process.env.RUSTFS_DATA_DIR)
	: getBackendPath(".rustfs-data");

export function requireCmd(cmd: string): string {
	const binPath = Bun.which(cmd);
	if (!binPath) {
		logErr(`Required command '${cmd}' not found in PATH.`);
		process.exit(1);
	}
	return binPath;
}

export async function runInBackend(cmd: string[]): Promise<number> {
	const proc = Bun.spawn(cmd, {
		cwd: BACKEND_PATH,
		stdin: "inherit",
		stdout: "inherit",
		stderr: "inherit",
	});

	const exitCode = await proc.exited;

	if (exitCode !== 0) {
		console.error("");
		logErr(`Command failed with exit code ${exitCode}: ${cmd.join(" ")}`);
		logInfo(`Debug manually: cd "${BACKEND_PATH}" && ${cmd.join(" ")}`);
	}

	return exitCode;
}

let rustfsProc: Subprocess | null = null;
let isStopping = false;

export async function isRustfsRunning(): Promise<boolean> {
	try {
		const res = await fetch(`http://${RUSTFS_ADDRESS}/health/ready`, {
			signal: AbortSignal.timeout(500),
		});
		return res.ok;
	} catch {
		return false;
	}
}

export async function ensureRustfsRunning(): Promise<void> {
	requireCmd("rustfs");

	if (await isRustfsRunning()) {
		logInfo(
			`RustFS daemon is already running (API: http://${RUSTFS_ADDRESS}, Console: http://${RUSTFS_CONSOLE_ADDRESS}).`,
		);
		return;
	}

	mkdirSync(RUSTFS_DATA_DIR, { recursive: true });
	logInfo(`Starting RustFS daemon (${RUSTFS_ADDRESS} -> ${RUSTFS_DATA_DIR})...`);

	rustfsProc = Bun.spawn(["rustfs", RUSTFS_DATA_DIR], {
		stdin: "ignore",
		stdout: "ignore",
		stderr: "inherit",
		env: {
			...process.env,
			RUSTFS_ADDRESS,
			RUSTFS_CONSOLE_ADDRESS,
			RUSTFS_CONSOLE_ENABLE: process.env.RUSTFS_CONSOLE_ENABLE ?? "true",
			RUSTFS_ACCESS_KEY: process.env.RUSTFS_ACCESS_KEY ?? "rustfsadmin",
			RUSTFS_SECRET_KEY: process.env.RUSTFS_SECRET_KEY ?? "rustfsadmin",
			RUSTFS_CHECK_UPDATE: "false",
			RUSTFS_OBS_LOGGER_LEVEL: process.env.RUSTFS_OBS_LOGGER_LEVEL ?? "warn",
		},
	});

	for (let i = 0; i < 50; i++) {
		if (await isRustfsRunning()) {
			logInfo(
				`RustFS daemon is ready (PID: ${rustfsProc.pid}) — S3: http://${RUSTFS_ADDRESS} | Console: http://${RUSTFS_CONSOLE_ADDRESS}`,
			);
			return;
		}

		// Abort early if the background process crashed immediately
		if (rustfsProc.exitCode !== null) {
			logErr(`RustFS daemon exited unexpectedly (code: ${rustfsProc.exitCode}).`);
			rustfsProc = null;
			process.exit(1);
		}

		await Bun.sleep(100);
	}

	logErr("Timed out waiting for RustFS daemon to initialize.");
	await stopRustfs();
	process.exit(1);
}

export async function stopRustfs(): Promise<void> {
	if (isStopping || !rustfsProc || rustfsProc.exitCode !== null) return;
	isStopping = true;

	const proc = rustfsProc;
	logInfo(`Shutting down temporary RustFS server (PID: ${proc.pid})...`);
	proc.kill();

	// Give RustFS up to 3s to flush and exit before forcing termination
	await Promise.race([proc.exited, Bun.sleep(3000)]);
	if (proc.exitCode === null) {
		proc.kill("SIGKILL");
	}

	rustfsProc = null;
	isStopping = false;
}
