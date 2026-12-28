import { ensureRustfsRunning, getBackendPath, requireCmd, runInBackend, stopRustfs } from "./utils";

requireCmd("bun");

let childRunning = false;

const handleSignal = async (code: number) => {
	// If `bun dev` is running, let it receive the signal and unwind into `finally`
	if (childRunning) return;
	await stopRustfs();
	process.exit(code);
};

process.on("SIGINT", () => void handleSignal(130));
process.on("SIGTERM", () => void handleSignal(143));

let exitCode = 0;

try {
	await ensureRustfsRunning();
	childRunning = true;

	const scriptPath = getBackendPath("src/index.ts");

	exitCode = await runInBackend(["bun", "run", "--watch", "--hot", scriptPath]);

	// extCode = await runInBackend(["bun", "dev", ...process.argv.slice(2)]);
} finally {
	childRunning = false;
	await stopRustfs();
}

process.exit(exitCode);
