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
  // Node (dev / tests): keep native and font-loading packages out of the bundle.
  // Worker: everything is bundled; externals would need symlinks and native addons cannot run there.
  serverExternalPackages: isWorkerBuild ? [] : ["better-sqlite3", "@prisma/adapter-better-sqlite3", "@react-pdf/renderer"],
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
