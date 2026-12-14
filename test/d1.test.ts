import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import Database from "better-sqlite3";
import { afterEach, describe, expect, it } from "vitest";
import { d1MigrationsInSync, expectedD1Migrations } from "../scripts/d1-migrations.mjs";
import { exportSeedSql, sqlLiteral } from "../scripts/d1-seed.mjs";

const tmpDirs: string[] = [];
function freshDb() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "szaki-d1-test-"));
  tmpDirs.push(dir);
  const file = path.join(dir, "db.sqlite");
  const db = new Database(file);
  db.pragma("foreign_keys = ON"); // D1 enforces foreign keys
  for (const m of expectedD1Migrations() as { sql: string }[]) db.exec(m.sql);
  return { file, db };
}
afterEach(() => {
  for (const d of tmpDirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

const NOW = "2026-12-14T10:00:00.000+00:00";
function insertUser(db: Database.Database, id: string, email: string) {
  db.prepare(
    `INSERT INTO "User" (id, email, passwordHash, name, trialEndsAt, createdAt, updatedAt) VALUES (?, ?, 'x', ?, ?, ?, ?)`,
  ).run(id, email, "O'Brien Kft.", NOW, NOW, NOW);
  db.prepare(
    `INSERT INTO "Customer" (id, userId, name, createdAt, updatedAt) VALUES (?, ?, 'Ügyfél', ?, ?)`,
  ).run(`c-${id}`, id, NOW, NOW);
}
const count = (db: Database.Database, table: string) =>
  (db.prepare(`SELECT count(*) AS n FROM "${table}"`).get() as { n: number }).n;

describe("D1 migrations", () => {
  it("migrations/ mirrors prisma/migrations (run `npm run db:d1:sync` after `prisma migrate dev`)", () => {
    expect(d1MigrationsInSync()).toBe(true);
  });
});

describe("D1 seed export", () => {
  it("escapes SQL literals", () => {
    expect(sqlLiteral(null)).toBe("NULL");
    expect(sqlLiteral(12.5)).toBe("12.5");
    expect(sqlLiteral("O'Brien; DROP TABLE x")).toBe("'O''Brien; DROP TABLE x'");
    expect(() => sqlLiteral(Number.NaN)).toThrow();
  });

  it("re-running resets the demo accounts and leaves other users alone", () => {
    const seed = freshDb();
    insertUser(seed.db, "demo1", "demo@demo.szakiajanlat.hu");
    seed.db.close();
    const sql = exportSeedSql(seed.file);
    expect(sql).toContain(`DELETE FROM "User" WHERE "email" IN ('demo@demo.szakiajanlat.hu');`);

    const target = freshDb();
    insertUser(target.db, "real", "valodi@example.hu");
    target.db.exec(sql);
    target.db.exec(sql); // second run: cascade-deletes the old demo rows first, no duplicates
    expect(count(target.db, "User")).toBe(2);
    expect(count(target.db, "Customer")).toBe(2);
    const real = target.db.prepare(`SELECT name FROM "User" WHERE id = 'real'`).get() as { name: string };
    expect(real.name).toBe("O'Brien Kft.");
    target.db.close();
  });
});
