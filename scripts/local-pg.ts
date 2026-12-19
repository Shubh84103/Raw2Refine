import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import path from "node:path";
import fs from "node:fs";

async function main() {
  const dataDir = path.resolve(process.cwd(), ".local-pg-data");
  fs.mkdirSync(dataDir, { recursive: true });

  const db = new PGlite(dataDir);
  await db.waitReady;

  const server = new PGLiteSocketServer({
    db,
    port: 54329,
    host: "127.0.0.1",
  });

  await server.start();
  console.log(
    "Local PostgreSQL (PGlite wire server) listening on 127.0.0.1:54329"
  );

  const shutdown = async () => {
    await server.stop();
    await db.close();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("Failed to start local PG server:", err);
  process.exit(1);
});
