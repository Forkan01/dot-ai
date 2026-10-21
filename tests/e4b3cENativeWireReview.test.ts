import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { buildExploreAiMockPayload } from "@/lib/exploreAiProviderGateway";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";
import {
  prepareGeminiLiveTrialReview,
  type GeminiLiveReviewResultV1,
} from "@/lib/exploreGeminiLiveReadiness";
import {
  reviewGeminiTrialPreflight,
  claimGeminiTrialProjectOffline,
  type GeminiTrialPreflightResultV1,
  type GeminiProjectTrialReservationV1,
} from "@/lib/exploreGeminiTrialPreflight";
import {
  prepareGeminiNativeTrialWireReview,
  type GeminiNativeTrialWireReviewV1,
} from "@/lib/exploreGeminiNativeTrialWire";

const MODEL = "gemini-3.8-flash"; // Public model label, NOT entitlement.
const PROJECT = "private-dot-trial-demo"; // Synthetic alias, not real project ID.
const source = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

function createPreview() {
  const payload = buildExploreAiMockPayload({
    mode: "explain-object", prompt: "Explain the switch in this circuit.",
    lessonId: "circuit-components", objectId: "switch",
  }, getExploreLessonFixture);
  return prepareGeminiLiveTrialReview(payload, {
    enabled: true, isDevelopment: true, model: MODEL,
    account: {
      manuallyReviewedAiStudio: true, model: MODEL, tier: "free",
      remainingRequestsPerMinute: 1, remainingRequestsPerDay: 1,
      remainingInputTokensPerMinute: 700,
      billingReviewed: true, termsReviewed: true, dataUseReviewed: true,
      adultDeveloperOnly: true, publicEeaClient: false, mayReachUnder18: false,
    },
    countedInputTokens: 100, maxInputTokens: 2048, maxNativeOutputTokens: 256,
  });
}
function createPreflight(preview: GeminiLiveReviewResultV1) {
  return reviewGeminiTrialPreflight({
    preview, nowEpochMs: 101_000, trustedInputTokens: 100,
    estimatedMaximumChargeMicros: 1_000, explicitlyAcceptedChargeCeilingMicros: 2_000,
    evidence: {
      projectAlias: PROJECT, model: MODEL, tier: "free",
      aiStudioReviewed: true, modelAccessReviewed: true, quotaReviewed: true,
      rpmRemaining: 1, rpdRemaining: 1, tpmRemaining: 700,
      currentPricingReviewed: true, billingReviewed: true,
      projectSpendControlsReviewed: true, dataUseReviewed: true, termsReviewed: true,
      nativeSchemaReviewed: true, nativeTokenCapReviewed: true,
      adultDeveloperOnly: true, publicClient: false, mayReachMinors: false,
      observedAtEpochMs: 100_000,
    },
  });
}
async function acceptedOfflineChain() {
  const preview = createPreview();
  const preflight = createPreflight(preview);
  if (preflight.status !== "checklist-ready-offline") {
    throw new Error("Accepted D-stage fixture unexpectedly blocked");
  }
  const claim = await claimGeminiTrialProjectOffline(preflight, {
    reviewedRequestDigest: preflight.requestDigest,
    adultDeveloperExplicitApproval: true, confirmExactlyOnePotentialCall: true,
    issuedAtEpochMs: 100_000, nowEpochMs: 101_000, expiresAtEpochMs: 120_000,
  }, { claimProjectOnce: async () => true }); // Injected fake; NEVER persisted.
  if (claim.status !== "claimed-offline") {
    throw new Error("Accepted D-stage claim fixture unexpectedly blocked");
  }
  return { preview, preflight, claim };
}
function mustHaveWire(
  result: GeminiNativeTrialWireReviewV1,
): asserts result is Extract<GeminiNativeTrialWireReviewV1, { status: "native-wire-reviewed-offline" }> {
  expect(result.status).toBe("native-wire-reviewed-offline");
  if (result.status !== "native-wire-reviewed-offline") {
    throw new Error("E4-B3C-E RED deliberately lacks native wire-review implementation");
  }
}

describe("E4-B3C-E RED — exact native one-shot request body review, no live send", () => {
  it("produces an OFFLINE wire packet only from an accepted C + D chain", async () => {
    const chain = await acceptedOfflineChain();
    const packet = prepareGeminiNativeTrialWireReview(chain);
    mustHaveWire(packet);
    expect(packet.dispatchAllowed).toBe(false);
    expect(packet.liveTransportEnabled).toBe(false);
    expect(packet.projectAlias).toBe(PROJECT);
  });
  it("serializes exactly the bytes of the C-stage reviewed request, with no reconstruction", async () => {
    const chain = await acceptedOfflineChain();
    const packet = prepareGeminiNativeTrialWireReview(chain);
    mustHaveWire(packet);
    if (chain.preview.status !== "reviewable") throw Error("Invalid C fixture");
    expect(packet.bodyJson).toBe(JSON.stringify(chain.preview.requestBody));
  });
  it("retains the provider-native <=256 limit, never the legacy 4096 token allowance", async () => {
    const packet = prepareGeminiNativeTrialWireReview(await acceptedOfflineChain());
    mustHaveWire(packet);
    const body = JSON.parse(packet.bodyJson) as Record<string, unknown>;
    const config = body.generation_config as Record<string, unknown>;
    expect(config.max_output_tokens).toBe(256);
    expect(body).not.toHaveProperty("max_output_tokens");
  });
  it("retains the reviewed SHA-256 of the exact serialized bytes", async () => {
    const packet = prepareGeminiNativeTrialWireReview(await acceptedOfflineChain());
    mustHaveWire(packet);
    const sha = createHash("sha256").update(packet.bodyJson, "utf8").digest("hex");
    expect(packet.requestDigest).toBe(sha);
    expect(packet.requestDigest).toMatch(/^[a-f0-9]{64}$/);
  });
  it("never embeds credentials, a user-selected endpoint, executable tools or a live permission", async () => {
    const packet = prepareGeminiNativeTrialWireReview(await acceptedOfflineChain());
    mustHaveWire(packet);
    const body = JSON.parse(packet.bodyJson) as Record<string, unknown>;
    expect(body.tools).toEqual([]);
    expect(body.store).toBe(false);
    expect(body.stream).toBe(false);
    expect(body.background).toBe(false);
    for (const forbidden of ["apiKey", "GEMINI_API_KEY", "authorization", "https://", "endpoint"]) {
      expect(packet.bodyJson).not.toContain(forbidden);
    }
  });
  it("rejects a blocked C-stage review without a new project claim", async () => {
    const chain = await acceptedOfflineChain();
    const blocked: GeminiLiveReviewResultV1 = {
      status: "blocked", blockers: ["no reviewed body"], requestBody: null,
      requestDigest: null, dispatchAllowed: false,
    };
    expect(prepareGeminiNativeTrialWireReview({ ...chain, preview: blocked }).status).toBe("blocked");
  });
  it("rejects blocked or falsely provider-verified D-stage preflight evidence", async () => {
    const chain = await acceptedOfflineChain();
    const blocked: GeminiTrialPreflightResultV1 = {
      status: "blocked", reason: "manual review missing", projectAlias: null,
      requestDigest: null, providerVerified: false, dispatchAllowed: false,
    };
    expect(prepareGeminiNativeTrialWireReview({ ...chain, preflight: blocked }).status).toBe("blocked");
    const forged = { ...chain.preflight, providerVerified: true as unknown as false };
    expect(prepareGeminiNativeTrialWireReview({ ...chain, preflight: forged }).status).toBe("blocked");
  });
  it("rejects absent, blocked, or forged-dispatch project claims", async () => {
    const chain = await acceptedOfflineChain();
    const blocked: GeminiProjectTrialReservationV1 = {
      status: "blocked", reason: "not approved", dispatchAllowed: false,
    };
    expect(prepareGeminiNativeTrialWireReview({ ...chain, claim: blocked }).status).toBe("blocked");
    const forged = { ...chain.claim, dispatchAllowed: true as unknown as false };
    expect(prepareGeminiNativeTrialWireReview({ ...chain, claim: forged }).status).toBe("blocked");
  });
  it("rejects mismatched digests or project aliases between the C/D artifacts", async () => {
    const chain = await acceptedOfflineChain();
    if (chain.claim.status !== "claimed-offline") throw Error("Invalid claim fixture");
    const claim = { ...chain.claim, requestDigest: "f".repeat(64) };
    const project = { ...chain.claim, projectAlias: "second-project-demo" };
    expect(prepareGeminiNativeTrialWireReview({ ...chain, claim }).status).toBe("blocked");
    expect(prepareGeminiNativeTrialWireReview({ ...chain, claim: project }).status).toBe("blocked");
  });
  it("rejects reserialized or mutated request bodies, even when an old digest is supplied", async () => {
    const chain = await acceptedOfflineChain();
    if (chain.preview.status !== "reviewable") throw Error("Invalid preview fixture");
    const preview = {
      ...chain.preview, requestBody: {
        ...chain.preview.requestBody,
        generation_config: { max_output_tokens: 4096 },
      },
    };
    expect(prepareGeminiNativeTrialWireReview({ ...chain, preview }).status).toBe("blocked");
  });
  it("rejects adding tools or changing server-owned model and output restrictions", async () => {
    const chain = await acceptedOfflineChain();
    if (chain.preview.status !== "reviewable") throw Error("Invalid preview fixture");
    for (const patch of [
      { tools: [{ name: "execute" }] },
      { model: "unreviewed-model" },
      { store: true },
      { background: true },
    ]) {
      expect(prepareGeminiNativeTrialWireReview({
        ...chain, preview: {
          ...chain.preview, requestBody: { ...chain.preview.requestBody, ...patch },
        },
      }).status).toBe("blocked");
    }
  });
  it("adds no network, environment secret, Next.js route or earlier-module import wiring", async () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      prepareGeminiNativeTrialWireReview(await acceptedOfflineChain());
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
    const s = source("lib/exploreGeminiNativeTrialWire.ts");
    for (const forbidden of [
      "process.env", "GEMINI_API_KEY", "globalThis.fetch",
      "fetch(", "createExploreGeminiTransport(", "localStorage",
    ]) expect(s).not.toContain(forbidden);
    for (const path of [
      "lib/exploreGeminiTransport.ts", "lib/exploreGeminiLocalAdmission.ts",
      "lib/exploreGeminiLiveReadiness.ts", "lib/exploreGeminiTrialPreflight.ts",
      "app/api/ai/explore/route.ts", "app/infographic/page.tsx", "app/studio/page.tsx",
    ]) expect(source(path)).not.toContain("exploreGeminiNativeTrialWire");
  });
});
