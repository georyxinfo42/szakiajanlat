import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components disabled on purpose: every page here is per-user and DB-driven,
  // so the classic dynamic rendering model is the simplest correct choice.
  serverExternalPackages: ["better-sqlite3", "@prisma/adapter-better-sqlite3", "@react-pdf/renderer"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
