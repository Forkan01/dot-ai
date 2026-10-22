#!/usr/bin/env node
/**
 * E4-B3C-L — local developer-only synthetic dry-run entrypoint.
 *
 * Launches a single Vitest demo file using this repository's ALREADY-installed
 * dependency; does not import provider SDKs, read credentials, open a port,
 * write an output file, send network traffic, or modify DOT application routes.
 *
 * Usage: node scripts/dot-gemini-offline-demo.mjs
 */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { existsSync } from "node:fs";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const vitest = resolve(repoRoot, "node_modules", "vitest", "vitest.mjs");
const testPath = resolve(repoRoot, "tests", "e4b3cLDeveloperDryRun.test.ts");

if (process.argv.length !== 2) {
  process.stderr.write(
    "Usage: node scripts/dot-gemini-offline-demo.mjs (no arguments allowed)\n",
  );
  process.exitCode = 2;
} else if (!existsSync(vitest) || !existsSync(testPath)) {
  process.stderr.write(
    "Install existing dependencies with npm ci before running this local dry-run.\n",
  );
  process.exitCode = 2;
} else {
  process.stdout.write(
    "\nDOT AI — LOCAL SYNTHETIC DRY-RUN ONLY\n" +
    "No real Gemini calls, no account access, no API key, no charges.\n\n",
  );
  const result = spawnSync(
    process.execPath,
    [vitest, "run", testPath, "--reporter=verbose"],
    { cwd: repoRoot, stdio: "inherit", shell: false },
  );

  if (result.error) {
    process.stderr.write("Local demo test runner could not start.\n");
    process.exitCode = 1;
  } else {
    process.exitCode = result.status === 0 ? 0 : 1;
  }
}
