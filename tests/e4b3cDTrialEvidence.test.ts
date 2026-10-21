import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { buildExploreAiMockPayload } from "@/lib/exploreAiProviderGateway";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";
import { prepareGeminiLiveTrialReview } from "@/lib/exploreGeminiLiveReadiness";
import {
  reviewGeminiTrialPreflight,
  type GeminiManualTrialEvidenceV1,
  type GeminiTrialPreflightOptionsV1,
  type GeminiTrialPreflightResultV1,
} from "@/lib/exploreGeminiTrialPreflight";

const MODEL = "gemini-3.8-flash"; // Offline fixture, not account proof.
function acceptedPreview() {
  const payload = buildExploreAiMockPayload({
    mode: "explain-object", lessonId: "circuit-components",
    objectId: "switch", prompt: "Explain the switch in this circuit.",
  }, getExploreLessonFixture);
  return prepareGeminiLiveTrialReview(payload, {
    enabled: true, isDevelopment: true, model: MODEL,
    account: {
      manuallyReviewedAiStudio: true,
      model: MODEL, tier: "free",
      remainingRequestsPerMinute: 1, remainingRequestsPerDay: 1,
      remainingInputTokensPerMinute: 700,
      billingReviewed: true, termsReviewed: true, dataUseReviewed: true,
      adultDeveloperOnly: true, publicEeaClient: false, mayReachUnder18: false,
    },
    countedInputTokens: 100, maxInputTokens: 2048, maxNativeOutputTokens: 256,
  });
}
function evidence(change: Partial<GeminiManualTrialEvidenceV1> = {}): GeminiManualTrialEvidenceV1 {
  return {
    projectAlias: "private-dot-trial-demo", model: MODEL, tier: "free",
    aiStudioReviewed: true, modelAccessReviewed: true, quotaReviewed: true,
    rpmRemaining: 1, rpdRemaining: 1, tpmRemaining: 700,
    currentPricingReviewed: true, billingReviewed: true,
    projectSpendControlsReviewed: true, dataUseReviewed: true, termsReviewed: true,
    nativeSchemaReviewed: true, nativeTokenCapReviewed: true,
    adultDeveloperOnly: true, publicClient: false, mayReachMinors: false,
    observedAtEpochMs: 100_000,
    ...change,
  };
}
function opts(change: Partial<GeminiTrialPreflightOptionsV1> = {}): GeminiTrialPreflightOptionsV1 {
  return {
    preview: acceptedPreview(), evidence: evidence(), nowEpochMs: 101_000,
    trustedInputTokens: 100, estimatedMaximumChargeMicros: 1_000,
    explicitlyAcceptedChargeCeilingMicros: 2_000,
    ...change,
  };
}
function requireChecklist(r: GeminiTrialPreflightResultV1): asserts r is Extract<GeminiTrialPreflightResultV1, {status: "checklist-ready-offline"}> {
  expect(r.status).toBe("checklist-ready-offline");
  if (r.status !== "checklist-ready-offline") throw new Error("Expected behavior-driven RED until offline GREEN");
}
const source = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

describe("E4-B3C-D RED — project, model, quota and cost evidence preflight", () => {
  it("returns only an OFFLINE checklist for manually reviewed synthetic adult-private evidence", () => {
    const result = reviewGeminiTrialPreflight(opts());
    requireChecklist(result);
    expect(result.dispatchAllowed).toBe(false);
    expect(result.providerVerified).toBe(false);
    expect(result.projectAlias).toBe("private-dot-trial-demo");
  });
  it("binds checklist to the approved E4-B3C-C reviewed provider-body digest", () => {
    const p = acceptedPreview();
    expect(p.status).toBe("reviewable");
    const result = reviewGeminiTrialPreflight(opts({ preview: p }));
    requireChecklist(result);
    expect(result.requestDigest).toBe(p.requestDigest);
    if (p.status === "reviewable") {
      const recomputed = createHash("sha256")
        .update(JSON.stringify(p.requestBody), "utf8").digest("hex");
      expect(result.requestDigest).toBe(recomputed);
    }
  });
  it("never labels manually supplied quota or account claims as verified Google facts", () => {
    const result = reviewGeminiTrialPreflight(opts());
    requireChecklist(result);
    expect(result.providerVerified).toBe(false);
    expect(JSON.stringify(result)).not.toContain("apiKey");
    expect(JSON.stringify(result)).not.toContain("billingAccountId");
  });
  it("fails closed if a preview was blocked or the request body was tampered with", () => {
    const blocked = {
      status: "blocked" as const, blockers: ["not reviewed"],
      requestBody: null, requestDigest: null, dispatchAllowed: false as const,
    };
    const tampered = acceptedPreview();
    if (tampered.status !== "reviewable") throw new Error("Invalid fixture");
    const forged = {
      ...tampered,
      requestBody: { ...tampered.requestBody,
        generation_config: { max_output_tokens: 4096 } },
    };
    expect(reviewGeminiTrialPreflight(opts({ preview: blocked })).status).toBe("blocked");
    expect(reviewGeminiTrialPreflight(opts({ preview: forged })).status).toBe("blocked");
  });
  it("rejects missing or unreviewed AI Studio project evidence", () => {
    for (const value of [null, evidence({ aiStudioReviewed: false }), evidence({ modelAccessReviewed: false })]) {
      expect(reviewGeminiTrialPreflight(opts({ evidence: value })).status).toBe("blocked");
    }
  });
  it("rejects model mismatches and unsafe synthetic project aliases", () => {
    for (const value of [
      evidence({ model: "different-model" }),
      evidence({ projectAlias: "" }),
      evidence({ projectAlias: "../other-project" }),
      evidence({ projectAlias: "a".repeat(200) }),
    ]) expect(reviewGeminiTrialPreflight(opts({ evidence: value })).status).toBe("blocked");
  });
  it("requires current review of rate limits and nonzero RPM/RPD/input TPM headroom", () => {
    for (const value of [
      evidence({ quotaReviewed: false }), evidence({ rpmRemaining: 0 }),
      evidence({ rpdRemaining: 0 }), evidence({ tpmRemaining: 99 }),
      evidence({ tpmRemaining: Number.NaN }),
      evidence({ rpmRemaining: 1.3 }), evidence({ rpdRemaining: -2 }),
    ]) expect(reviewGeminiTrialPreflight(opts({ evidence: value })).status).toBe("blocked");
  });
  it("requires current pricing, billing, spend-control and data-use acknowledgments", () => {
    for (const value of [
      evidence({ currentPricingReviewed: false }),
      evidence({ billingReviewed: false }),
      evidence({ projectSpendControlsReviewed: false }),
      evidence({ dataUseReviewed: false }),
      evidence({ termsReviewed: false }),
    ]) expect(reviewGeminiTrialPreflight(opts({ evidence: value })).status).toBe("blocked");
  });
  it("refuses unknown tier without presuming the model is available for free", () => {
    expect(reviewGeminiTrialPreflight(opts({ evidence: evidence({ tier: "unknown" }) })).status).toBe("blocked");
  });
  it("rejects public EEA clients and clients that may reach minors at every tier", () => {
    for (const value of [
      evidence({ publicClient: true }), evidence({ mayReachMinors: true }),
      evidence({ adultDeveloperOnly: false }),
      evidence({ tier: "paid", mayReachMinors: true }),
    ]) expect(reviewGeminiTrialPreflight(opts({ evidence: value })).status).toBe("blocked");
  });
  it("fails closed when strict native schema and output-cap compatibility are not manually reviewed", () => {
    for (const value of [
      evidence({ nativeSchemaReviewed: false }),
      evidence({ nativeTokenCapReviewed: false }),
    ]) expect(reviewGeminiTrialPreflight(opts({ evidence: value })).status).toBe("blocked");
  });
  it("requires finite, integer and bounded estimated charge below expressly approved ceiling", () => {
    for (const change of [
      { estimatedMaximumChargeMicros: -1 },
      { estimatedMaximumChargeMicros: NaN },
      { estimatedMaximumChargeMicros: Infinity },
      { estimatedMaximumChargeMicros: 2_001 },
      { estimatedMaximumChargeMicros: 1.5 },
      { explicitlyAcceptedChargeCeilingMicros: 0 },
      { explicitlyAcceptedChargeCeilingMicros: 1.5 },
    ]) expect(reviewGeminiTrialPreflight(opts(change)).status).toBe("blocked");
  });
  it("rejects stale, future-dated, malformed or untrusted review timestamps", () => {
    for (const change of [
      { nowEpochMs: NaN }, { nowEpochMs: -1 }, { nowEpochMs: 101_000.5 },
      { nowEpochMs: 100_000 + 60 * 60 * 1000 },
      { evidence: evidence({ observedAtEpochMs: 101_001 }) },
      { evidence: evidence({ observedAtEpochMs: Infinity }) },
    ]) expect(reviewGeminiTrialPreflight(opts(change)).status).toBe("blocked");
  });
  it("rejects missing or excessive trusted preflight token counts", () => {
    for (const count of [0, -1, 2.5, 2049, NaN]) {
      expect(reviewGeminiTrialPreflight(opts({ trustedInputTokens: count })).status).toBe("blocked");
    }
  });
  it("never performs network operations or imports a provider client", () => {
    const networkSpy = vi.spyOn(globalThis, "fetch");
    try {
      reviewGeminiTrialPreflight(opts());
      expect(networkSpy).not.toHaveBeenCalled();
    } finally {
      networkSpy.mockRestore();
    }
    const s = source("lib/exploreGeminiTrialPreflight.ts");
    for (const forbidden of [
      "process.env", "GEMINI_API_KEY", "globalThis.fetch", "fetch(",
      "createExploreGeminiTransport(", "localStorage",
    ]) expect(s).not.toContain(forbidden);
    for (const path of [
      "lib/exploreGeminiTransport.ts", "lib/exploreGeminiLiveReadiness.ts",
      "lib/exploreGeminiLocalAdmission.ts", "app/api/ai/explore/route.ts",
      "app/infographic/page.tsx", "app/studio/page.tsx",
    ]) expect(source(path)).not.toContain("exploreGeminiTrialPreflight");
  });
});
