import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  xProjectReviewStatus, xProjectReviewGuide,
} from "../lib/exploreGeminiXProjectReview.mjs";

const cli = resolve(process.cwd(), "scripts/dot-gemini-x-project-review.mjs");
const helper = resolve(process.cwd(), "lib/exploreGeminiXProjectReview.mjs");

function run(...args) {
  return spawnSync(process.execPath, [cli, ...args], {
    encoding: "utf8", shell: false, timeout: 5000,
  });
}
function report(mode) {
  const result = run(mode);
  expect(result.status).toBe(0);
  expect(result.stderr).toBe("");
  expect(result.stdout.trim()).toMatch(/^DOT_X_PROJECT_REVIEW /);
  return JSON.parse(result.stdout.trim().slice("DOT_X_PROJECT_REVIEW ".length));
}

describe("E4-B3C-X user-led Gemini account review only", () => {
  it("reports that personal project verification has not happened", () => {
    const o = xProjectReviewStatus();
    expect(o.stage).toBe("E4-B3C-X");
    expect(o.status).toBe("account-review-not-performed");
    expect(o.reason).toBe("X_USER_PROJECT_EVIDENCE_NOT_PROVIDED");
  });
  it("keeps all live authorization and access gates false", () => {
    for (const o of [xProjectReviewStatus(), xProjectReviewGuide()]) {
      for (const key of [
        "googleAccountAccessed", "projectVerified", "keyTypeVerified",
        "modelEligibleForProjectVerified", "rateLimitsVerified",
        "billingVerified", "spendControlsVerified", "credentialRead",
        "ledgerInitializedByX", "operatorAuthenticated",
        "consentForBillableSend", "dispatchAllowed",
      ]) expect(o[key]).toBe(false);
      expect(o.providerRequests).toBe(0);
    }
  });
  it("offers five concrete independent operator review categories", () => {
    const g = xProjectReviewGuide();
    expect(g.steps.map(s => s.id))
      .toEqual(["project", "key-type", "model", "rate-limits", "billing"]);
  });
  it("does not store actual project or user account identifiers", () => {
    const g = xProjectReviewGuide();
    for (const key of ["email", "projectId", "projectNumber",
      "apiKey", "billingAccountId", "serviceAccountEmail", "keyValue"]) {
      expect(g).not.toHaveProperty(key);
      expect(g.steps.every(s => !Object.hasOwn(s, key))).toBe(true);
    }
  });
  it("leaves billing setup optional without triggering it", () => {
    const g = xProjectReviewGuide();
    expect(g.userMayDeferBilling).toBe(true);
    expect(g.noSettingsChangesRequested).toBe(true);
    expect(g.accountSpecificFactsRemainUnknown).toBe(true);
  });
  it("does not equate published candidate model to project entitlement", () => {
    const g = xProjectReviewGuide();
    expect(g.candidateModelFromPublicDocs).toBe("gemini-3.5-flash-lite");
    expect(g.modelEligibleForProjectVerified).toBe(false);
    expect(g.steps.find(s => s.id === "model").instruction)
      .toContain("specific project");
  });
  it("uses actual AI Studio pages rather than guessed accounts", () => {
    const g = xProjectReviewGuide();
    expect(g.startUrl).toBe("https://aistudio.google.com/");
    expect(g.steps[0].section).toContain("Projects");
    expect(g.steps[1].section).toContain("API Keys");
    expect(g.steps[3].section).toContain("Rate limits");
    expect(g.steps[4].section).toContain("Billing");
  });
  it("links only to canonical public primary documentation", () => {
    const g = xProjectReviewGuide();
    for (const s of g.steps) {
      expect(s.documentation.startsWith("https://ai.google.dev/gemini-api/docs/"))
        .toBe(true);
    }
  });
  it("warns against copying account secrets and payment identifiers", () => {
    const g = xProjectReviewGuide();
    const warnings = g.doNotShare.join(" ").toLowerCase();
    expect(warnings).toContain("api key");
    expect(warnings).toContain("billing");
    expect(warnings).toContain("account");
  });
  it("provides complete review instructions without interactive network calls", () => {
    for (const step of xProjectReviewGuide().steps) {
      expect(step.instruction.length).toBeGreaterThan(50);
      expect(step.share.length).toBeGreaterThan(30);
      expect(step.section.length).toBeGreaterThan(4);
    }
  });
  it("offers a redacted CLI status response", () => {
    const o = report("--status");
    expect(o.status).toBe("account-review-not-performed");
    expect(o.credentialRead).toBe(false);
    expect(o.providerRequests).toBe(0);
  });
  it("offers a redacted CLI human-review guide without updating anything", () => {
    const o = report("--guide");
    expect(o.status).toBe("manual-review-guide-only");
    expect(o.steps).toHaveLength(5);
    expect(o.dispatchAllowed).toBe(false);
    expect(o.noSettingsChangesRequested).toBe(true);
  });
  it("refuses unsupported CLI modes and user-supplied identifiers", () => {
    for (const args of [
      [], ["--live"], ["--send"], ["--login"], ["--update"],
      ["--guide", "--project=123"],
      ["--status", "--key=never"],
      ["--guide", "user@example.com"],
    ]) {
      const o = run(...args);
      expect(o.status).toBe(2);
      expect(o.stdout).toBe("");
    }
  });
  it("has no account, filesystem, credential or transport implementation", () => {
    for (const f of [helper, cli]) {
      const source = readFileSync(f, "utf8");
      for (const api of [
        "process.env", "readFileSync(", "writeFileSync(",
        "fetch(", "https.request(", "http.request(",
        "spawnSync(", "execSync(", "CredentialManager",
        "CredRead(", "CredWrite(", "GEMINI_API_KEY",
        "GOOGLE_API_KEY", "generativelanguage.googleapis.com",
        "reserveGeminiLocalAttemptOffline(",
      ]) expect(source).not.toContain(api);
    }
  });
  it("is not wired into accepted request routes or Gemini adapters", () => {
    for (const path of [
      "app/api/ai/explore/route.ts",
      "app/api/ai/infographic/route.ts",
      "app/api/ai/plan/route.ts",
      "lib/exploreGeminiWOfflinePreflight.mjs",
      "scripts/dot-gemini-w-offline-preflight.mjs",
    ]) {
      const source = readFileSync(resolve(process.cwd(), path), "utf8");
      expect(source).not.toContain("exploreGeminiXProjectReview");
      expect(source).not.toContain("dot-gemini-x-project-review");
    }
  });
  it("keeps immutable reports and public guide steps", () => {
    const o = xProjectReviewGuide();
    expect(Object.isFrozen(o)).toBe(true);
    expect(Object.isFrozen(o.steps)).toBe(true);
    expect(o.steps.every(Object.isFrozen)).toBe(true);
    expect(Object.isFrozen(o.doNotShare)).toBe(true);
  });
});
