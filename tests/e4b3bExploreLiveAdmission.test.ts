import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";
import {
  createExploreAiLiveTrialGate,
  type ExploreAiLiveTrialDependenciesV1,
  type ExploreAiLiveTrialDispatchResultV1,
} from "@/lib/exploreAiLiveTrialGate";
import type { ExploreAiMockProviderPayloadV1 } from "@/lib/exploreAiProviderGateway";

const URL = "http://127.0.0.1:3000/api/ai/explore/live";
const ORIGIN = "http://127.0.0.1:3000";
const FAKE_KEY = "offline-placeholder-credential-not-real";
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

function fakeResult(): ExploreAiLiveTrialDispatchResultV1 {
  return {
    response: {
      status: "completed",
      output: [{ type: "message", role: "assistant", status: "completed", content: [{
        type: "output_text",
        text: JSON.stringify({
          format: "dot-explore-ai-proposal", version: 1, kind: "explain-object",
          summary: "Suggested circuit switch explanation",
          evidenceStatus: "unverified",
          lessonId: "circuit-components", objectId: "switch",
          explanation: "An open switch interrupts the current path.",
          question: "What happens when the switch is opened?",
        }),
      }] }],
    },
    usage: { model: "offline-test-model", inputTokens: 100, outputTokens: 20 },
  };
}
type RequestOptions = {
  url?: string;
  origin?: string | null;
  method?: string;
  contentType?: string | null;
  extraHeaders?: Record<string, string>;
};
function makeRequest(body: unknown = REQUEST, opts: RequestOptions = {}): Request {
  const url = opts.url ?? URL;
  const method = opts.method ?? "POST";
  const headers = new Headers(opts.extraHeaders);
  if (opts.origin !== null) headers.set("Origin", opts.origin ?? ORIGIN);
  if (opts.contentType !== null) {
    headers.set("Content-Type", opts.contentType ?? "application/json");
  }
  return new Request(url, {
    method,
    headers,
    ...(["GET", "HEAD"].includes(method) ? {} : {
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  });
}
function setup(overrides: Partial<ExploreAiLiveTrialDependenciesV1> = {}) {
  const dispatch = vi.fn(async (
    payload: ExploreAiMockProviderPayloadV1, signal: AbortSignal
  ): Promise<ExploreAiLiveTrialDispatchResultV1> => {
    void payload;
    void signal;
    return fakeResult();
  });
  const countInputTokens = vi.fn((payload: ExploreAiMockProviderPayloadV1) => {
    void payload;
    return 100;
  });
  const resolveLesson = vi.fn((id: string) => getExploreLessonFixture(id));
  const dependencies: ExploreAiLiveTrialDependenciesV1 = {
    enabled: true,
    isDevelopment: true,
    authorizedForOneCall: true,
    providerHardLimitConfirmed: true,
    apiKey: FAKE_KEY,
    model: "offline-test-model",
    policy: POLICY,
    resolveLesson,
    countInputTokens,
    dispatch,
    ...overrides,
  };
  return {
    gate: createExploreAiLiveTrialGate(dependencies),
    dispatch,
    countInputTokens,
    resolveLesson,
  };
}
const source = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

describe("E4-B3B RED — disabled local manual trial and HTTP access security", () => {
  it("returns fail-closed 403 with no fake calls when disabled", async () => {
    const s = setup({ enabled: false });
    const result = await s.gate.handle(makeRequest());
    expect(result.status).toBe(403);
    expect(s.dispatch).not.toHaveBeenCalled();
    expect(s.countInputTokens).not.toHaveBeenCalled();
  });
  it("denies a non-development runtime even when a trial is authorized", async () => {
    const s = setup({ isDevelopment: false });
    expect((await s.gate.handle(makeRequest())).status).toBe(403);
    expect(s.dispatch).not.toHaveBeenCalled();
  });
  it("denies an absent server-side single-call authorization", async () => {
    const s = setup({ authorizedForOneCall: false });
    expect((await s.gate.handle(makeRequest())).status).toBe(403);
    expect(s.dispatch).not.toHaveBeenCalled();
  });
  it("denies a trial unless real provider hard-limit verification is confirmed by server", async () => {
    const s = setup({ providerHardLimitConfirmed: false });
    expect((await s.gate.handle(makeRequest())).status).toBe(403);
    expect(s.dispatch).not.toHaveBeenCalled();
  });
  it("denies LAN/public or HTTPS origins before token counting or fake dispatch", async () => {
    for (const url of [
      "http://192.168.1.2:3000/api/ai/explore/live",
      "https://localhost:3000/api/ai/explore/live",
      "https://dot.example.com/api/ai/explore/live",
    ]) {
      const s = setup();
      const result = await s.gate.handle(makeRequest(REQUEST, {
        url, origin: new globalThis.URL(url).origin,
      }));
      expect(result.status).toBe(403);
      expect(s.countInputTokens).not.toHaveBeenCalled();
      expect(s.dispatch).not.toHaveBeenCalled();
    }
  });
  it("denies missing or cross-site Origin regardless of local hostname", async () => {
    for (const origin of [null, "http://localhost:3000", "https://elsewhere.test"]) {
      const s = setup();
      expect((await s.gate.handle(makeRequest(REQUEST, { origin }))).status).toBe(403);
      expect(s.dispatch).not.toHaveBeenCalled();
    }
  });
  it("denies wrong paths, portless mismatches and query strings", async () => {
    for (const url of [
      ORIGIN + "/api/ai/explore",
      URL + "?callback=1",
      ORIGIN + "/api/ai/explore/live/subpath",
      "http://127.0.0.1:3001/api/ai/explore/live",
    ]) {
      const s = setup();
      expect((await s.gate.handle(makeRequest(REQUEST, { url }))).status).toBe(403);
      expect(s.dispatch).not.toHaveBeenCalled();
    }
  });
  it("denies forged Host and forwarded authority information", async () => {
    const cases: Record<string, string>[] = [
      { Host: "evil.example" },
      { "X-Forwarded-Host": "evil.example" },
      { "X-Forwarded-Proto": "https" },
      { "Sec-Fetch-Site": "cross-site" },
    ];
    for (const extraHeaders of cases) {
      const s = setup();
      expect((await s.gate.handle(makeRequest(REQUEST, { extraHeaders }))).status).toBe(403);
      expect(s.dispatch).not.toHaveBeenCalled();
    }
  });
  it("permits exact same-origin localhost HTTP and a validated single request", async () => {
    const s = setup();
    const result = await s.gate.handle(makeRequest(REQUEST, {
      url: "http://localhost:3000/api/ai/explore/live",
      origin: "http://localhost:3000",
    }));
    expect(result.status).toBe(200);
    expect(s.dispatch).toHaveBeenCalledOnce();
  });
  it("rejects GET, PUT and OPTIONS with method-not-allowed before fake dispatch", async () => {
    for (const method of ["GET", "PUT", "OPTIONS"]) {
      const s = setup();
      expect((await s.gate.handle(makeRequest(REQUEST, { method }))).status).toBe(405);
      expect(s.dispatch).not.toHaveBeenCalled();
    }
  });
  it("rejects plain text, multipart and missing content type", async () => {
    for (const contentType of [null, "text/plain", "multipart/form-data"]) {
      const s = setup();
      expect((await s.gate.handle(makeRequest(REQUEST, { contentType }))).status).toBe(415);
      expect(s.dispatch).not.toHaveBeenCalled();
    }
  });
  it("rejects malformed, blank and array JSON without touching fake dispatch", async () => {
    for (const body of ["{no", " ", "[]", "null", "42"]) {
      const s = setup();
      expect((await s.gate.handle(makeRequest(body))).status).toBe(400);
      expect(s.dispatch).not.toHaveBeenCalled();
    }
  });
  it("enforces a 4096-byte streamed request cap and declared-size cap", async () => {
    const a = setup();
    expect((await a.gate.handle(makeRequest("x".repeat(4097)))).status).toBe(413);
    const b = setup();
    expect((await b.gate.handle(makeRequest(REQUEST, {
      extraHeaders: { "Content-Length": "4097" },
    }))).status).toBe(413);
    expect(a.dispatch).not.toHaveBeenCalled();
    expect(b.dispatch).not.toHaveBeenCalled();
  });
  it("rejects invalid UTF-8 and invalid Content-Length without fake dispatch", async () => {
    const s = setup();
    const invalid = new Request(URL, {
      method: "POST",
      headers: { Origin: ORIGIN, "Content-Type": "application/json" },
      body: new Uint8Array([0x7b, 0x22, 0x78, 0x22, 0x3a, 0xc3, 0x28, 0x7d]),
    });
    expect((await s.gate.handle(invalid)).status).toBe(400);
    const other = setup();
    expect((await other.gate.handle(makeRequest(REQUEST, {
      extraHeaders: { "Content-Length": "not-a-number" },
    }))).status).toBe(400);
    expect(s.dispatch).not.toHaveBeenCalled();
    expect(other.dispatch).not.toHaveBeenCalled();
  });
});

describe("E4-B3B RED — independent human consent, strict intent and policy", () => {
  it("denies absent external transmission consent", async () => {
    for (const consentToExternalTransmission of [false, null, undefined]) {
      const s = setup();
      const body = consentToExternalTransmission === undefined
        ? { mode: REQUEST.mode, prompt: REQUEST.prompt, lessonId: REQUEST.lessonId,
          objectId: REQUEST.objectId, confirmOneBillableCall: true }
        : { ...REQUEST, consentToExternalTransmission };
      expect((await s.gate.handle(makeRequest(body))).status).toBe(400);
      expect(s.dispatch).not.toHaveBeenCalled();
    }
  });
  it("denies absent separate one-billable-call confirmation", async () => {
    for (const confirmOneBillableCall of [false, null, undefined]) {
      const s = setup();
      const body = confirmOneBillableCall === undefined
        ? { mode: REQUEST.mode, prompt: REQUEST.prompt, lessonId: REQUEST.lessonId,
          objectId: REQUEST.objectId, consentToExternalTransmission: true }
        : { ...REQUEST, confirmOneBillableCall };
      expect((await s.gate.handle(makeRequest(body))).status).toBe(400);
      expect(s.dispatch).not.toHaveBeenCalled();
    }
  });
  it("rejects client model, endpoint, budget, keys, tools, scene and auto-apply", async () => {
    const extras: Record<string, unknown>[] = [
      { model: "online-model" }, { endpoint: "https://evil.example" },
      { budget: 10000 }, { maxOutputTokens: 999999 },
      { apiKey: "bad" }, { tools: [] }, { scene: {} },
      { commands: [] }, { approved: true }, { autoApply: true },
    ];
    for (const extra of extras) {
      const s = setup();
      expect((await s.gate.handle(makeRequest({ ...REQUEST, ...extra }))).status).toBe(400);
      expect(s.dispatch).not.toHaveBeenCalled();
    }
  });
  it("rejects a full new-lesson intent, unrelated IDs and prompt manipulation", async () => {
    const invalid: Record<string, unknown>[] = [
      { ...REQUEST, mode: "propose-lesson" },
      { ...REQUEST, lessonId: "not-authored" },
      { ...REQUEST, objectId: "not-a-switch" },
      { ...REQUEST, prompt: "" },
      { ...REQUEST, prompt: "x".repeat(1001) },
      { ...REQUEST, prompt: "bad\u0000input" },
    ];
    for (const body of invalid) {
      const s = setup();
      expect((await s.gate.handle(makeRequest(body))).status).toBe(400);
      expect(s.dispatch).not.toHaveBeenCalled();
    }
  });
  it("rejects missing fake server dependencies before the one-shot is consumed", async () => {
    for (const override of [
      { apiKey: undefined }, { apiKey: "" }, { model: "unapproved-live-model" },
      { resolveLesson: undefined }, { dispatch: undefined }, { countInputTokens: undefined },
      { policy: undefined },
    ]) {
      const s = setup(override);
      expect((await s.gate.handle(makeRequest())).status).toBe(503);
      expect(s.dispatch).not.toHaveBeenCalled();
    }
  });
  it("rejects incorrect server policy limits and noninteger price ceilings", async () => {
    for (const change of [
      { maxInputTokens: 4096 }, { maxOutputTokens: 5000 },
      { maxInputTokens: -1 }, { maxCostMicroUsd: 0 },
      { inputPriceMicroUsdPerMillion: NaN },
      { timeoutMs: 0 }, { timeoutMs: 20001 },
      { outputPriceMicroUsdPerMillion: 0.25 },
    ]) {
      const s = setup({ policy: { ...POLICY, ...change } });
      expect((await s.gate.handle(makeRequest())).status).toBe(503);
      expect(s.dispatch).not.toHaveBeenCalled();
    }
  });
  it("denies a server-estimated input over the maximum before fake dispatch", async () => {
    const s = setup({ countInputTokens: () => 2049 });
    expect((await s.gate.handle(makeRequest())).status).toBe(413);
    expect(s.dispatch).not.toHaveBeenCalled();
  });
  it("denies missing or invalid measured input token counts", async () => {
    for (const invalid of [NaN, -1, Infinity, 12.5, 0]) {
      const s = setup({ countInputTokens: () => invalid });
      expect((await s.gate.handle(makeRequest())).status).toBe(400);
      expect(s.dispatch).not.toHaveBeenCalled();
    }
  });
  it("rejects a pre-call worst-case simulated cost above the server's cap", async () => {
    const s = setup({ policy: { ...POLICY, maxCostMicroUsd: 10 } });
    expect((await s.gate.handle(makeRequest())).status).toBe(403);
    expect(s.dispatch).not.toHaveBeenCalled();
  });
  it("permits one offline fake dispatch with safe synthetic policy and both consents", async () => {
    const s = setup();
    const result = await s.gate.handle(makeRequest());
    expect(result.status).toBe(200);
    expect(s.dispatch).toHaveBeenCalledTimes(1);
    expect(s.countInputTokens).toHaveBeenCalledTimes(1);
  });
  it("denies any second call to the same gate even when both consents remain true", async () => {
    const s = setup();
    expect((await s.gate.handle(makeRequest())).status).toBe(200);
    expect((await s.gate.handle(makeRequest())).status).toBe(409);
    expect(s.dispatch).toHaveBeenCalledTimes(1);
  });
  it("denies concurrent double submissions before a slow fake dispatcher returns", async () => {
    const deferred: { resolve?: (result: ExploreAiLiveTrialDispatchResultV1) => void } = {};
    const pending = new Promise<ExploreAiLiveTrialDispatchResultV1>(done => {
      deferred.resolve = done;
    });
    const s = setup({ dispatch: async () => pending });
    const first = s.gate.handle(makeRequest()).then(value => value, error => error);
    const second = s.gate.handle(makeRequest()).then(value => value, error => error);
    const secondResult = await second as Response;
    expect(secondResult.status).toBe(409);
    deferred.resolve?.(fakeResult());
    const firstResult = await first as Response;
    expect(firstResult.status).toBe(200);
  });
  it("sets no-store, Vary Origin and nosniff on successful response", async () => {
    const s = setup();
    const response = await s.gate.handle(makeRequest());
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(response.headers.get("vary")).toContain("Origin");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  });
  it("does not import this gate into the existing mock route, other modes or T21", () => {
    for (const path of [
      "app/api/ai/explore/route.ts",
      "app/api/ai/plan/route.ts",
      "lib/exploreAiMockHttp.ts",
      "lib/exploreOpenAiTransport.ts",
      "app/infographic/page.tsx",
      "app/studio/page.tsx",
    ]) {
      expect(source(path)).not.toContain("exploreAiLiveTrialGate");
    }
  });
});
