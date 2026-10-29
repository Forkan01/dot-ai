import { defineConfig } from "vitest/config";

/**
 * Isolated, explicitly invoked BYOK Redis integration suite.
 * NEVER included by normal Vitest or production Next.js build requests.
 * The test itself requires a separate explicit opt-in environment variable.
 */
export default defineConfig({
  test:{
    environment:"node",
    include:["tests/integration/byokRedis.live.test.ts"],
    testTimeout:60_000,
    hookTimeout:10_000,
    maxWorkers:1,
  },
});
