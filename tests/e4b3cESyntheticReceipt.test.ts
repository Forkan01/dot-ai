import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import {
  validateGeminiSyntheticTrialReceipt,
  type GeminiNativeTrialWireReviewV1,
  type GeminiSyntheticTrialReceiptV1,
} from "@/lib/exploreGeminiNativeTrialWire";

const MODEL = "gemini-3.8-flash"; // Fixture; never authenticates Google.
const BODY = {
  model: MODEL,
  system_instruction: "DOT trusted system instruction",
  input: "DOT trusted explanation request",
  response_format: [{
    type: "text", mime_type: "application/json",
    schema: {
      type: "object", properties: { summary: { type: "string" } },
      required: ["summary"], additionalProperties: false,
    },
  }],
  generation_config: { max_output_tokens: 256 },
  tools: [], store: false, stream: false, background: false,
};
const BODY_JSON = JSON.stringify(BODY);
const DIGEST = createHash("sha256").update(BODY_JSON, "utf8").digest("hex");

function packet(
  change: Partial<Extract<GeminiNativeTrialWireReviewV1, { status: "native-wire-reviewed-offline" }>> = {},
): GeminiNativeTrialWireReviewV1 {
  return {
    status: "native-wire-reviewed-offline", reason: null,
    bodyJson: BODY_JSON, requestDigest: DIGEST, projectAlias: "private-dot-trial-demo",
    dispatchAllowed: false, liveTransportEnabled: false,
    ...change,
  };
}
function response(change: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    object: "interaction", model: MODEL, status: "completed",
    steps: [{
      type: "model_output",
      content: [{ type: "text", text: JSON.stringify({ summary: "The circuit is open." }) }],
    }],
    usage: { total_input_tokens: 100, total_output_tokens: 34, total_tokens: 134 },
    ...change,
  };
}
function demandSimulated(r: GeminiSyntheticTrialReceiptV1):
  asserts r is Extract<GeminiSyntheticTrialReceiptV1, {status: "synthetic-receipt-validated"}> {
  expect(r.status).toBe("synthetic-receipt-validated");
  if (r.status !== "synthetic-receipt-validated") {
    throw Error("E4-B3C-E RED intentionally has no synthetic receipt parser");
  }
}

describe("E4-B3C-E RED — bounded synthetic Interactions receipt, never Google attestation", () => {
  it("validates a single COMPLETED fake Interactions model output without a provider call", () => {
    const result = validateGeminiSyntheticTrialReceipt(packet(), response());
    demandSimulated(result);
    expect(result.synthetic).toBe(true);
    expect(result.providerVerified).toBe(false);
    expect(result.dispatchAllowed).toBe(false);
  });
  it("reports only bounded numeric usage and exact approved fingerprint, never text output", () => {
    const result = validateGeminiSyntheticTrialReceipt(packet(), response());
    demandSimulated(result);
    expect(result.requestDigest).toBe(DIGEST);
    expect(result.inputTokens).toBe(100);
    expect(result.outputTokens).toBe(34);
    const receiptText = JSON.stringify(result);
    expect(receiptText).not.toContain("The circuit is open.");
    expect(receiptText).not.toContain("DOT trusted explanation request");
  });
  it("never claims simulated usage is a verified billing or project receipt", () => {
    const result = validateGeminiSyntheticTrialReceipt(packet(), response());
    demandSimulated(result);
    expect(result.providerVerified).toBe(false);
    for (const disallowed of ["apiKey", "cost", "billingAccountId", "endpoint"]) {
      expect(JSON.stringify(result)).not.toContain(disallowed);
    }
  });
  it("blocks an unavailable, fake-verified or dispatch-enabled native wire review", () => {
    const unavailable: GeminiNativeTrialWireReviewV1 = {
      status: "blocked", reason: "no one-use permission",
      bodyJson: null, requestDigest: null, projectAlias: null,
      dispatchAllowed: false, liveTransportEnabled: false,
    };
    for (const candidate of [
      unavailable, packet({ dispatchAllowed: true as unknown as false }),
      packet({ liveTransportEnabled: true as unknown as false }),
    ]) {
      expect(validateGeminiSyntheticTrialReceipt(candidate, response()).status).toBe("blocked");
    }
  });
  it("rejects an unrecognized or changed exact body digest", () => {
    for (const item of [
      packet({ requestDigest: "f".repeat(64) }),
      packet({ requestDigest: "bad" }),
      packet({ bodyJson: JSON.stringify({ ...BODY, generation_config: { max_output_tokens: 4096 } }) }),
    ]) expect(validateGeminiSyntheticTrialReceipt(item, response()).status).toBe("blocked");
  });
  it("rejects model mismatches, refusal, queued, incomplete or failed interactions", () => {
    for (const raw of [
      response({ model: "unreviewed-model" }),
      response({ status: "failed" }),
      response({ status: "incomplete" }),
      response({ status: "queued" }),
      response({ status: "requires_action" }),
    ]) expect(validateGeminiSyntheticTrialReceipt(packet(), raw).status).toBe("blocked");
  });
  it("rejects tool calls, zero or multiple output steps, and multiple message contents", () => {
    for (const raw of [
      response({ steps: [] }),
      response({ steps: [response().steps, response().steps] }),
      response({ steps: [{ type: "tool_call", content: [] }] }),
      response({ steps: [{ type: "model_output", content: [
        { type: "text", text: "{}" }, { type: "text", text: "{}" },
      ] }] }),
    ]) expect(validateGeminiSyntheticTrialReceipt(packet(), raw).status).toBe("blocked");
  });
  it("rejects non-JSON, empty, or oversized synthetic model output text", () => {
    for (const value of ["", "not-json", "[1,2]", " ".repeat(100), "a".repeat(32769)]) {
      const raw = response({ steps: [{
        type: "model_output", content: [{ type: "text", text: value }],
      }] });
      expect(validateGeminiSyntheticTrialReceipt(packet(), raw).status).toBe("blocked");
    }
  });
  it("rejects missing, fractional, negative and nonfinite usage counters", () => {
    for (const usage of [
      null,
      { total_input_tokens: 0, total_output_tokens: 34, total_tokens: 34 },
      { total_input_tokens: 1.5, total_output_tokens: 34, total_tokens: 36 },
      { total_input_tokens: NaN, total_output_tokens: 34, total_tokens: 134 },
      { total_input_tokens: 100, total_output_tokens: -1, total_tokens: 134 },
      { total_input_tokens: 100, total_output_tokens: Infinity, total_tokens: 134 },
    ]) expect(validateGeminiSyntheticTrialReceipt(packet(), response({ usage })).status).toBe("blocked");
  });
  it("enforces the native 256 output cap and finite checked total usage", () => {
    for (const usage of [
      { total_input_tokens: 100, total_output_tokens: 257, total_tokens: 357 },
      { total_input_tokens: 100, total_output_tokens: 34, total_tokens: 100 },
      { total_input_tokens: 2049, total_output_tokens: 34, total_tokens: 2083 },
      { total_input_tokens: 100, total_output_tokens: 34, total_tokens: 1.2 },
    ]) expect(validateGeminiSyntheticTrialReceipt(packet(), response({ usage })).status).toBe("blocked");
  });
  it("rejects unexpected provider fields or raw credentials embedded in fake metadata", () => {
    for (const raw of [
      response({ secret: "DO_NOT_KEEP" }),
      response({ usage: {
        total_input_tokens: 100, total_output_tokens: 34, total_tokens: 134, apiKey: "secret",
      } }),
      response({ steps: [{
        type: "model_output",
        content: [{ type: "text", text: "{}" }],
        tool_request: { execute: "shell" },
      }] }),
    ]) expect(validateGeminiSyntheticTrialReceipt(packet(), raw).status).toBe("blocked");
  });
  it("does not invoke global network or export an actual provider receipt or deployment capability", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      const result = validateGeminiSyntheticTrialReceipt(packet(), response());
      expect(spy).not.toHaveBeenCalled();
      expect(result.dispatchAllowed).toBe(false);
      expect(result.providerVerified).toBe(false);
    } finally {
      spy.mockRestore();
    }
  });
});
