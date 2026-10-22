#!/usr/bin/env node
/**
 * E4-B3C-Q Track A local REHEARSAL only.
 * This executes an allowlisted offline test scenario via the already
 * installed Vitest dependency. Not a Gemini client. No key, HTTP request,
 * real project claim or permanent reservation is opened.
 *
 * Usage: node scripts/dot-gemini-track-a-rehearsal.mjs
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const vitest = resolve(root, "node_modules", "vitest", "vitest.mjs");
const suite = resolve(root, "tests", "e4b3cQTrackARehearsal.test.ts");

if (process.argv.length !== 2) {
  process.stderr.write("Usage: node scripts/dot-gemini-track-a-rehearsal.mjs (no arguments)\n");
  process.exitCode = 2;
} else if (!existsSync(vitest) || !existsSync(suite)) {
  process.stderr.write("Existing local Vitest dependency not found; run npm ci.\n");
  process.exitCode = 2;
} else {
  process.stdout.write(
    "\nDOT AI — TRACK A PRIVATE REHEARSAL (SYNTHETIC ONLY)\n" +
    "No API-key read, no Gemini HTTP request, no persistent project ledger, no charge.\n" +
    "A disposable scratch directory is used solely for local replay testing.\n\n",
  );
  const result = spawnSync(
    process.execPath,
    [vitest, "run", suite, "--reporter=verbose"],
    { cwd: root, stdio: "inherit", shell: false },
  );
  if (result.error) {
    process.stderr.write("The offline rehearsal test runner could not start.\n");
    process.exitCode = 1;
  } else {
    process.exitCode = result.status === 0 ? 0 : 1;
  }
}
