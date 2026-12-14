// Database for the Cloudflare Worker: Cloudflare D1 through Prisma's D1 driver adapter.
// Replaces db-runtime.ts in the Worker build (DEPLOY_TARGET=cloudflare, see next.config.ts).
//
// As the OpenNext docs recommend, a client is created per request instead of once per isolate:
// the Worker's isolate is shared by many requests and a client must not outlive the request
// whose binding it was built from. Within one request the client is reused.
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { PrismaD1 } from "@prisma/adapter-d1";
import { PrismaClient as WorkerdPrismaClient } from "@/generated/prisma-workerd/client";
import type { PrismaClient } from "@/generated/prisma/client";

const perRequest = new WeakMap<object, PrismaClient>();

export function getDb(): PrismaClient {
  const { env, ctx } = getCloudflareContext();
  let client = perRequest.get(ctx);
  if (!client) {
    if (!env.DB) throw new Error("A DB (D1) binding hiányzik – lásd wrangler.jsonc és DEPLOY.md.");
    // Both clients are generated from the same schema and have the same API;
    // only how they load the query compiler differs.
    client = new WorkerdPrismaClient({ adapter: new PrismaD1(env.DB) }) as unknown as PrismaClient;
    perRequest.set(ctx, client);
  }
  return client;
}
