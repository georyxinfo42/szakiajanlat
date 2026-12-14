import { defineConfig } from "vitest/config";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    environment: "node",
    include: [
      "src/**/*.test.ts",
      "src/**/*.test.tsx",
      "test/**/*.test.ts",
      "test/**/*.test.tsx",
    ],
    globalSetup: ["./test/global-setup.ts"],
    env: { DATABASE_URL: "file:./test.db" },
    // integration tests share one SQLite file
    fileParallelism: false,
  },
  resolve: {
    alias: {
      "@": path.resolve(here, "src"),
      // `server-only` throws outside React Server Components; it is a no-op in tests
      "server-only": path.resolve(here, "test/empty.ts"),
    },
  },
});
