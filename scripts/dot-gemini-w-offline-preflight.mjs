#!/usr/bin/env node
/**
 * E4-B3C-W — completely OFFLINE and keyless Gemini trial preflight.
 * Commands: --status, --preview. No model/key/project/endpoint arguments.
 * Neither command reads environment, files, credentials or Windows ledger,
 * nor makes a network call, reserves an attempt or grants live authorization.
 */
import {
  inspectWOfflineStatus, reviewWOfflineFixture, wBuiltInFixture,
} from "../lib/exploreGeminiWOfflinePreflight.mjs";

function run() {
  const command = process.argv[2];
  if (process.argv.length !== 3 ||
      (command !== "--status" && command !== "--preview")) {
    process.stderr.write(
      "Usage: node scripts/dot-gemini-w-offline-preflight.mjs --status|--preview\n",
    );
    process.exitCode = 2;
    return;
  }
  const report = command === "--status" ?
    inspectWOfflineStatus() : reviewWOfflineFixture(wBuiltInFixture());
  // All output is generated from a constant non-secret fixture.
  process.stdout.write("DOT_W_GEMINI_PREFLIGHT " + JSON.stringify(report) + "\n");
}
run();
