import { spawn, type ChildProcess } from "node:child_process";
import net from "node:net";
import path from "node:path";

function waitForPort(host: string, port: number, timeoutMs = 20_000): Promise<void> {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const sock = net.connect(port, host, () => {
        sock.end();
        resolve();
      });
      sock.on("error", () => {
        sock.destroy();
        if (Date.now() - start > timeoutMs) {
          reject(new Error(`Timed out waiting for ${host}:${port}`));
        } else {
          setTimeout(attempt, 350);
        }
      });
    };
    attempt();
  });
}

function prefixStream(stream: NodeJS.ReadableStream | null, label: string) {
  if (!stream) return;
  let buffer = "";
  stream.on("data", (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (line.trim()) console.log(`[${label}] ${line}`);
    }
  });
}

async function main() {
  const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
  const npxCmd = process.platform === "win32" ? "npx.cmd" : "npx";
  const children: ChildProcess[] = [];

  const shutdown = () => {
    for (const child of children) {
      if (!child.killed) child.kill("SIGINT");
    }
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  console.log("[dev] Starting local PostgreSQL (127.0.0.1:54329)...");
  const dbProc = spawn(npxCmd, ["tsx", "scripts/local-pg.ts"], {
    cwd: process.cwd(),
    shell: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  children.push(dbProc);
  prefixStream(dbProc.stdout, "db");
  prefixStream(dbProc.stderr, "db");

  await waitForPort("127.0.0.1", 54329);

  console.log("[dev] Starting Express API backend (http://localhost:4000)...");
  const apiProc = spawn(npmCmd, ["--prefix", "backend", "run", "dev"], {
    cwd: process.cwd(),
    shell: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  children.push(apiProc);
  prefixStream(apiProc.stdout, "api");
  prefixStream(apiProc.stderr, "api");

  console.log("[dev] Starting Next.js frontend (http://localhost:3000)...");
  const webProc = spawn(npxCmd, ["next", "dev"], {
    cwd: process.cwd(),
    shell: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  children.push(webProc);
  prefixStream(webProc.stdout, "web");
  prefixStream(webProc.stderr, "web");

  await new Promise(() => {});
}

main().catch((err) => {
  console.error("[dev] Startup error:", err);
  process.exit(1);
});
