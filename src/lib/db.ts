import type { PrismaClient } from "@/generated/prisma/client";
// Node: local SQLite (db-runtime.ts). Worker build: D1, one client per request (db-runtime.workerd.ts).
import { getDb } from "@/lib/db-runtime";

export { getDb };

/**
 * The Prisma client for the current request. Every property access is forwarded to `getDb()`,
 * so on Cloudflare each request uses its own D1-backed client while callers keep writing `db.user…`.
 */
export const db: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getDb();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
