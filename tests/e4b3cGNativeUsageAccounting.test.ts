import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { GeminiNativeTrialWireReviewV1 } from "@/lib/exploreGeminiNativeTrialWire";
import {
  reviewGeminiNativeResponseFixtureOffline,
  type GeminiNativeResponseFixtureReviewV1,
} from "@/lib/exploreGeminiNativeResponseReview";

const MODEL = "gemini-3.8-flash"; // Synthetic contract model, not provider proof.
const BODY = JSON.stringify({
  model: MODEL, system_instruction: "DOT synthetic", input: "One circuit switch",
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
const DIGEST = createHash("sha256").update(BODY, "utf8").digest("hex");
const WIRE: GeminiNativeTrialWireReviewV1 = {
  status: "native-wire-reviewed-offline", reason: null,
  bodyJson: BODY, requestDigest: DIGEST,
  projectAlias: "private-dot-trial-demo", dispatchAllowed: false,
  liveTransportEnabled: false,
};
function usage(patch: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    total_input_tokens: 7, total_output_tokens: 20,
    total_thought_tokens: 22, total_cached_tokens: 0,
    total_tool_use_tokens: 0, total_tokens: 49,
    input_tokens_by_modality: [{ modality: "text", tokens: 7 }],
    ...patch,
  };
}
function response(payload: unknown = usage()): Record<string, unknown> {
  return {
    object: "interaction", model: MODEL, status: "completed",
    steps: [{
      type: "model_output",
      content: [{ type: "text", text: JSON.stringify({ summary: "Switch open." }) }],
    }],
    usage: payload,
  };
}
function mustReview(
  result: GeminiNativeResponseFixtureReviewV1,
): asserts result is Extract<GeminiNativeResponseFixtureReviewV1, {
  status: "native-response-fixture-reviewed-offline"
}> {
  expect(result.status).toBe("native-response-fixture-reviewed-offline");
  if (result.status !== "native-response-fixture-reviewed-offline") {
    throw Error("Expected G-stage RED behavior before offline GREEN");
  }
}

describe("E4-B3C-G RED — synthetic Gemini token accounting with thinking tokens", () => {
  it("accepts thought tokens separate from generated output tokens", () => {
    const r = reviewGeminiNativeResponseFixtureOffline(WIRE, response());
    mustReview(r);
    expect(r.inputTokens).toBe(7);
    expect(r.outputTokens).toBe(20);
    expect(r.thoughtTokens).toBe(22);
    expect(r.totalTokens).toBe(49);
  });
  it("accepts zero-thinking usage with a valid input/output total", () => {
    const r = reviewGeminiNativeResponseFixtureOffline(
      WIRE, response(usage({ total_thought_tokens: 0, total_tokens: 27 })),
    );
    mustReview(r);
    expect(r.thoughtTokens).toBe(0);
    expect(r.totalTokens).toBe(27);
  });
  it("accepts documented optional thought, cache and tool-use fields when absent", () => {
    const r = reviewGeminiNativeResponseFixtureOffline(
      WIRE, response({ total_input_tokens: 7, total_output_tokens: 20, total_tokens: 27 }),
    );
    mustReview(r);
    expect(r.thoughtTokens).toBe(0);
    expect(r.cachedTokens).toBe(0);
    expect(r.toolUseTokens).toBe(0);
  });
  it("treats cached input tokens as a subset of input, not an additive total", () => {
    const r = reviewGeminiNativeResponseFixtureOffline(
      WIRE, response(usage({ total_cached_tokens: 3, total_tokens: 49 })),
    );
    mustReview(r);
    expect(r.cachedTokens).toBe(3);
    expect(r.totalTokens).toBe(49);
  });
  it("allows documented total count to include extra internal accounting tokens", () => {
    const r = reviewGeminiNativeResponseFixtureOffline(
      WIRE, response(usage({ total_tokens: 51 })),
    );
    mustReview(r);
    expect(r.totalTokens).toBe(51);
    expect(r.outputTokens).toBe(20);
  });
  it("preserves synthetic labels while returning numeric usage only", () => {
    const r = reviewGeminiNativeResponseFixtureOffline(WIRE, response());
    mustReview(r);
    expect(r.synthetic).toBe(true);
    expect(r.providerVerified).toBe(false);
    expect(r.dispatchAllowed).toBe(false);
    expect(JSON.stringify(r)).not.toContain("Switch open.");
    expect(JSON.stringify(r)).not.toContain("DOT synthetic");
  });
  it("rejects absent, non-object or empty usage", () => {
    const withoutUsage = response();
    delete withoutUsage.usage;
    expect(reviewGeminiNativeResponseFixtureOffline(
      WIRE, withoutUsage,
    ).status).toBe("blocked");
    for (const bad of [null, 0, [], {}]) {
      expect(reviewGeminiNativeResponseFixtureOffline(
        WIRE, response(bad),
      ).status).toBe("blocked");
    }
  });
  it("rejects negative, fractional, nonfinite, or non-numeric counters", () => {
    for (const bad of [
      { total_input_tokens: -1 },
      { total_output_tokens: 2.5 },
      { total_tokens: NaN }, { total_thought_tokens: Infinity },
      { total_cached_tokens: -1 }, { total_tool_use_tokens: "0" },
    ]) expect(reviewGeminiNativeResponseFixtureOffline(
      WIRE, response(usage(bad)),
    ).status).toBe("blocked");
  });
  it("rejects output over reviewed 256-token cap and unreasonable thought usage", () => {
    for (const patch of [
      { total_output_tokens: 257, total_tokens: 286 },
      { total_thought_tokens: 32769, total_tokens: 32796 },
      { total_input_tokens: 2049, total_tokens: 2091 },
    ]) expect(reviewGeminiNativeResponseFixtureOffline(
      WIRE, response(usage(patch)),
    ).status).toBe("blocked");
  });
  it("rejects totals below the documented input plus output plus thought components", () => {
    for (const bad of [
      { total_tokens: 27 }, { total_tokens: 0 },
      { total_tokens: 48 },
    ]) expect(reviewGeminiNativeResponseFixtureOffline(
      WIRE, response(usage(bad)),
    ).status).toBe("blocked");
  });
  it("rejects contradictory cache, modality or tool-use counters for no-tool request", () => {
    for (const patch of [
      { total_cached_tokens: 8 },
      { total_tool_use_tokens: 1 },
      { input_tokens_by_modality: [{ modality: "text", tokens: 500 }] },
      { input_tokens_by_modality: [{ modality: "text", tokens: -1 }] },
    ]) expect(reviewGeminiNativeResponseFixtureOffline(
      WIRE, response(usage(patch)),
    ).status).toBe("blocked");
  });
  it("rejects unknown sensitive or malformed nested usage metadata", () => {
    for (const patch of [
      { apiKey: "bad" }, { billingAccountId: "bad" },
      { input_tokens_by_modality: [{ modality: "text", tokens: 7, secret: "bad" }] },
      { total_thought_tokens: "22" },
    ]) expect(reviewGeminiNativeResponseFixtureOffline(
      WIRE, response(usage(patch)),
    ).status).toBe("blocked");
  });
});
