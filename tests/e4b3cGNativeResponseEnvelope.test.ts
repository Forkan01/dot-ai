import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { GeminiNativeTrialWireReviewV1 } from "@/lib/exploreGeminiNativeTrialWire";
import {
  reviewGeminiNativeResponseFixtureOffline,
  type GeminiNativeResponseFixtureReviewV1,
} from "@/lib/exploreGeminiNativeResponseReview";

const MODEL = "gemini-3.8-flash"; // Existing DOT test fixture, not verified access.
const BODY = JSON.stringify({
  model: MODEL,
  system_instruction: "Synthetic DOT system",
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
const DIGEST = createHash("sha256").update(BODY, "utf8").digest("hex");

function wire(patch: Record<string, unknown> = {}): GeminiNativeTrialWireReviewV1 {
  return {
    status: "native-wire-reviewed-offline", reason: null,
    bodyJson: BODY, requestDigest: DIGEST,
    projectAlias: "private-dot-trial-demo",
    dispatchAllowed: false, liveTransportEnabled: false,
    ...patch,
  } as unknown as GeminiNativeTrialWireReviewV1;
}
function response(patch: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    object: "interaction", id: "synthetic-interaction-001", model: MODEL,
    created: "2026-10-22T00:00:00Z", updated: "2026-10-22T00:00:01Z",
    status: "completed",
    steps: [{
      type: "model_output",
      content: [{ type: "text", text: JSON.stringify({ summary: "The switch is open." }) }],
    }],
    usage: {
      total_input_tokens: 7, total_output_tokens: 20,
      total_thought_tokens: 22, total_cached_tokens: 0,
      total_tool_use_tokens: 0, total_tokens: 49,
      input_tokens_by_modality: [{ modality: "text", tokens: 7 }],
    },
    ...patch,
  };
}
function success(result: GeminiNativeResponseFixtureReviewV1):
  asserts result is Extract<GeminiNativeResponseFixtureReviewV1, {
    status: "native-response-fixture-reviewed-offline"
  }> {
  expect(result.status).toBe("native-response-fixture-reviewed-offline");
  if (result.status !== "native-response-fixture-reviewed-offline") {
    throw Error("Intentional G-stage RED: fixture parser is not implemented");
  }
}

describe("E4-B3C-G RED — documented native Interactions response envelope", () => {
  it("accepts one completed synthetic model_output with separate thought-token accounting", () => {
    const result = reviewGeminiNativeResponseFixtureOffline(wire(), response());
    success(result);
    expect(result.synthetic).toBe(true);
    expect(result.providerVerified).toBe(false);
    expect(result.dispatchAllowed).toBe(false);
  });
  it("binds reviewed request SHA-256 without exposing raw text or input", () => {
    const result = reviewGeminiNativeResponseFixtureOffline(wire(), response());
    success(result);
    expect(result.requestDigest).toBe(DIGEST);
    expect(JSON.stringify(result)).not.toContain("The switch is open.");
    expect(JSON.stringify(result)).not.toContain("Explain the switch");
  });
  it("accepts documented id, created, updated and input modality usage metadata", () => {
    const result = reviewGeminiNativeResponseFixtureOffline(wire(), response());
    success(result);
    expect(result.inputTokens).toBe(7);
    expect(result.totalTokens).toBe(49);
  });
  it("blocks non-completed status including incomplete and a cancelled interaction", () => {
    for (const status of [
      "failed", "incomplete", "cancelled", "in_progress",
      "requires_action", "queued", "unknown",
    ]) expect(reviewGeminiNativeResponseFixtureOffline(
      wire(), response({ status }),
    ).status).toBe("blocked");
  });
  it("blocks function/tool calls and any tool or untrusted step types", () => {
    for (const steps of [
      [{ type: "function_call", id: "fake", name: "unsafe" }],
      [{ type: "tool_call", content: [] }],
      [{ type: "model_output", content: [{ type: "tool_use", text: "{}" }] }],
    ]) expect(reviewGeminiNativeResponseFixtureOffline(
      wire(), response({ steps }),
    ).status).toBe("blocked");
  });
  it("blocks zero and multiple steps or multiple content parts", () => {
    const one = response().steps;
    for (const steps of [
      [], [one, one],
      [{ type: "model_output", content: [] }],
      [{ type: "model_output", content: [{ type: "text", text: "{}" }, { type: "text", text: "{}" }] }],
    ]) expect(reviewGeminiNativeResponseFixtureOffline(
      wire(), response({ steps }),
    ).status).toBe("blocked");
  });
  it("blocks empty, non-JSON, array, scalar and excessive model text", () => {
    for (const text of ["", "not-json", "[1,2]", "null", '"scalar"', "x".repeat(32769)]) {
      expect(reviewGeminiNativeResponseFixtureOffline(
        wire(), response({ steps: [{
          type: "model_output", content: [{ type: "text", text }],
        }] }),
      ).status).toBe("blocked");
    }
  });
  it("blocks changed body, fingerprint, or native output cap", () => {
    for (const patch of [
      { requestDigest: "f".repeat(64) },
      { bodyJson: JSON.stringify({ invalid: true }) },
      { bodyJson: JSON.stringify({ ...JSON.parse(BODY), generation_config: { max_output_tokens: 4096 } }) },
    ]) expect(reviewGeminiNativeResponseFixtureOffline(
      wire(patch), response(),
    ).status).toBe("blocked");
  });
  it("blocks forged transport flags, blocked review and missing packet", () => {
    for (const candidate of [
      wire({ dispatchAllowed: true }),
      wire({ liveTransportEnabled: true }),
      wire({ status: "blocked" }),
      null,
    ]) expect(reviewGeminiNativeResponseFixtureOffline(
      candidate as GeminiNativeTrialWireReviewV1, response(),
    ).status).toBe("blocked");
  });
  it("blocks response model mismatch and missing required native resource shape", () => {
    for (const patch of [
      { model: "other-model" }, { object: "chat.completion" },
      { status: undefined }, { steps: null },
    ]) expect(reviewGeminiNativeResponseFixtureOffline(
      wire(), response(patch),
    ).status).toBe("blocked");
  });
  it("rejects unexpected credential fields and prototype-bearing fake responses", () => {
    expect(reviewGeminiNativeResponseFixtureOffline(
      wire(), response({ apiKey: "fake-do-not-leak" }),
    ).status).toBe("blocked");
    const inherited = Object.assign(Object.create({ marker: true }), response());
    expect(reviewGeminiNativeResponseFixtureOffline(wire(), inherited).status).toBe("blocked");
  });
  it("introduces no network, credentials, existing-route imports or side effects", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      reviewGeminiNativeResponseFixtureOffline(wire(), response());
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
    const src = readFileSync(resolve(process.cwd(), "lib/exploreGeminiNativeResponseReview.ts"), "utf8");
    for (const forbidden of [
      "process.env", "GEMINI_API_KEY", "globalThis.fetch",
      "fetch(", "localStorage", "createExploreGeminiTransport(",
    ]) expect(src).not.toContain(forbidden);
    for (const path of [
      "lib/exploreGeminiNativeTrialWire.ts", "lib/exploreGeminiTrialAuthority.ts",
      "app/api/ai/explore/route.ts", "app/infographic/page.tsx",
    ]) expect(readFileSync(resolve(process.cwd(), path), "utf8"))
      .not.toContain("exploreGeminiNativeResponseReview");
  });
});
