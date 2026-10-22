#!/usr/bin/env node
/**
 * E4-B3C-S — private offline host entrypoint, NO live mode.
 *
 * --status    : read-only inspection of the fixed R home ledger directory.
 * --rehearsal : launch a fixed synthetic Vitest suite (no real account/key).
 *
 * No project/credential arguments, no listener/port, no attempt reservation,
 * no environment secrets, no provider transport, and no live dispatch option.
 */
import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ledgerRoot = resolve(homedir(), ".dot-ai-gemini-trial-ledger");
const mode = process.argv[2];

function directoryState() {
  try {
    const stat = lstatSync(ledgerRoot);
    if (!stat.isDirectory() || stat.isSymbolicLink() ||
      realpathSync.native(ledgerRoot) !== ledgerRoot ||
      (process.platform !== "win32" && (stat.mode & 0o077) !== 0) ||
      (process.platform !== "win32" &&
        typeof process.getuid === "function" &&
        stat.uid !== process.getuid())) return "unsafe-blocked";
    return "present-unverified";
  } catch (error) {
    if (error && typeof error === "object" && "code" in error &&
      error.code === "ENOENT") return "not-initialized";
    return "unavailable-blocked";
  }
}
function printStatus() {
  const state = directoryState();
  process.stdout.write(`DOT_PRIVATE_HOST_OFFLINE ${JSON.stringify({
    stage: "E4-B3C-S",
    status: "live-blocked",
    ledgerDirectoryState: state,
    requestReviewCapability: "offline-only",
    osAccountAuthenticated: false,
    windowsAclVerified: false,
    actualProjectVerified: false,
    actualBillingVerified: false,
    consentForOneRequestVerified: false,
    credentialLoaded: false,
    keyReadAllowed: false,
    globalOneUseVerified: false,
    networkRequests: 0,
    dispatchAllowed: false,
  })}\n`);
}

if (process.argv.length !== 3 ||
  (mode !== "--status" && mode !== "--rehearsal")) {
  process.stderr.write(
    "Usage: node scripts/dot-gemini-private-host.mjs --status|--rehearsal\n",
  );
  process.exitCode = 2;
} else if (mode === "--status") {
  printStatus();
  process.exitCode = 0;
} else {
  const runner = resolve(root, "node_modules", "vitest", "vitest.mjs");
  const suite = resolve(root, "tests", "e4b3cSPrivateHost.test.ts");
  if (!existsSync(runner) || !existsSync(suite)) {
    process.stderr.write("Offline test dependency not found; install existing dependencies.\n");
    process.exitCode = 2;
  } else {
    process.stdout.write(
      "DOT AI — PRIVATE HOST OFFLINE REHEARSAL\n" +
      "Synthetic fixed tests; no Gemini key, no live request, no billing.\n",
    );
    const run = spawnSync(
      process.execPath,
      [runner, "run", suite, "--reporter=verbose"],
      { cwd: root, stdio: "inherit", shell: false },
    );
    if (run.error) {
      process.stderr.write("Offline host rehearsal could not start.\n");
      process.exitCode = 1;
    } else {
      process.exitCode = run.status === 0 ? 0 : 1;
    }
  }
}
