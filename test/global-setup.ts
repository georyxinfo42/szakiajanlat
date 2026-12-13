import { execSync } from "node:child_process";
import fs from "node:fs";

// Fresh SQLite DB for integration tests.
export default function setup() {
  for (const f of ["test.db", "test.db-journal"]) if (fs.existsSync(f)) fs.rmSync(f);
  execSync("npx prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL: "file:./test.db" },
    stdio: "ignore",
  });
}
