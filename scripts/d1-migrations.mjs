// Mirrors Prisma's migrations into the folder layout wrangler expects for D1:
//   prisma/migrations/<name>/migration.sql  ->  migrations/<name>.sql
// Prisma stays the source of truth (`prisma migrate dev` locally); wrangler applies the copies to D1
// and records them in its own d1_migrations table.
//
//   node scripts/d1-migrations.mjs          write / update the copies
//   node scripts/d1-migrations.mjs --check  exit 1 if the copies are missing or out of date
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const prismaDir = path.join(root, "prisma", "migrations");
const d1Dir = path.join(root, "migrations");

export function expectedD1Migrations() {
  return fs
    .readdirSync(prismaDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(prismaDir, d.name, "migration.sql")))
    .map((d) => d.name)
    .sort()
    .map((name) => ({
      file: `${name}.sql`,
      sql: fs.readFileSync(path.join(prismaDir, name, "migration.sql"), "utf8").replace(/\r\n/g, "\n"),
    }));
}

function actualD1Migrations() {
  if (!fs.existsSync(d1Dir)) return [];
  return fs
    .readdirSync(d1Dir)
    .filter((f) => f.endsWith(".sql"))
    .sort()
    .map((file) => ({ file, sql: fs.readFileSync(path.join(d1Dir, file), "utf8").replace(/\r\n/g, "\n") }));
}

export function d1MigrationsInSync() {
  const a = JSON.stringify(expectedD1Migrations());
  const b = JSON.stringify(actualD1Migrations());
  return a === b;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  if (process.argv.includes("--check")) {
    if (!d1MigrationsInSync()) {
      console.error("migrations/ is out of date: run `npm run db:d1:sync`.");
      process.exit(1);
    }
    console.log("migrations/ is in sync with prisma/migrations.");
  } else {
    // never delete a migration wrangler may already have applied; only add / update
    fs.mkdirSync(d1Dir, { recursive: true });
    for (const m of expectedD1Migrations()) fs.writeFileSync(path.join(d1Dir, m.file), m.sql);
    console.log(`migrations/: ${expectedD1Migrations().length} file(s) written.`);
  }
}
