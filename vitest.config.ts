import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: [...configDefaults.exclude, "services/**"],
    globalSetup: "src/test/postgres.ts",
    setupFiles: "src/test/quick-passwords.ts",
    testTimeout: 30_000,
    hookTimeout: 120_000,
  },
});
