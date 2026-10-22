import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { GeminiNativeTrialWireReviewV1 } from "@/lib/exploreGeminiNativeTrialWire";
import {
  reviewGeminiRestrictedTransportReceiptOffline,
  type GeminiRestrictedTransportPlanV1,
  type GeminiRestrictedTransportReceiptInputV1,
  type GeminiRestrictedTransportReceiptV1,
  type GeminiRestrictedTransportSimulatedOutcomeV1,
} from "@/lib/exploreGeminiRestrictedTransport";

const MODEL = "gemini-3.8-flash"; // Existing synthetic fixture only.
const PROJECT = "a".repeat(64);
const BODY = JSON.stringify({
  model: MODEL, system_instruction: "DOT mock only", input: "Explain a circuit.",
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
    status: "native-wire-reviewed-offline", reason: null,
    bodyJson: BODY, requestDigest: REQUEST,
    projectAlias: "private-dot-trial-demo", dispatchAllowed: false,
    liveTransportEnabled: false, ...patch,
  } as GeminiNativeTrialWireReviewV1;
}
function plan(patch: Record<string, unknown> = {}): GeminiRestrictedTransportPlanV1 {
  return {
    status: "restricted-transport-plan-reviewed-offline", reason: null,
    requestDigest: REQUEST, projectBindingDigest: PROJECT,
    route: "interactions-v1", timeoutMs: 5000, maxAttempts: 1,
    synthetic: true, dispatchAllowed: false, realIdentityVerified: false,
    durableStorageVerified: false, ...patch,
  } as GeminiRestrictedTransportPlanV1;
}
function response(patch: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    object: "interaction", model: MODEL, status: "completed",
    steps: [{
      type: "model_output",
      content: [{ type: "text", text: JSON.stringify({ summary: "Circuit explanation" }) }],
    }],
    usage: {
      total_input_tokens: 7, total_output_tokens: 20,
      total_thought_tokens: 22, total_cached_tokens: 3,
      total_tool_use_tokens: 0, total_tokens: 49,
    },
    ...patch,
  };
}
function outcome(patch: Record<string, unknown> = {}): GeminiRestrictedTransportSimulatedOutcomeV1 {
  return {
    httpStatus: 200, timedOut: false, transportError: false,
    responseFixture: response(), ...patch,
  } as GeminiRestrictedTransportSimulatedOutcomeV1;
}
function packet(patch: Record<string, unknown> = {}): GeminiRestrictedTransportReceiptInputV1 {
  return { plan: plan(), wire: wire(), simulatedOutcome: outcome(), ...patch } as GeminiRestrictedTransportReceiptInputV1;
}
function reviewed(result: GeminiRestrictedTransportReceiptV1):
  asserts result is Extract<GeminiRestrictedTransportReceiptV1, {
    status: "restricted-transport-receipt-reviewed-offline"
  }> {
  expect(result.status).toBe("restricted-transport-receipt-reviewed-offline");
  if (result.status !== "restricted-transport-receipt-reviewed-offline") {
    throw Error("Intentional E4-B3C-I receipt RED");
  }
}

describe("E4-B3C-I RED — simulated HTTP receipt, never a real request", () => {
  it("accepts a bounded synthetic 200-completed interaction receipt only offline", () => {
    const result = reviewGeminiRestrictedTransportReceiptOffline(packet());
    reviewed(result);
    expect(result.synthetic).toBe(true);
    expect(result.providerVerified).toBe(false);
    expect(result.dispatchAllowed).toBe(false);
  });
  it("binds synthetic receipt to the exact approved request fingerprint and project", () => {
    const result = reviewGeminiRestrictedTransportReceiptOffline(packet());
    reviewed(result);
    expect(result.requestDigest).toBe(REQUEST);
    expect(result.projectBindingDigest).toBe(PROJECT);
  });
  it("retains separate input, output and thought-token counters", () => {
    const result = reviewGeminiRestrictedTransportReceiptOffline(packet());
    reviewed(result);
    expect(result.inputTokens).toBe(7);
    expect(result.outputTokens).toBe(20);
    expect(result.thoughtTokens).toBe(22);
    expect(result.totalTokens).toBe(49);
  });
  it("keeps cached input tokens as a subset, without adding them again", () => {
    const result = reviewGeminiRestrictedTransportReceiptOffline(packet());
    reviewed(result);
    expect(result.cachedTokens).toBe(3);
    expect(result.totalTokens).toBe(49);
  });
  it("accepts zero synthetic thought tokens and a corresponding total", () => {
    const revised = response({
      usage: {
        total_input_tokens: 7, total_output_tokens: 20,
        total_thought_tokens: 0, total_cached_tokens: 0,
        total_tool_use_tokens: 0, total_tokens: 27,
      },
    });
    const result = reviewGeminiRestrictedTransportReceiptOffline(
      packet({ simulatedOutcome: outcome({ responseFixture: revised }) }),
    );
    reviewed(result);
    expect(result.thoughtTokens).toBe(0);
    expect(result.totalTokens).toBe(27);
  });
  it("never exposes raw model text, prompt, HTTP body or provider identity", () => {
    const result = reviewGeminiRestrictedTransportReceiptOffline(packet());
    reviewed(result);
    const sanitized = JSON.stringify(result);
    expect(sanitized).not.toContain("Circuit explanation");
    expect(sanitized).not.toContain("DOT mock only");
    expect(sanitized).not.toContain('"responseFixture"');
  });
  it("blocks missing, unsuccessful, duplicate or forged offline plan", () => {
    for (const modification of [
      { status: "blocked" }, { synthetic: false },
      { dispatchAllowed: true }, { realIdentityVerified: true },
      { durableStorageVerified: true }, { extra: "secret" },
    ]) expect(reviewGeminiRestrictedTransportReceiptOffline(
      packet({ plan: plan(modification) }),
    ).status).toBe("blocked");
  });
  it("blocks mismatched wire digest, replaced body and illegal dispatch flags", () => {
    for (const modification of [
      { requestDigest: "f".repeat(64) },
      { bodyJson: JSON.stringify({ changed: true }) },
      { dispatchAllowed: true }, { liveTransportEnabled: true },
    ]) expect(reviewGeminiRestrictedTransportReceiptOffline(
      packet({ wire: wire(modification) }),
    ).status).toBe("blocked");
  });
  it("blocks synthetic HTTP errors, timeouts, and non-200 results", () => {
    for (const modification of [
      { httpStatus: 500 }, { httpStatus: 429 },
      { httpStatus: 201 }, { timedOut: true }, { transportError: true },
      { httpStatus: NaN }, { trace: "untrusted" },
    ]) expect(reviewGeminiRestrictedTransportReceiptOffline(
      packet({ simulatedOutcome: outcome(modification) }),
    ).status).toBe("blocked");
  });
  it("blocks failed, incomplete, malformed, huge or tool-containing provider-shaped fixture", () => {
    for (const modification of [
      { status: "incomplete" }, { status: "failed" },
      { steps: [{ type: "function_call", name: "no" }] },
      { steps: [{ type: "model_output", content: [{ type: "text", text: "[]" }] }] },
      { steps: [{ type: "model_output", content: [{ type: "text", text: "x".repeat(32769) }] }] },
    ]) expect(reviewGeminiRestrictedTransportReceiptOffline(
      packet({ simulatedOutcome: outcome({ responseFixture: response(modification) }) }),
    ).status).toBe("blocked");
  });
  it("rejects altered plan route, timeout, attempt count or malformed project binding", () => {
    for (const modification of [
      { route: "generateContent" }, { timeoutMs: -1 },
      { timeoutMs: 999_999 }, { maxAttempts: 2 },
      { projectBindingDigest: "invalid-digest" }, { requestDigest: "f".repeat(64) },
    ]) expect(reviewGeminiRestrictedTransportReceiptOffline(
      packet({ plan: plan(modification) }),
    ).status).toBe("blocked");
  });
  it("does not perform fetch, retries, I/O, logging or environment credential reads", () => {
    const network = vi.spyOn(globalThis, "fetch");
    try {
      reviewGeminiRestrictedTransportReceiptOffline(packet());
      expect(network).not.toHaveBeenCalled();
    } finally {
      network.mockRestore();
    }
    const source = readFileSync(resolve(process.cwd(), "lib/exploreGeminiRestrictedTransport.ts"), "utf8");
    for (const forbidden of [
      "process.env", "GEMINI_API_KEY", "globalThis.fetch", "fetch(",
      "localStorage", "console.log", "https://generativelanguage.googleapis.com",
    ]) expect(source).not.toContain(forbidden);
  });
});
