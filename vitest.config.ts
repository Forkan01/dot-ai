import { configDefaults, defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
  test: {
    environment: "node",
    // Live Redis tests require a separate opt-in configuration and scratch DB.
    exclude: [...configDefaults.exclude, "tests/integration/**"],
  },
});