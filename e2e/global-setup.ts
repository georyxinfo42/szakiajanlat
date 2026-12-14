// Local D1 for the e2e run (.wrangler/e2e): migrations + demo data, then the ids the tests need.
import { execFileSync } from "node:child_process";
import fs from "node:fs";

export const PERSIST = ".wrangler/e2e";
export const FIXTURE = ".wrangler/e2e-fixture.json";

export function wrangler(args: string[]): string {
  // wrangler's own entry point via node: no shell, so the SQL's quotes survive on Windows too
  return execFileSync(
    process.execPath,
    ["node_modules/wrangler/bin/wrangler.js", ...args],
    {
      encoding: "utf8",
      env: { ...process.env, WRANGLER_HIDE_BANNER: "true", CI: "true" },
    },
  );
}

export default async function globalSetup() {
  // The Worker (webServer) is already running on this database, so it is not deleted: migrations
  // are incremental and the seed first deletes only the demo accounts, so this is repeatable.
  wrangler([
    "d1",
    "migrations",
    "apply",
    "DB",
    "--local",
    "--persist-to",
    PERSIST,
  ]);
  execFileSync("node", ["scripts/d1-seed.mjs", ".wrangler/e2e-seed.sql"], {
    stdio: "ignore",
  });
  wrangler([
    "d1",
    "execute",
    "DB",
    "--local",
    "--persist-to",
    PERSIST,
    "--file",
    ".wrangler/e2e-seed.sql",
  ]);
  const out = wrangler([
    "d1",
    "execute",
    "DB",
    "--local",
    "--persist-to",
    PERSIST,
    "--json",
    "--command",
    `SELECT q.id, q."publicToken" AS token, q.number FROM "Quote" q JOIN "User" u ON u.id = q."userId" WHERE u.email = 'szerelo@demo.szakiajanlat.hu' AND q.status = 'SENT' LIMIT 1`,
  ]);
  const row = JSON.parse(out)[0].results[0] as {
    id: string;
    token: string;
    number: string;
  };
  if (!row) throw new Error("e2e: no SENT quote in the demo data");
  fs.writeFileSync(FIXTURE, JSON.stringify(row));
}
