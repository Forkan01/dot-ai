#!/usr/bin/env node
/**
 * E4-B3C-V: Windows read-only on-disk ledger policy observation.
 * No state changes, no keys or secrets, no network, no provider calls.
 * A matching ACL SNAPSHOT is not global authority or Windows authentication.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { assessNativeLedgerEvidence, blockedVLedgerAudit } from "../lib/exploreGeminiVLedgerAssessment.mjs";

const script = resolve(dirname(fileURLToPath(import.meta.url)),
  "dot-gemini-v-ledger-audit.ps1");

function main() {
  if (process.argv.length !== 3 || process.argv[2] !== "--status") {
    process.stderr.write(
      "Usage: node scripts/dot-gemini-v-ledger-audit.mjs --status\n",
    );
    process.exitCode = 2;
    return;
  }
  let report = blockedVLedgerAudit("V_WINDOWS_ONLY");
  if (process.platform === "win32") {
    try {
      // Code is fixed by the checkout, not interpolated with user input.
      const ps = readFileSync(script, "utf8");
      const run = spawnSync("powershell.exe",
        ["-NoProfile", "-NonInteractive", "-EncodedCommand",
          Buffer.from(ps, "utf16le").toString("base64")],
        {
          encoding: "utf8", timeout: 15_000, maxBuffer: 8192,
          shell: false, windowsHide: true,
        });
      if (run.error) {
        report = blockedVLedgerAudit("V_PROBE_LAUNCH_OR_TIMEOUT");
      } else if (run.status !== 0) {
        report = blockedVLedgerAudit("V_PROBE_NONZERO");
      } else if (!run.stdout || run.stdout.length > 4096) {
        report = blockedVLedgerAudit("V_PROBE_OUTPUT_UNAVAILABLE");
      } else {
        try {
          report = assessNativeLedgerEvidence(
            JSON.parse(run.stdout.trim()),
          );
        } catch {
          report = blockedVLedgerAudit("V_PROBE_OUTPUT_INVALID");
        }
      }
    } catch {
      report = blockedVLedgerAudit("V_PROBE_SOURCE_UNAVAILABLE");
    }
  }
  // Only the strict, redacted report is printed; raw PowerShell errors,
  // NTFS SDDL, SIDs, paths and any environment/credential data are omitted.
  process.stdout.write("DOT_V_LEDGER_AUDIT " + JSON.stringify(report) + "\n");
  process.exitCode = 0;
}
main();
