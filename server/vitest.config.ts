import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    // The API tests share one database, so run test files one after another
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
    // Loads server/.env (or TEST_DATABASE_URL) before the tests start
    setupFiles: ["./src/test/setup.ts"],
  },
});
