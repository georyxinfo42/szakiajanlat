import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

// `opennextjs-cloudflare build` runs `next build` with DEPLOY_TARGET=cloudflare (scripts/build-worker.mjs).
const isWorkerBuild = process.env.DEPLOY_TARGET === "cloudflare";

const baseConfig: NextConfig = {
  // Cache Components disabled on purpose: every page here is per-user and DB-driven,
  // so the classic dynamic rendering model is the simplest correct choice.
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // microphone: dictation (Web Speech API) on our own pages only
          { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=(self)" },
        ],
      },
    ];
  },
  // Node (dev / tests): keep the native SQLite driver out of the bundle.
  // Worker: everything is bundled; externals would need symlinks and native addons cannot run there.
  // (PDFs are made in the browser, see components/pdf-button.tsx, so react-pdf is not on the server.)
  serverExternalPackages: isWorkerBuild ? [] : ["better-sqlite3", "@prisma/adapter-better-sqlite3"],
  // Worker: bundle Prisma's runtime instead of tracing the whole package. As an external (Next's
  // default), the trace pulls in the Prisma CLI and the query compilers of every database
  // (~18 MB gzipped); bundled, only the SQLite compiler the generated D1 client imports ships.
  transpilePackages: isWorkerBuild ? ["@prisma/client"] : [],
  // Worker: importing a .wasm module (Prisma's query compiler) makes Turbopack's wasm loader use a
  // dynamic path, so the file trace matches all of node_modules. JS that is not imported does not end
  // up in the Worker, but OpenNext ships every traced .wasm file: the Prisma CLI's Postgres engine,
  // the compilers of every other database, next/og's renderer (~18 MB gzipped together). None of them
  // is used at runtime; the D1 query compiler comes from src/generated, not node_modules.
  outputFileTracingExcludes: isWorkerBuild
    ? { "**": ["node_modules/**/*.wasm", "node_modules/next/dist/compiled/@vercel/og/**"] }
    : {},
  experimental: {
    // logo uploads (max 500 KB) go through a Server Action
    serverActions: { bodySizeLimit: "2mb" },
  },
  turbopack: {
    // Worker build: swap Node-only modules for their Cloudflare counterparts.
    resolveAlias: isWorkerBuild
      ? {
          "@/lib/db-runtime": "./src/lib/db-runtime.workerd.ts",
          "@/lib/storage-runtime": "./src/lib/storage-runtime.workerd.ts",
        }
      : {},
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default function nextConfig(phase: string): NextConfig {
  return {
    ...baseConfig,
    // Next.js dev indicator: only in the development server, never in a build.
    devIndicators: phase === PHASE_DEVELOPMENT_SERVER ? { position: "bottom-right" } : false,
  };
}

// Cloudflare bindings (D1, R2 …) for `next dev`; a no-op outside the dev server.
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();
