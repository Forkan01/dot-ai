import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { GeminiNativeTrialWireReviewV1 } from "@/lib/exploreGeminiNativeTrialWire";
import {
  attemptRestrictedGeminiSingleTrial,
  previewRestrictedGeminiSingleTrialOffline,
  reviewSingleTrialNativeFixtureOffline,
} from "@/lib/exploreGeminiSingleTrialAdapter";

const MODEL = "gemini-3.8-flash"; // Public model ID; no project entitlement assumed.
const BODY = {
  model: MODEL,
  system_instruction: "DOT private local trial.",
  input: "Explain an electric circuit switch.",
  response_format: [{
    type: "text", mime_type: "application/json",
    schema: {
      type: "object", properties: { summary: { type: "string" } },
      required: ["summary"], additionalProperties: false,
    },
  }],
  generation_config: { max_output_tokens: 128 },
  tools: [], store: false, stream: false, background: false,
};
function wire(body: unknown = BODY, patch: Record<string, unknown> = {}):
  GeminiNativeTrialWireReviewV1 {
  const bodyJson = JSON.stringify(body);
  return {
    status: "native-wire-reviewed-offline",
    reason: null,
    bodyJson,
    requestDigest: createHash("sha256").update(bodyJson, "utf8").digest("hex"),
    projectAlias: "private-dot-trial-demo",
    dispatchAllowed: false, liveTransportEnabled: false,
    ...patch,
  } as GeminiNativeTrialWireReviewV1;
}
function response(changes: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    object: "interaction", model: MODEL, status: "completed",
    steps: [{
      type: "model_output",
      content: [{ type: "text", text: JSON.stringify({ summary: "A circuit opens." }) }],
    }],
    usage: {
      total_input_tokens: 7, total_output_tokens: 20,
      total_thought_tokens: 22, total_cached_tokens: 3,
      total_tool_use_tokens: 0, total_tokens: 49,
    },
    ...changes,
  };
}

describe("E4-B3C-N — restricted adapter locked pending real consent", () => {
  it("previews the strict stable-model request without exposing prompt bytes", () => {
    const result = previewRestrictedGeminiSingleTrialOffline(wire());
    expect(result.status).toBe("single-trial-preview-offline");
    if (result.status !== "single-trial-preview-offline") return;
    expect(result.model).toBe(MODEL);
    expect(result.outputCap).toBe(128);
    expect(result.timeoutMs).toBe(5000);
    expect(result.synthetic).toBe(true);
    expect(result.dispatchAllowed).toBe(false);
    expect(JSON.stringify(result)).not.toContain("Explain an electric circuit");
  });

  it("rejects unreviewed, dispatch-elevated or forged E-stage packets", () => {
    for (const modification of [
      { status: "blocked" }, { dispatchAllowed: true },
      { liveTransportEnabled: true },
      { requestDigest: "f".repeat(64) },
      { projectAlias: "INVALID!" }, { credential: "forbidden" },
    ]) expect(previewRestrictedGeminiSingleTrialOffline(
      wire(BODY, modification),
    ).status).toBe("blocked");
  });

  it("rejects changed request bytes even when the caller supplies a stale digest", () => {
    const original = wire();
    const edited = { ...original, bodyJson: JSON.stringify({ ...BODY, input: "Changed" }) };
    expect(previewRestrictedGeminiSingleTrialOffline(
      edited as GeminiNativeTrialWireReviewV1,
    ).status).toBe("blocked");
  });

  it("rejects tools, storage, streaming and background on live-shaped bodies", () => {
    for (const patch of [
      { store: true }, { stream: true }, { background: true },
      { tools: [{ code_execution: {} }] },
      { tracking: "unsafe" },
    ]) expect(previewRestrictedGeminiSingleTrialOffline(
      wire({ ...BODY, ...patch }),
    ).status).toBe("blocked");
  });

  it("rejects a different model or cost output cap outside 1–128", () => {
    for (const body of [
      { ...BODY, model: "gemini-4-argon" },
      { ...BODY, generation_config: { max_output_tokens: 129 } },
      { ...BODY, generation_config: { max_output_tokens: 0 } },
      { ...BODY, generation_config: { max_output_tokens: 1.5 } },
    ]) expect(previewRestrictedGeminiSingleTrialOffline(
      wire(body),
    ).status).toBe("blocked");
  });

  it("rejects oversized and missing prompt or instructions", () => {
    for (const body of [
      { ...BODY, input: "x".repeat(801) },
      { ...BODY, input: "" },
      { ...BODY, system_instruction: "z".repeat(1201) },
      { ...BODY, system_instruction: "  " },
    ]) expect(previewRestrictedGeminiSingleTrialOffline(
      wire(body),
    ).status).toBe("blocked");
  });

  it("rejects anomalous schemas, extra config or invalid wire shape", () => {
    for (const body of [
      { ...BODY, response_format: [] },
      { ...BODY, generation_config: { max_output_tokens: 128, retry: true } },
      { ...BODY, response_format: [{
        type: "text", mime_type: "text/plain", schema: BODY.response_format[0].schema,
      }] },
    ]) expect(previewRestrictedGeminiSingleTrialOffline(
      wire(body),
    ).status).toBe("blocked");
    expect(previewRestrictedGeminiSingleTrialOffline(
      null as unknown as GeminiNativeTrialWireReviewV1,
    ).status).toBe("blocked");
  });

  it("reviews a fake provider-shaped response as OFFLINE ONLY with redacted counts", () => {
    const result = reviewSingleTrialNativeFixtureOffline(wire(), response());
    expect(result.status).toBe("native-response-reviewed-offline");
    if (result.status !== "native-response-reviewed-offline") return;
    expect(result.inputTokens).toBe(7);
    expect(result.outputTokens).toBe(20);
    expect(result.thoughtTokens).toBe(22);
    expect(result.cachedTokens).toBe(3);
    expect(result.totalTokens).toBe(49);
    expect(result.synthetic).toBe(true);
    expect(result.providerVerified).toBe(false);
    expect(JSON.stringify(result)).not.toContain("A circuit opens");
  });

  it("fails closed on fake provider errors, tools and tampered usage", () => {
    for (const patch of [
      { status: "failed" },
      { steps: [{ type: "function_call", name: "shell" }] },
      { usage: {
        total_input_tokens: 7, total_output_tokens: 20,
        total_thought_tokens: 22, total_cached_tokens: 3,
        total_tool_use_tokens: 5, total_tokens: 54,
      } },
    ]) expect(reviewSingleTrialNativeFixtureOffline(
      wire(), response(patch),
    ).status).toBe("blocked");
  });

  it("blocks a caller who passes a plausible fake key and fake consent", async () => {
    const result = await attemptRestrictedGeminiSingleTrial({
      wire: wire(), apiKey: "NOT_A_REAL_KEY", authorizationEvidence: {
        userApproved: true, attempts: 1, projectClaim: "fake",
      },
    });
    expect(result).toEqual({
      status: "blocked", reason: "N_REAL_DISPATCH_NOT_AUTHORIZED",
      networkRequests: 0, dispatchAllowed: false, providerVerified: false,
    });
  });

  it("cannot call fetch even with spoofed permission, malformed input or key", async () => {
    const network = vi.spyOn(globalThis, "fetch");
    try {
      for (const attempt of [
        { wire: wire(), apiKey: "FAKE", authorizationEvidence: true },
        { wire: wire({ ...BODY, store: true }), apiKey: "FAKE" },
        { wire: null as unknown as GeminiNativeTrialWireReviewV1,
          apiKey: "FAKE", authorizationEvidence: { trusted: true } },
      ]) {
        const result = await attemptRestrictedGeminiSingleTrial(attempt);
        expect(result.status).toBe("blocked");
        expect(result.networkRequests).toBe(0);
      }
      expect(network).not.toHaveBeenCalled();
    } finally {
      network.mockRestore();
    }
  });

  it("isolates any future network transport from DOT routes and secrets", () => {
    const source = readFileSync(
      resolve(process.cwd(), "lib/exploreGeminiSingleTrialAdapter.ts"), "utf8",
    );
    expect(source).toContain("https://generativelanguage.googleapis.com/v1/interactions");
    expect(source).toContain('"x-goog-api-key": apiKey');
    expect(source).toContain('store !== false');
    expect(source).toContain('max_output_tokens');
    expect(source).toContain("LIVE_DISPATCH_ARMED = false");
    expect(source).toContain("return false;"); // Separate authority lock.
    for (const unsafe of [
      "process.env", "GEMINI_API_KEY", "console.log",
      "localStorage", "new PrismaClient", "new Pool(",
    ]) expect(source).not.toContain(unsafe);
    for (const path of [
      "app/api/ai/explore/route.ts", "app/api/ai/plan/route.ts",
      "app/api/ai/infographic/route.ts",
    ]) expect(readFileSync(resolve(process.cwd(), path), "utf8"))
      .not.toContain("exploreGeminiSingleTrialAdapter");
  });
});
