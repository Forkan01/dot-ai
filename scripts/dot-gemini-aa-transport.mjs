#!/usr/bin/env node
/**
 * E4-B3C-AA — keyless Gemini 3.5 Flash-Lite transport rehearsal.
 * Allowed commands: --status, --preview, --simulate. They never execute the
 * native Windows host, inspect credentials, use env, contact Google, or
 * create attempt/billing ledger records. There is NO --send mode.
 */
import {
  aaTransportStatus, aaTransportPreview, aaBuiltInSyntheticReceipt,
  aaReviewSyntheticProviderReceipt,
} from "../lib/exploreGeminiAATransportPlan.mjs";

function main() {
  const mode = process.argv[2];
  if (process.argv.length !== 3 ||
      !["--status", "--preview", "--simulate"].includes(mode)) {
    process.stderr.write(
      "Usage: node scripts/dot-gemini-aa-transport.mjs --status|--preview|--simulate\n",
    );
    process.exitCode = 2;
    return;
  }
  const result = mode === "--status" ? aaTransportStatus() :
    mode === "--preview" ? aaTransportPreview() :
      aaReviewSyntheticProviderReceipt(aaBuiltInSyntheticReceipt());
  process.stdout.write("DOT_AA_GEMINI_TRANSPORT " + JSON.stringify(result) + "\n");
}
main();
