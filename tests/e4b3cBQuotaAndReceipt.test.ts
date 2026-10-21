import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";
import type { ExploreAiMockProviderPayloadV1 } from "@/lib/exploreAiProviderGateway";
import {
  createExploreGeminiLocalAdmission,
  type ExploreGeminiLocalAdmissionOptionsV1,
  type ExploreGeminiLocalDispatchResultV1,
  type ExploreGeminiLocalUsageV1,
} from "@/lib/exploreGeminiLocalAdmission";

const URL = "http://127.0.0.1:3000/api/ai/explore/gemini-trial";
const ORIGIN = "http://127.0.0.1:3000";
const CONSENT = {
  mode: "explain-object",
  prompt: "Explain the switch in this circuit.",
  lessonId: "circuit-components",
  objectId: "switch",
  consentToExternalTransmission: true,
  confirmOneRequest: true,
};
const POLICY = {
  maxInputTokens: 2048,
  maxOutputTokens: 256,
  maxRequestBytes: 4096,
  timeoutMs: 1000,
};
const QUOTA = {
  tier: "free" as const,
  requestsPerMinuteRemaining: 1,
  requestsPerDayRemaining: 1,
  inputTokensPerMinuteRemaining: 1000,
};
function explanation() {
  return {
    format: "dot-explore-ai-proposal" as const, version: 1 as const,
    kind: "explain-object" as const, evidenceStatus: "unverified" as const,
    summary: "An unverified switch explanation",
    lessonId: "circuit-components", objectId: "switch",
    explanation: "A switch opens and closes a conductive path.",
    question: "What happens when the switch opens?",
  };
}
function fakeEnvelope(candidate: unknown = explanation()) {
  return {
    status: "completed",
    output: [{
      type: "message", role: "assistant", status: "completed",
      content: [{ type: "output_text", text: JSON.stringify(candidate) }],
    }],
  };
}
function fakeResult(...args: [response?: unknown, usage?: unknown]): ExploreGeminiLocalDispatchResultV1 {
  const response = args[0] === undefined ? fakeEnvelope() : args[0];
  // Preserve an explicitly passed undefined as missing provider usage.
  // A default parameter would silently replace it with valid synthetic usage.
  const usage = args.length < 2
    ? { model: "gemini-3.8-flash", inputTokens: 100, outputTokens: 32 }
    : args[1];
  return { response, usage: usage as ExploreGeminiLocalUsageV1 };
}
function makeRequest(): Request {
  return new Request(URL, {
    method: "POST",
    headers: { Origin: ORIGIN, "Content-Type": "application/json" },
    body: JSON.stringify(CONSENT),
  });
}
function setup(overrides: Partial<ExploreGeminiLocalAdmissionOptionsV1> = {}) {
  const dispatch = vi.fn(async (
    payload: ExploreAiMockProviderPayloadV1,
    signal: AbortSignal,
    allowedOutputTokens: number,
  ): Promise<ExploreGeminiLocalDispatchResultV1> => {
    void payload;
    void signal;
    void allowedOutputTokens;
    return fakeResult();
  });
  const countInputTokens = vi.fn((payload: ExploreAiMockProviderPayloadV1) => {
    void payload;
    return 100;
  });
  const opts: ExploreGeminiLocalAdmissionOptionsV1 = {
    enabled: true, isDevelopment: true, serverAuthorizedOneCall: true,
    userReviewedOutboundContext: true, model: "gemini-3.8-flash",
    quota: QUOTA, policy: POLICY,
    resolveLesson: getExploreLessonFixture,
    countInputTokens, dispatch,
    ...overrides,
  };
  return { gate: createExploreGeminiLocalAdmission(opts), dispatch, countInputTokens };
}
const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

describe("E4-B3C-B RED — strictly simulated per-project Gemini quotas and token limits", () => {
  it("rejects missing quota snapshot before simulated dispatch", async () => {
    const s = setup({ quota: undefined });
    expect((await s.gate.handle(makeRequest())).status).toBe(503);
    expect(s.dispatch).not.toHaveBeenCalled();
  });
  it("rejects exhausted requests-per-minute quota without touching dispatch", async () => {
    const s = setup({ quota: { ...QUOTA, requestsPerMinuteRemaining: 0 } });
    expect((await s.gate.handle(makeRequest())).status).toBe(429);
    expect(s.dispatch).not.toHaveBeenCalled();
  });
  it("rejects exhausted requests-per-day quota without touching dispatch", async () => {
    const s = setup({ quota: { ...QUOTA, requestsPerDayRemaining: 0 } });
    expect((await s.gate.handle(makeRequest())).status).toBe(429);
    expect(s.dispatch).not.toHaveBeenCalled();
  });
  it("rejects trusted input token count larger than simulated remaining TPM", async () => {
    const s = setup({ quota: { ...QUOTA, inputTokensPerMinuteRemaining: 99 } });
    expect((await s.gate.handle(makeRequest())).status).toBe(429);
    expect(s.dispatch).not.toHaveBeenCalled();
  });
  it("does not accept paid-tier quota flags for a claimed free-only trial", async () => {
    const s = setup({ quota: { ...QUOTA, tier: "paid" as never } });
    expect((await s.gate.handle(makeRequest())).status).toBe(503);
    expect(s.dispatch).not.toHaveBeenCalled();
  });
  it("rejects negative, fractional, nonfinite and missing quota counters", async () => {
    const invalid = [NaN, -1, 0.5, Infinity, undefined];
    for (const value of invalid) {
      const s = setup({
        quota: { ...QUOTA, requestsPerMinuteRemaining: value as number },
      });
      expect((await s.gate.handle(makeRequest())).status).toBe(503);
      expect(s.dispatch).not.toHaveBeenCalled();
    }
  });
  it("requires valid offline server-owned model and dependency callbacks", async () => {
    const invalid: Partial<ExploreGeminiLocalAdmissionOptionsV1>[] = [
      { model: "gemini-unknown" },
      { resolveLesson: undefined },
      { countInputTokens: undefined },
      { dispatch: undefined },
      { policy: undefined },
    ];
    for (const override of invalid) {
      const s = setup(override);
      expect((await s.gate.handle(makeRequest())).status).toBe(503);
      expect(s.dispatch).not.toHaveBeenCalled();
    }
  });
  it("rejects policy with noninteger, excessive or missing output/input/byte caps", async () => {
    const invalid = [
      { maxInputTokens: 2049 }, { maxOutputTokens: 257 },
      { maxRequestBytes: 4097 }, { maxInputTokens: -1 },
      { maxOutputTokens: 0 }, { timeoutMs: 20001 },
      { timeoutMs: NaN }, { maxRequestBytes: 10.1 },
    ];
    for (const p of invalid) {
      const s = setup({ policy: { ...POLICY, ...p } });
      expect((await s.gate.handle(makeRequest())).status).toBe(503);
      expect(s.dispatch).not.toHaveBeenCalled();
    }
  });
  it("rejects measured input tokens greater than configured maximum", async () => {
    const s = setup({ countInputTokens: () => 2049 });
    expect((await s.gate.handle(makeRequest())).status).toBe(413);
    expect(s.dispatch).not.toHaveBeenCalled();
  });
  it("rejects zero, missing, fractional and nonfinite input token estimates", async () => {
    for (const count of [0, NaN, -1, 12.1, Infinity]) {
      const s = setup({ countInputTokens: () => count });
      expect((await s.gate.handle(makeRequest())).status).toBe(400);
      expect(s.dispatch).not.toHaveBeenCalled();
    }
  });
  it("passes a bounded native-output *simulation* limit into the fake callback", async () => {
    const s = setup();
    expect((await s.gate.handle(makeRequest())).status).toBe(200);
    expect(s.dispatch).toHaveBeenCalledTimes(1);
    expect(s.dispatch.mock.calls[0][2]).toBe(256);
  });
  it("never assumes fake quota counters prove Google AI Studio availability", () => {
    const source = read("lib/exploreGeminiLocalAdmission.ts");
    expect(source).not.toContain("GEMINI_API_KEY");
    expect(source).not.toContain("process.env");
    expect(source).not.toContain("fetch(");
    expect(source).not.toContain("createExploreGeminiTransport(");
  });
});

describe("E4-B3C-B RED — approved DOT preview, private accounting and one-call failure", () => {
  it("returns exactly a human-reviewed unverified switch explanation", async () => {
    const s = setup();
    const response = await s.gate.handle(makeRequest());
    expect(response.status).toBe(200);
    const body = await response.json() as Record<string, unknown>;
    expect(Object.keys(body).sort()).toEqual(["proposal", "requiresApproval", "warning"]);
    expect(body.proposal).toEqual(explanation());
    expect(body.requiresApproval).toBe(true);
    expect(String(body.warning).toLowerCase()).toContain("unverified");
  });
  it("sends the canonical DOT two-role schema request, not raw particles", async () => {
    const s = setup();
    await s.gate.handle(makeRequest());
    const payload = s.dispatch.mock.calls[0][0];
    expect(payload.model).toBe("mock-explore-v1");
    expect(payload.input.map(m => m.role)).toEqual(["system", "user"]);
    expect(payload.input[1].content).toContain(CONSENT.prompt);
    expect(payload.text.format.name).toBe("dot_explore_explain_v1");
    expect(payload.text.format.strict).toBe(true);
    expect(payload.tools).toEqual([]);
    expect(payload.store).toBe(false);
    const serialized = JSON.stringify(payload);
    for (const forbidden of ['"dotCounts"', '"nextDotId"', '"commands"', '"script"']) {
      expect(serialized).not.toContain(forbidden);
    }
  });
  it("retains only synthetic usage in private sanitized receipt", async () => {
    const s = setup();
    await s.gate.handle(makeRequest());
    expect(s.gate.readPrivateReceipt()).toEqual({
      status: "accepted", model: "gemini-3.8-flash",
      inputTokens: 100, outputTokens: 32, quotaChecked: true,
    });
  });
  it("does not expose private model/usage/quota metadata in the HTTP response", async () => {
    const s = setup();
    const response = await s.gate.handle(makeRequest());
    const text = await response.text();
    for (const secret of [
      '"usage"', '"quota"', '"model"', '"inputTokens"', '"outputTokens"',
      '"quotaChecked"', "gemini-3.8-flash",
    ]) expect(text).not.toContain(secret);
  });
  it("keeps private receipt null when disabled or denied before admission", async () => {
    const s = setup({ enabled: false });
    expect(s.gate.readPrivateReceipt()).toBeNull();
    expect((await s.gate.handle(makeRequest())).status).toBe(403);
    expect(s.gate.readPrivateReceipt()).toBeNull();
  });
  it("rejects missing or malformed simulated provider usage, never guessing zeros", async () => {
    const invalid: unknown[] = [
      undefined, null, {},
      { model: "gemini-3.8-flash", inputTokens: NaN, outputTokens: 20 },
      { model: "gemini-3.8-flash", inputTokens: 100, outputTokens: -1 },
      { model: "gemini-3.8-flash", inputTokens: 100, outputTokens: 1.5 },
      { model: "gemini-3.8-flash", inputTokens: 100, outputTokens: 257 },
    ];
    for (const [caseIndex, usage] of invalid.entries()) {
      const s = setup({ dispatch: async () => fakeResult(fakeEnvelope(), usage) });
      const result = await s.gate.handle(makeRequest());
      console.log("Simulated invalid usage case", caseIndex, usage, "HTTP status:", result.status);
      expect(result.status).toBe(502);
      const receipt = s.gate.readPrivateReceipt();
      expect(receipt?.status).toBe("rejected");
      expect(receipt?.inputTokens).toBeNull();
    }
  });
  it("rejects fake reported input tokens beyond the actual preflight limit", async () => {
    const s = setup({ dispatch: async () => fakeResult(fakeEnvelope(), {
      model: "gemini-3.8-flash", inputTokens: 2049, outputTokens: 10,
    }) });
    expect((await s.gate.handle(makeRequest())).status).toBe(502);
  });
  it("rejects usage that reports a different simulated model", async () => {
    const s = setup({ dispatch: async () => fakeResult(fakeEnvelope(), {
      model: "not-allowed", inputTokens: 100, outputTokens: 20,
    }) });
    expect((await s.gate.handle(makeRequest())).status).toBe(502);
  });
  it("rejects wrong object and fabricated verified educational status", async () => {
    for (const p of [
      { ...explanation(), objectId: "battery" },
      { ...explanation(), evidenceStatus: "verified" },
    ]) {
      const s = setup({ dispatch: async () => fakeResult(fakeEnvelope(p)) });
      expect((await s.gate.handle(makeRequest())).status).toBe(502);
    }
  });
  it("rejects incomplete, tool and duplicate assistant output envelopes", async () => {
    for (const envelope of [
      { status: "incomplete", output: [] },
      { status: "completed", output: [{ type: "function_call", name: "run_code" }] },
      { status: "completed", output: [
        fakeEnvelope().output[0], fakeEnvelope().output[0],
      ] },
    ]) {
      const s = setup({ dispatch: async () => fakeResult(envelope) });
      expect((await s.gate.handle(makeRequest())).status).toBe(502);
    }
  });
  it("does not reflect simulated dispatcher errors or sensitive details", async () => {
    const s = setup({ dispatch: async () => {
      throw new Error("SIMULATED_PRIVATE_QUOTA_ACCOUNT_DETAILS");
    } });
    const response = await s.gate.handle(makeRequest());
    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain("SIMULATED_PRIVATE_QUOTA_ACCOUNT_DETAILS");
    expect(s.gate.readPrivateReceipt()?.status).toBe("rejected");
  });
  it("does not automatically retry a failed fake request or reopen admission", async () => {
    const dispatch = vi.fn(async (): Promise<ExploreGeminiLocalDispatchResultV1> => {
      throw new Error("fake 429 resource exhausted");
    });
    const s = setup({ dispatch });
    expect((await s.gate.handle(makeRequest())).status).toBe(502);
    expect((await s.gate.handle(makeRequest())).status).toBe(409);
    expect(dispatch).toHaveBeenCalledOnce();
  });
  it("passes a finite abort signal to hanging injected fake dispatch", async () => {
    const fake = vi.fn((
      _payload: ExploreAiMockProviderPayloadV1, signal: AbortSignal,
    ) => new Promise<ExploreGeminiLocalDispatchResultV1>((_resolve, reject) => {
      signal.addEventListener("abort", () => reject(new Error("fake timeout")), { once: true });
    }));
    const s = setup({ dispatch: fake, policy: { ...POLICY, timeoutMs: 20 } });
    expect((await s.gate.handle(makeRequest())).status).toBe(502);
    expect(fake).toHaveBeenCalledOnce();
  });
  it("never invokes global fetch when injected fake provider succeeds", async () => {
    const networkSpy = vi.spyOn(globalThis, "fetch");
    try {
      const s = setup();
      expect((await s.gate.handle(makeRequest())).status).toBe(200);
      expect(s.dispatch).toHaveBeenCalledOnce();
      expect(networkSpy).not.toHaveBeenCalled();
    } finally { networkSpy.mockRestore(); }
  });
  it("does not read env, attach any provider SDK or expose a live Next.js route", () => {
    const adapterSource = read("lib/exploreGeminiLocalAdmission.ts");
    for (const forbidden of [
      "process.env", "globalThis.fetch", "GEMINI_API_KEY", "OPENAI_API_KEY",
      '"use client"', "createExploreGeminiTransport(", "localStorage",
    ]) expect(adapterSource).not.toContain(forbidden);
    for (const path of [
      "app/api/ai/explore/route.ts", "lib/exploreGeminiTransport.ts",
      "lib/exploreAiLiveTrialGate.ts", "app/infographic/page.tsx",
      "app/studio/page.tsx",
    ]) expect(read(path)).not.toContain("exploreGeminiLocalAdmission");
  });
});
