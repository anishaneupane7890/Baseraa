import { resolve } from "node:path";

const ROOT = resolve(import.meta.dir, "..");
const BACKEND_DIR = resolve(ROOT, "backend");
const FRONTEND_DIR = resolve(ROOT, "frontend");
const BACKEND_PORT = Number(process.env.PORT ?? 3001);
const HEALTH_URL = `http://127.0.0.1:${BACKEND_PORT}/health`;

function prefixStream(
  stream: ReadableStream<Uint8Array> | null,
  label: string,
  writer: (chunk: string) => void,
) {
  if (!stream) return;
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let remainder = "";

  void (async () => {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      const text = remainder + decoder.decode(value, { stream: true });
      const lines = text.split(/\r?\n/);
      remainder = lines.pop() ?? "";
      for (const line of lines) {
        writer(`[${label}] ${line}\n`);
      }
    }
    if (remainder) {
      writer(`[${label}] ${remainder}\n`);
    }
  })();
}

async function waitForHealth(timeoutMs = 30_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(HEALTH_URL);
      if (res.ok) return;
    } catch {
      // Backend still starting up
    }
    await Bun.sleep(250);
  }
  throw new Error(`Timed out waiting for backend health check at ${HEALTH_URL}`);
}

export async function runStack(mode: "dev" | "start"): Promise<void> {
  const children: Bun.Subprocess[] = [];
  let shuttingDown = false;

  const stopAll = async (exitCode = 0) => {
    if (shuttingDown) return;
    shuttingDown = true;
    for (const child of children) {
      try {
        child.kill();
      } catch {
        // Ignore already exited processes
      }
    }
    await Promise.allSettled(children.map((c) => c.exited));
    process.exit(exitCode);
  };

  process.on("SIGINT", () => {
    void stopAll(0);
  });
  process.on("SIGTERM", () => {
    void stopAll(0);
  });

  if (mode === "start") {
    const buildIdPath = resolve(FRONTEND_DIR, ".next/BUILD_ID");
    const hasBuild = await Bun.file(buildIdPath).exists();
    if (!hasBuild) {
      console.log("[baseraa] Production build not found. Building frontend...");
      const buildProc = Bun.spawn(["bun", "run", "build"], {
        cwd: FRONTEND_DIR,
        stdout: "inherit",
        stderr: "inherit",
      });
      const buildCode = await buildProc.exited;
      if (buildCode !== 0) {
        process.exit(buildCode);
      }
    }
  }

  console.log(`[baseraa] Starting backend (${mode}) on port ${BACKEND_PORT}...`);
  const backend = Bun.spawn(["bun", "run", mode], {
    cwd: BACKEND_DIR,
    stdout: "pipe",
    stderr: "pipe",
    env: process.env,
  });
  children.push(backend);
  prefixStream(backend.stdout, "backend", (c) => process.stdout.write(c));
  prefixStream(backend.stderr, "backend", (c) => process.stderr.write(c));

  void backend.exited.then((code) => {
    if (!shuttingDown) {
      console.error(`[baseraa] Backend exited unexpectedly (code ${code}).`);
      void stopAll(code || 1);
    }
  });

  try {
    await waitForHealth();
  } catch (err) {
    console.error(
      err instanceof Error ? err.message : "Backend failed health check.",
    );
    await stopAll(1);
    return;
  }

  console.log("[baseraa] Starting frontend on http://localhost:3000...");
  const frontend = Bun.spawn(["bun", "run", mode], {
    cwd: FRONTEND_DIR,
    stdout: "pipe",
    stderr: "pipe",
    env: process.env,
  });
  children.push(frontend);
  prefixStream(frontend.stdout, "frontend", (c) => process.stdout.write(c));
  prefixStream(frontend.stderr, "frontend", (c) => process.stderr.write(c));

  const code = await frontend.exited;
  if (!shuttingDown) {
    await stopAll(code);
  }
}

if (import.meta.main) {
  await runStack("dev");
}
