import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    globalSetup: ["./test/global-setup.ts"],
    env: { DATABASE_URL: "file:./test.db" },
    // integration tests share one SQLite file
    fileParallelism: false,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      // `server-only` throws outside React Server Components; it is a no-op in tests
      "server-only": path.resolve(__dirname, "test/empty.ts"),
    },
  },
});
