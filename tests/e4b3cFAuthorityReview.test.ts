import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { GeminiNativeTrialWireReviewV1 } from "@/lib/exploreGeminiNativeTrialWire";
import {
  reviewGeminiTrialAuthorityOffline,
  type GeminiTrialAuthorityAttestationV1,
  type GeminiTrialAuthorityReviewV1,
} from "@/lib/exploreGeminiTrialAuthority";

const MODEL = "gemini-3.8-flash"; // Test fixture, not entitlement.
const DIGEST_RE = /^[a-f0-9]{64}$/;
const digest = (value: string) => createHash("sha256").update(value, "utf8").digest("hex");
const BODY = JSON.stringify({
  model: MODEL,
  system_instruction: "DOT private synthetic system",
  input: "Explain the switch in this circuit.",
  response_format: [{
    type: "text", mime_type: "application/json",
    schema: {
      type: "object", properties: { summary: { type: "string" } },
      required: ["summary"], additionalProperties: false,
    },
  }],
  generation_config: { max_output_tokens: 256 },
  tools: [], store: false, stream: false, background: false,
});
const REQUEST_DIGEST = digest(BODY);
const PROJECT_DIGEST = digest("synthetic provider project opaque identity");
const SESSION_DIGEST = digest("synthetic reviewer session");

function wire(change: Record<string, unknown> = {}): GeminiNativeTrialWireReviewV1 {
  return {
    status: "native-wire-reviewed-offline", reason: null,
    bodyJson: BODY, requestDigest: REQUEST_DIGEST,
    projectAlias: "private-dot-trial-demo",
    dispatchAllowed: false, liveTransportEnabled: false,
    ...change,
  } as GeminiNativeTrialWireReviewV1;
}
function attestation(
  change: Partial<GeminiTrialAuthorityAttestationV1> = {},
): GeminiTrialAuthorityAttestationV1 {
  return {
    reviewerSessionDigest: SESSION_DIGEST,
    providerProjectBindingDigest: PROJECT_DIGEST,
    reviewedRequestDigest: REQUEST_DIGEST,
    model: MODEL,
    adultPrivateDeveloperAttested: true,
    authenticatedSessionAttested: true,
    providerProjectManuallyReviewed: true,
    actualModelAccessManuallyReviewed: true,
    quotaManuallyReviewed: true,
    termsForRegionReviewed: true,
    billingAndSpendRiskReviewed: true,
    nativeUsageAccountingReviewed: true,
    nowEpochMs: 102_000, issuedAtEpochMs: 100_000,
    expiresAtEpochMs: 130_000,
    ...change,
  };
}
function mustReview(
  result: GeminiTrialAuthorityReviewV1,
): asserts result is Extract<GeminiTrialAuthorityReviewV1, { status: "authority-reviewed-offline" }> {
  expect(result.status).toBe("authority-reviewed-offline");
  if (result.status !== "authority-reviewed-offline") {
    throw Error("Deliberate F-stage behavior RED until separately approved offline GREEN");
  }
}

describe("E4-B3C-F RED — synthetic developer identity, model/project and consent-bound authority", () => {
  it("makes only an OFFLINE authority review from a matching native packet and synthetic attestation", () => {
    const r = reviewGeminiTrialAuthorityOffline(wire(), attestation());
    mustReview(r);
    expect(r.dispatchAllowed).toBe(false);
    expect(r.realIdentityVerified).toBe(false);
  });
  it("binds approved request SHA-256, project identity digest and synthetic reviewer session", () => {
    const r = reviewGeminiTrialAuthorityOffline(wire(), attestation());
    mustReview(r);
    expect(r.requestDigest).toBe(REQUEST_DIGEST);
    expect(r.providerProjectBindingDigest).toBe(PROJECT_DIGEST);
    expect(r.reviewerSessionDigest).toBe(SESSION_DIGEST);
  });
  it("never mistakes manual account checks or synthetic identity for Google verification", () => {
    const r = reviewGeminiTrialAuthorityOffline(wire(), attestation());
    mustReview(r);
    expect(r.realIdentityVerified).toBe(false);
    for (const word of ["apiKey", "billingAccountId", "googleProjectId", "accessToken"]) {
      expect(JSON.stringify(r)).not.toContain(word);
    }
  });
  it("rejects a blocked or forged live-transport packet", () => {
    for (const c of [
      { status: "blocked", bodyJson: null, requestDigest: null, projectAlias: null },
      { dispatchAllowed: true }, { liveTransportEnabled: true },
      { reason: "not reviewed" },
    ]) expect(reviewGeminiTrialAuthorityOffline(wire(c), attestation()).status).toBe("blocked");
  });
  it("rejects changed request fingerprint or mutated request JSON", () => {
    for (const c of [
      { requestDigest: "f".repeat(64) },
      { bodyJson: JSON.stringify({ ...JSON.parse(BODY), generation_config: { max_output_tokens: 4096 } }) },
      { bodyJson: '{"not":"a trusted request"}' },
    ]) expect(reviewGeminiTrialAuthorityOffline(wire(c), attestation()).status).toBe("blocked");
  });
  it("rejects unbound project, model or reviewer session digests", () => {
    for (const c of [
      { reviewedRequestDigest: "f".repeat(64) },
      { reviewedRequestDigest: "not-digest" },
      { providerProjectBindingDigest: "bad" },
      { reviewerSessionDigest: "bad" },
      { model: "other-model" },
    ]) expect(reviewGeminiTrialAuthorityOffline(wire(), attestation(c)).status).toBe("blocked");
  });
  it("requires private adult developer and simulated authenticated session", () => {
    for (const c of [
      { adultPrivateDeveloperAttested: false },
      { authenticatedSessionAttested: false },
    ]) expect(reviewGeminiTrialAuthorityOffline(wire(), attestation(c)).status).toBe("blocked");
  });
  it("requires every manually reviewed project, model, quota, terms, billing and usage safeguard", () => {
    const keys: Array<keyof GeminiTrialAuthorityAttestationV1> = [
      "providerProjectManuallyReviewed", "actualModelAccessManuallyReviewed",
      "quotaManuallyReviewed", "termsForRegionReviewed",
      "billingAndSpendRiskReviewed", "nativeUsageAccountingReviewed",
    ];
    for (const key of keys) {
      const change = { [key]: false } as Partial<GeminiTrialAuthorityAttestationV1>;
      expect(reviewGeminiTrialAuthorityOffline(wire(), attestation(change)).status).toBe("blocked");
    }
  });
  it("rejects expired, reversed, very long and malformed synthetic approval timestamps", () => {
    for (const c of [
      { nowEpochMs: 130_000 }, { nowEpochMs: 130_001 },
      { nowEpochMs: 99_000 }, { issuedAtEpochMs: 131_000 },
      { expiresAtEpochMs: 100_000 + 11 * 60_000 },
      { nowEpochMs: NaN }, { issuedAtEpochMs: -1 },
      { expiresAtEpochMs: Infinity }, { nowEpochMs: 102_000.5 },
    ]) expect(reviewGeminiTrialAuthorityOffline(wire(), attestation(c)).status).toBe("blocked");
  });
  it("rejects unexpected attestation fields, prototype tricks and extra packet fields", () => {
    expect(reviewGeminiTrialAuthorityOffline(
      wire({ secret: "private" }), attestation(),
    ).status).toBe("blocked");
    expect(reviewGeminiTrialAuthorityOffline(
      wire(), { ...attestation(), apiKey: "do-not-leak" } as GeminiTrialAuthorityAttestationV1,
    ).status).toBe("blocked");
    const hostile = Object.assign(Object.create({ sneaky: true }), attestation());
    expect(reviewGeminiTrialAuthorityOffline(wire(), hostile).status).toBe("blocked");
  });
  it("rejects missing wire, null attestation or simulated credential metadata", () => {
    for (const [w, a] of [
      [null, attestation()],
      [wire(), null],
      [wire({ bodyJson: null }), attestation()],
    ] as const) {
      expect(reviewGeminiTrialAuthorityOffline(
        w as GeminiNativeTrialWireReviewV1,
        a as GeminiTrialAuthorityAttestationV1,
      ).status).toBe("blocked");
    }
  });
  it("never connects to network, account settings, existing provider adapter or student UI", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      reviewGeminiTrialAuthorityOffline(wire(), attestation());
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
    const s = readFileSync(resolve(process.cwd(), "lib/exploreGeminiTrialAuthority.ts"), "utf8");
    for (const forbidden of [
      "process.env", "GEMINI_API_KEY", "globalThis.fetch", "fetch(",
      "createExploreGeminiTransport(", "localStorage", "https://",
    ]) expect(s).not.toContain(forbidden);
    expect(REQUEST_DIGEST).toMatch(DIGEST_RE);
  });
});
