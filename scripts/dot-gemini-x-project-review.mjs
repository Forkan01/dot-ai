#!/usr/bin/env node
/**
 * E4-B3C-X: --status and --guide ONLY.
 * No credentials, account login, environment access, filesystem access,
 * prompts, external requests or provider dispatch.
 */
import {
  xProjectReviewGuide, xProjectReviewStatus,
} from "../lib/exploreGeminiXProjectReview.mjs";

const cmd = process.argv[2];
if (process.argv.length !== 3 || !["--status", "--guide"].includes(cmd)) {
  process.stderr.write(
    "Usage: node scripts/dot-gemini-x-project-review.mjs --status|--guide\n",
  );
  process.exitCode = 2;
} else {
  const report = cmd === "--status" ?
    xProjectReviewStatus() : xProjectReviewGuide();
  process.stdout.write("DOT_X_PROJECT_REVIEW " + JSON.stringify(report) + "\n");
}
