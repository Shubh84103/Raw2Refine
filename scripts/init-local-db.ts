import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

async function main() {
  const dataDir = path.resolve(process.cwd(), ".local-pg-data");
  fs.mkdirSync(dataDir, { recursive: true });

  console.log("[db:init] Starting embedded local PostgreSQL on 127.0.0.1:54329...");
  const db = new PGlite(dataDir);
  await db.waitReady;

  const server = new PGLiteSocketServer({
    db,
    port: 54329,
    host: "127.0.0.1",
  });
  await server.start();

  const backendDir = path.resolve(process.cwd(), "backend");
  const npxCmd = process.platform === "win32" ? "npx.cmd" : "npx";
  const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";

  try {
    console.log("[db:init] Generating Prisma client & pushing schema...");
    const push = spawnSync(npxCmd, ["prisma", "db", "push"], {
      cwd: backendDir,
      stdio: "inherit",
      shell: true,
    });
    if (push.status !== 0) {
      throw new Error(`prisma db push exited with code ${push.status}`);
    }

    console.log("[db:init] Seeding demo data...");
    const seed = spawnSync(npmCmd, ["run", "db:seed"], {
      cwd: backendDir,
      stdio: "inherit",
      shell: true,
    });
    if (seed.status !== 0) {
      throw new Error(`db:seed exited with code ${seed.status}`);
    }

    console.log("[db:init] Local database initialized and seeded successfully!");
  } finally {
    await server.stop();
    await db.close();
  }
}

main().catch((err) => {
  console.error("[db:init] Failed:", err);
  process.exit(1);
});
