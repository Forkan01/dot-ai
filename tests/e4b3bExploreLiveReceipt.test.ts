import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";
import type { ExploreAiMockProviderPayloadV1 } from "@/lib/exploreAiProviderGateway";
import {
  createExploreAiLiveTrialGate,
  type ExploreAiLiveTrialDispatchResultV1,
  type ExploreAiLiveTrialDependenciesV1,
} from "@/lib/exploreAiLiveTrialGate";

const API = "http://127.0.0.1:3000/api/ai/explore/live";
const ORIGIN = "http://127.0.0.1:3000";
const FAKE_KEY = "offline-fake-key-never-usable";
const REQUEST = {
  mode: "explain-object",
  prompt: "Explain the switch in this circuit.",
  lessonId: "circuit-components",
  objectId: "switch",
  consentToExternalTransmission: true,
  confirmOneBillableCall: true,
};
const POLICY = {
  maxInputTokens: 2048,
  maxOutputTokens: 256,
  maxCostMicroUsd: 10000,
  inputPriceMicroUsdPerMillion: 100000,
  outputPriceMicroUsdPerMillion: 500000,
  timeoutMs: 1000,
};
function proposal() {
  return {
    format: "dot-explore-ai-proposal" as const, version: 1 as const,
    kind: "explain-object" as const, evidenceStatus: "unverified" as const,
    summary: "Switch explanation for teacher review",
    lessonId: "circuit-components", objectId: "switch",
    explanation: "A switch can interrupt the conductive circuit.",
    question: "What changes when a switch is open?",
  };
}
function responseEnvelope(output: unknown = proposal()) {
  return {
    status: "completed",
    output: [{
      type: "message", role: "assistant", status: "completed",
      content: [{ type: "output_text", text: JSON.stringify(output) }],
    }],
  };
}
function result(
  response: unknown = responseEnvelope(),
  usage: unknown = { model: "offline-test-model", inputTokens: 100, outputTokens: 20 }
): ExploreAiLiveTrialDispatchResultV1 {
  return { response, usage: usage as ExploreAiLiveTrialDispatchResultV1["usage"] };
}
function request(body: unknown = REQUEST): Request {
  return new Request(API, {
    method: "POST",
    headers: { Origin: ORIGIN, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
function setup(overrides: Partial<ExploreAiLiveTrialDependenciesV1> = {}) {
  const dispatch = vi.fn(async (
    payload: ExploreAiMockProviderPayloadV1, signal: AbortSignal
  ): Promise<ExploreAiLiveTrialDispatchResultV1> => {
    void payload;
    void signal;
    return result();
  });
  const countInputTokens = vi.fn((payload: ExploreAiMockProviderPayloadV1) => {
    void payload;
    return 100;
  });
  const dependencies: ExploreAiLiveTrialDependenciesV1 = {
    enabled: true,
    isDevelopment: true,
    authorizedForOneCall: true,
    providerHardLimitConfirmed: true,
    apiKey: FAKE_KEY,
    model: "offline-test-model",
    policy: POLICY,
    resolveLesson: getExploreLessonFixture,
    countInputTokens,
    dispatch,
    ...overrides,
  };
  return { gate: createExploreAiLiveTrialGate(dependencies), dispatch, countInputTokens };
}
const source = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

describe("E4-B3B RED — human-reviewed outputs and private simulated usage receipt", () => {
  it("returns a validated existing switch explanation from injected fake dispatch", async () => {
    const s = setup();
    const response = await s.gate.handle(request());
    expect(response.status).toBe(200);
    const body = await response.json() as Record<string, unknown>;
    expect(body.proposal).toEqual(proposal());
    expect(s.dispatch).toHaveBeenCalledOnce();
  });
  it("returns only the three accepted E4-A review fields to the caller", async () => {
    const s = setup();
    const body = await (await s.gate.handle(request())).json() as Record<string, unknown>;
    expect(Object.keys(body).sort()).toEqual(["proposal", "requiresApproval", "warning"]);
    expect(body.requiresApproval).toBe(true);
  });
  it("keeps unverified disclaimer and explicit human review warning", async () => {
    const s = setup();
    const body = await (await s.gate.handle(request())).json() as {
      proposal: ReturnType<typeof proposal>; warning: string;
    };
    expect(body.proposal.evidenceStatus).toBe("unverified");
    expect(body.warning.toLowerCase()).toContain("unverified");
    expect(body.warning.toLowerCase()).toContain("review");
  });
  it("passes exactly an E4-B1 accepted two-role structured schema payload to fake dispatch", async () => {
    const s = setup();
    await s.gate.handle(request());
    const passed = s.dispatch.mock.calls[0][0];
    expect(passed.model).toBe("mock-explore-v1");
    expect(passed.input.map(message => message.role)).toEqual(["system", "user"]);
    expect(passed.input[1].content).toContain(REQUEST.prompt);
    expect(passed.text.format.name).toBe("dot_explore_explain_v1");
    expect(passed.text.format.strict).toBe(true);
    expect(passed.tools).toEqual([]);
    expect(passed.store).toBe(false);
  });
  it("does not transmit scene dot allocations, editor commands, keys or private files", async () => {
    const s = setup();
    await s.gate.handle(request());
    const transmitted = JSON.stringify(s.dispatch.mock.calls[0][0]);
    for (const forbidden of [
      '"dotCounts"', '"nextDotId"', '"script"', '"commands"',
      FAKE_KEY, '"apiKey"', '"groups"',
    ]) expect(transmitted).not.toContain(forbidden);
  });
  it("never changes the server-owned circuit lesson while reviewing a proposal", async () => {
    const initial = JSON.stringify(getExploreLessonFixture("circuit-components"));
    await setup().gate.handle(request());
    expect(JSON.stringify(getExploreLessonFixture("circuit-components"))).toBe(initial);
  });
  it("exposes only a detached private accepted receipt after simulated success", async () => {
    const s = setup();
    await s.gate.handle(request());
    const receipt = s.gate.readPrivateReceipt();
    expect(receipt).toEqual({
      status: "accepted", model: "offline-test-model",
      inputTokens: 100, outputTokens: 20, estimatedCostMicroUsd: 20,
    });
  });
  it("calculates integer micro-USD rather than estimating cost from displayed text length", async () => {
    const s = setup();
    await s.gate.handle(request());
    const receipt = s.gate.readPrivateReceipt();
    expect(receipt?.estimatedCostMicroUsd).toBe(20);
    expect(Number.isSafeInteger(receipt?.estimatedCostMicroUsd)).toBe(true);
  });
  it("does not place provider token usage, credentials or model receipts into HTTP body", async () => {
    const s = setup();
    const body = await (await s.gate.handle(request())).text();
    for (const forbidden of [
      FAKE_KEY, '"usage"', '"inputTokens"', '"outputTokens"',
      '"estimatedCostMicroUsd"', '"model"', '"apiKey"',
    ]) expect(body).not.toContain(forbidden);
  });
  it("does not echo client prompt or raw provider metadata in a successful preview", async () => {
    const s = setup();
    const body = await (await s.gate.handle(request())).text();
    expect(body).not.toContain(REQUEST.prompt);
    expect(body).not.toContain('"output_text"');
    expect(body).not.toContain('"tools"');
  });
  it("returns no private receipt before dispatch or when the trial is disabled", async () => {
    const s = setup({ enabled: false });
    expect(s.gate.readPrivateReceipt()).toBeNull();
    expect((await s.gate.handle(request())).status).toBe(403);
    expect(s.gate.readPrivateReceipt()).toBeNull();
  });
  it("never calls real global fetch when processing fake trial success", async () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      const s = setup();
      expect((await s.gate.handle(request())).status).toBe(200);
      expect(s.dispatch).toHaveBeenCalledTimes(1);
      expect(spy).not.toHaveBeenCalled();
    } finally { spy.mockRestore(); }
  });
});

describe("E4-B3B RED — consumed one-shot, malformed provider usage and no retry", () => {
  it("rejects missing provider usage and keeps the one-shot consumed", async () => {
    const fake = vi.fn(async (): Promise<ExploreAiLiveTrialDispatchResultV1> => ({
      response: responseEnvelope(), usage: undefined as never,
    }));
    const s = setup({ dispatch: fake });
    expect((await s.gate.handle(request())).status).toBe(502);
    expect((await s.gate.handle(request())).status).toBe(409);
    expect(fake).toHaveBeenCalledTimes(1);
  });
  it("rejects invalid, fractional, negative or excessive output usage", async () => {
    const invalid: unknown[] = [
      { model: "offline-test-model", inputTokens: 100, outputTokens: -1 },
      { model: "offline-test-model", inputTokens: 100, outputTokens: 256.5 },
      { model: "offline-test-model", inputTokens: 100, outputTokens: 257 },
      { model: "offline-test-model", inputTokens: NaN, outputTokens: 20 },
      { model: "offline-test-model", inputTokens: 0, outputTokens: 20 },
    ];
    for (const usage of invalid) {
      const s = setup({ dispatch: async () => result(responseEnvelope(), usage) });
      expect((await s.gate.handle(request())).status).toBe(502);
    }
  });
  it("rejects model identity mismatch even when usage tokens are otherwise valid", async () => {
    const s = setup({ dispatch: async () => result(responseEnvelope(), {
      model: "not-approved", inputTokens: 100, outputTokens: 20,
    }) });
    expect((await s.gate.handle(request())).status).toBe(502);
  });
  it("rejects reported input usage greater than the server's pre-call token ceiling", async () => {
    const s = setup({ dispatch: async () => result(responseEnvelope(), {
      model: "offline-test-model", inputTokens: 2049, outputTokens: 10,
    }) });
    expect((await s.gate.handle(request())).status).toBe(502);
  });
  it("rejects actual simulated usage above the server's pre-approved cost cap", async () => {
    const fake = vi.fn(async (): Promise<ExploreAiLiveTrialDispatchResultV1> =>
      result(responseEnvelope(), {
        model: "offline-test-model", inputTokens: 2048, outputTokens: 256,
      }));
    const s = setup({
      policy: { ...POLICY, maxCostMicroUsd: 150 },
      dispatch: fake,
    });
    // 100 preflight input tokens + 256 max output fit within 150 micro-USD,
    // while reported 2048 input + 256 output must fail closed after dispatch.
    expect((await s.gate.handle(request())).status).toBe(502);
    expect(fake).toHaveBeenCalledTimes(1);
  });
  it("rejects an incomplete fake provider envelope without an unverified preview", async () => {
    const s = setup({ dispatch: async () => result({ status: "incomplete", output: [] }) });
    const response = await s.gate.handle(request());
    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain('"proposal"');
  });
  it("rejects a fake provider claim that educational content is verified", async () => {
    const s = setup({ dispatch: async () =>
      result(responseEnvelope({ ...proposal(), evidenceStatus: "verified" })) });
    expect((await s.gate.handle(request())).status).toBe(502);
  });
  it("rejects a fake explanation for a different circuit object", async () => {
    const s = setup({ dispatch: async () =>
      result(responseEnvelope({ ...proposal(), objectId: "battery" })) });
    expect((await s.gate.handle(request())).status).toBe(502);
  });
  it("rejects fake tool outputs, multiple content parts and failed messages", async () => {
    const sourceResponse = responseEnvelope();
    const invalid = [
      { status: "completed", output: [{ type: "function_call",
        name: "delete_scene", arguments: "{}" }] },
      { ...sourceResponse, output: [...sourceResponse.output, ...sourceResponse.output] },
      { status: "completed", output: [{
        type: "message", role: "assistant", status: "completed",
        content: [
          { type: "output_text", text: JSON.stringify(proposal()) },
          { type: "output_text", text: "{}" },
        ],
      }] },
    ];
    for (const response of invalid) {
      const s = setup({ dispatch: async () => result(response) });
      expect((await s.gate.handle(request())).status).toBe(502);
    }
  });
  it("never reflects a failed injected dispatch message or fake credential into the response", async () => {
    const s = setup({
      dispatch: async () => {
        throw new Error("FAKE_PRIVATE_UPSTREAM_FAILURE " + FAKE_KEY);
      },
    });
    const response = await s.gate.handle(request());
    expect(response.status).toBe(502);
    const body = await response.text();
    expect(body).not.toContain(FAKE_KEY);
    expect(body).not.toContain("FAKE_PRIVATE_UPSTREAM_FAILURE");
  });
  it("never retries or restores the permit after a fake network rejection", async () => {
    const fake = vi.fn(async (): Promise<ExploreAiLiveTrialDispatchResultV1> => {
      throw new Error("simulated offline HTTP failure");
    });
    const s = setup({ dispatch: fake });
    expect((await s.gate.handle(request())).status).toBe(502);
    expect((await s.gate.handle(request())).status).toBe(409);
    expect(fake).toHaveBeenCalledTimes(1);
  });
  it("cancels a hanging fake transport when the explicit server timeout expires", async () => {
    const hanging = vi.fn((payload: ExploreAiMockProviderPayloadV1, signal: AbortSignal) => {
      void payload;
      return new Promise<ExploreAiLiveTrialDispatchResultV1>((done, reject) => {
        void done;
        signal.addEventListener("abort", () => reject(new Error("fake timeout")), { once: true });
      });
    });
    const s = setup({
      dispatch: hanging,
      policy: { ...POLICY, timeoutMs: 20 },
    });
    expect((await s.gate.handle(request())).status).toBe(502);
    expect(hanging).toHaveBeenCalledTimes(1);
  });
  it("records only sanitized private rejection after simulated upstream failure", async () => {
    const s = setup({ dispatch: async () => {
      throw new Error("private upstream message");
    } });
    await s.gate.handle(request());
    const receipt = s.gate.readPrivateReceipt();
    expect(receipt?.status).toBe("rejected");
    const serialized = JSON.stringify(receipt);
    expect(serialized).not.toContain(FAKE_KEY);
    expect(serialized).not.toContain(REQUEST.prompt);
    expect(serialized).not.toContain("private upstream message");
  });
  it("exposes no global network fallback, real credential lookup or UI imports", () => {
    const file = source("lib/exploreAiLiveTrialGate.ts");
    for (const forbidden of [
      "globalThis.fetch", "process.env", "OPENAI_API_KEY",
      '"use client"', "window.", "localStorage",
      "createExploreOpenAiTransport(", "fetch(",
    ]) expect(file).not.toContain(forbidden);
    for (const path of [
      "app/api/ai/explore/route.ts",
      "lib/exploreOpenAiTransport.ts",
      "lib/exploreAiMockHttp.ts",
      "app/infographic/page.tsx",
      "app/studio/page.tsx",
    ]) expect(source(path)).not.toContain("exploreAiLiveTrialGate");
  });
});
