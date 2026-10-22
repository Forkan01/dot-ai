import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { GeminiNativeTrialWireReviewV1 } from "@/lib/exploreGeminiNativeTrialWire";
import type {
  GeminiTrustedIdentityReviewV1, GeminiDurableClaimReviewV1,
} from "@/lib/exploreGeminiTrustedBoundary";
import {
  prepareGeminiRestrictedTransportPlanOffline,
  type GeminiRestrictedTransportPlanInputV1,
  type GeminiRestrictedTransportPlanV1,
  type GeminiRestrictedTransportPolicyV1,
} from "@/lib/exploreGeminiRestrictedTransport";

const PROJECT = "a".repeat(64);
const MODEL = "gemini-3.8-flash"; // Synthetic fixture; no model entitlement established.
const BODY = JSON.stringify({
  model: MODEL, system_instruction: "Synthetic DOT visual lesson",
  input: "Explain a circuit switch.",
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
const REQUEST = createHash("sha256").update(BODY, "utf8").digest("hex");
function wire(patch: Record<string, unknown> = {}): GeminiNativeTrialWireReviewV1 {
  return {
    status: "native-wire-reviewed-offline", reason: null, bodyJson: BODY,
    requestDigest: REQUEST, projectAlias: "private-dot-trial-demo",
    dispatchAllowed: false, liveTransportEnabled: false, ...patch,
  } as GeminiNativeTrialWireReviewV1;
}
function identity(patch: Record<string, unknown> = {}): GeminiTrustedIdentityReviewV1 {
  return {
    status: "identity-adapter-reviewed-offline", reason: null,
    projectBindingDigest: PROJECT, requestDigest: REQUEST,
    subjectDigest: "c".repeat(64), nonceDigest: "e".repeat(64),
    dispatchAllowed: false, realIdentityVerified: false, ...patch,
  } as GeminiTrustedIdentityReviewV1;
}
function claim(patch: Record<string, unknown> = {}): GeminiDurableClaimReviewV1 {
  return {
    status: "claimed-injected-atomic-store-offline",
    projectBindingDigest: PROJECT, requestDigest: REQUEST,
    dispatchAllowed: false, realIdentityVerified: false,
    durableStorageVerified: false, ...patch,
  } as GeminiDurableClaimReviewV1;
}
function policy(patch: Record<string, unknown> = {}): GeminiRestrictedTransportPolicyV1 {
  return {
    route: "interactions-v1", timeoutMs: 5000, maxAttempts: 1,
    allowStreaming: false, allowTools: false, allowStorage: false,
    allowBackground: false, ...patch,
  } as GeminiRestrictedTransportPolicyV1;
}
function packet(patch: Record<string, unknown> = {}): GeminiRestrictedTransportPlanInputV1 {
  return { wire: wire(), identity: identity(), projectClaim: claim(), policy: policy(), ...patch } as GeminiRestrictedTransportPlanInputV1;
}
function reviewed(result: GeminiRestrictedTransportPlanV1):
  asserts result is Extract<GeminiRestrictedTransportPlanV1, {
    status: "restricted-transport-plan-reviewed-offline"
  }> {
  expect(result.status).toBe("restricted-transport-plan-reviewed-offline");
  if (result.status !== "restricted-transport-plan-reviewed-offline") {
    throw Error("Intentional E4-B3C-I plan RED");
  }
}

describe("E4-B3C-I RED — restricted no-live transport admission plan", () => {
  it("accepts one coherent synthetic E+H request chain without granting dispatch", () => {
    const result = prepareGeminiRestrictedTransportPlanOffline(packet());
    reviewed(result);
    expect(result.synthetic).toBe(true);
    expect(result.dispatchAllowed).toBe(false);
    expect(result.realIdentityVerified).toBe(false);
    expect(result.durableStorageVerified).toBe(false);
  });
  it("preserves exact E-stage SHA-256 request fingerprint", () => {
    const result = prepareGeminiRestrictedTransportPlanOffline(packet());
    reviewed(result);
    expect(result.requestDigest).toBe(REQUEST);
  });
  it("binds the same simulated project claim and identity to the request", () => {
    const result = prepareGeminiRestrictedTransportPlanOffline(packet());
    reviewed(result);
    expect(result.projectBindingDigest).toBe(PROJECT);
  });
  it("reviews only stable Interactions route label and bounded simulated timeout", () => {
    const result = prepareGeminiRestrictedTransportPlanOffline(
      packet({ policy: policy({ timeoutMs: 3000 }) }),
    );
    reviewed(result);
    expect(result.route).toBe("interactions-v1");
    expect(result.timeoutMs).toBe(3000);
  });
  it("forces exactly one attempt for the synthetic transport plan", () => {
    const result = prepareGeminiRestrictedTransportPlanOffline(packet());
    reviewed(result);
    expect(result.maxAttempts).toBe(1);
  });
  it("redacts the prompt, raw request, user token and every endpoint URL", () => {
    const result = prepareGeminiRestrictedTransportPlanOffline(packet());
    reviewed(result);
    const text = JSON.stringify(result);
    expect(text).not.toContain("Explain a circuit switch");
    expect(text).not.toContain("Synthetic DOT visual lesson");
    expect(text).not.toContain("generativelanguage.googleapis.com");
    expect(text).not.toContain('"bodyJson"');
  });
  it("blocks unsafe E wire and unexpected wire fields", () => {
    for (const modification of [
      { status: "blocked" }, { dispatchAllowed: true },
      { liveTransportEnabled: true }, { apiKey: "secret" },
      { projectAlias: null },
    ]) expect(prepareGeminiRestrictedTransportPlanOffline(
      packet({ wire: wire(modification) }),
    ).status).toBe("blocked");
  });
  it("blocks tampered request digest, body, model or output token ceiling", () => {
    for (const modification of [
      { requestDigest: "f".repeat(64) },
      { bodyJson: JSON.stringify({ modified: true }) },
      { bodyJson: JSON.stringify({ ...JSON.parse(BODY), model: "other-model" }) },
      { bodyJson: JSON.stringify({
        ...JSON.parse(BODY), generation_config: { max_output_tokens: 4096 },
      }) },
    ]) expect(prepareGeminiRestrictedTransportPlanOffline(
      packet({ wire: wire(modification) }),
    ).status).toBe("blocked");
  });
  it("blocks unreviewed or mismatched H identity, including claimed real identity", () => {
    for (const modification of [
      { status: "blocked" }, { reason: "not reviewed" },
      { requestDigest: "f".repeat(64) },
      { projectBindingDigest: "f".repeat(64) },
      { realIdentityVerified: true }, { dispatchAllowed: true },
      { subjectDigest: "invalid" },
    ]) expect(prepareGeminiRestrictedTransportPlanOffline(
      packet({ identity: identity(modification) }),
    ).status).toBe("blocked");
  });
  it("blocks missing, conflicting or secretly durable project claims", () => {
    for (const modification of [
      { status: "blocked" },
      { requestDigest: "f".repeat(64) },
      { projectBindingDigest: "f".repeat(64) },
      { durableStorageVerified: true }, { realIdentityVerified: true },
      { dispatchAllowed: true }, { hiddenAuth: true },
    ]) expect(prepareGeminiRestrictedTransportPlanOffline(
      packet({ projectClaim: claim(modification) }),
    ).status).toBe("blocked");
  });
  it("blocks multiple attempts, streaming, tools, storage, background and invalid timeouts", () => {
    for (const modification of [
      { route: "generateContent" }, { maxAttempts: 2 },
      { timeoutMs: 0 }, { timeoutMs: 60_000 }, { timeoutMs: 2.5 },
      { allowStreaming: true }, { allowTools: true },
      { allowStorage: true }, { allowBackground: true },
      { secret: "unsafe" },
    ]) expect(prepareGeminiRestrictedTransportPlanOffline(
      packet({ policy: policy(modification) }),
    ).status).toBe("blocked");
  });
  it("does not use network, credentials or modify any existing API route", () => {
    const network = vi.spyOn(globalThis, "fetch");
    try {
      prepareGeminiRestrictedTransportPlanOffline(packet());
      expect(network).not.toHaveBeenCalled();
    } finally {
      network.mockRestore();
    }
    const source = readFileSync(resolve(process.cwd(), "lib/exploreGeminiRestrictedTransport.ts"), "utf8");
    for (const forbidden of [
      "process.env", "GEMINI_API_KEY", "globalThis.fetch",
      "fetch(", "localStorage", "https://generativelanguage.googleapis.com",
      "new Pool(", "new PrismaClient(",
    ]) expect(source).not.toContain(forbidden);
    for (const route of [
      "app/api/ai/explore/route.ts", "app/api/ai/plan/route.ts",
    ]) expect(readFileSync(resolve(process.cwd(), route), "utf8"))
      .not.toContain("exploreGeminiRestrictedTransport");
  });
});
