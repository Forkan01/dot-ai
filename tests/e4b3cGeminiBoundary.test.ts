import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  buildExploreAiMockPayload,
  previewExploreAiMockProvider,
} from "@/lib/exploreAiProviderGateway";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";
import { getCircuitExploreViewpoints } from "@/lib/exploreViewpointFixtures";
import { getCircuitExploreTeachingSequence } from "@/lib/exploreTeachingSequenceFixtures";
import { createExploreGeminiTransport } from "@/lib/exploreGeminiTransport";

const FAKE_KEY = "offline-gemini-fixture-not-real";
const MODEL = "gemini-3.8-flash";
const EXPLAIN = {
  mode: "explain-object" as const,
  prompt: "Explain the switch in this circuit.",
  lessonId: "circuit-components", objectId: "switch",
};
const CREATE = {
  mode: "propose-lesson" as const,
  prompt: "Suggest a conceptual beginner circuit learning experience.",
};
function explanation() {
  return {
    format: "dot-explore-ai-proposal" as const, version: 1 as const,
    kind: "explain-object" as const, evidenceStatus: "unverified" as const,
    summary: "Switch explanation for review",
    lessonId: "circuit-components", objectId: "switch",
    explanation: "An open switch interrupts the conductive path.",
    question: "What changes when the switch opens?",
  };
}
function lessonProposal() {
  const lessonFixture = getExploreLessonFixture("circuit-components")!;
  const lesson = {
    ...lessonFixture,
    id: "proposed-circuit-pilot",
    scene: { ...lessonFixture.scene, id: "proposed-circuit-pilot-scene" },
  };
  return {
    format: "dot-explore-ai-proposal" as const, version: 1 as const,
    kind: "propose-lesson" as const, evidenceStatus: "unverified" as const,
    summary: "Conceptual circuit lesson for student review",
    lesson,
    viewpoints: { ...getCircuitExploreViewpoints(), lessonId: lesson.id },
    sequence: { ...getCircuitExploreTeachingSequence(), lessonId: lesson.id },
  };
}
function geminiEnvelope(proposal: unknown = explanation()) {
  return {
    id: "offline_interaction_01",
    object: "interaction",
    model: MODEL,
    status: "completed",
    created: "2026-10-19T12:00:00Z",
    steps: [{
      type: "model_output",
      content: [{ type: "text", text: JSON.stringify(proposal) }],
    }],
    usage: { total_input_tokens: 140, total_output_tokens: 95 },
  };
}
function response(body: unknown = geminiEnvelope(), status = 200,
  mime = "application/json"): Response {
  return new Response(JSON.stringify(body), {
    status, headers: { "Content-Type": mime },
  });
}
function fakeClient(result: Response = response()) {
  return vi.fn(async (url: string, init: RequestInit): Promise<Response> => {
    void url;
    void init;
    return result;
  });
}
function createWith(client: (url: string, init: RequestInit) => Promise<Response>,
  timeoutMs = 1000) {
  return createExploreGeminiTransport({
    apiKey: FAKE_KEY,
    model: MODEL,
    httpClient: client,
    timeoutMs,
  });
}
const payload = () => buildExploreAiMockPayload(EXPLAIN, getExploreLessonFixture);
const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

describe("E4-B3C-A RED — native Interactions output normalization and DOT approval", () => {
  it("normalizes one completed Gemini model_output step to the strict E4-B1 envelope", async () => {
    const client = fakeClient();
    const result = await createWith(client)(payload()) as {
      status: string;
      output: { type: string; role: string; status: string;
        content: { type: string; text: string }[] }[];
    };
    expect(result.status).toBe("completed");
    expect(result.output).toHaveLength(1);
    expect(result.output[0].type).toBe("message");
    expect(result.output[0].role).toBe("assistant");
    expect(result.output[0].status).toBe("completed");
    expect(result.output[0].content).toHaveLength(1);
    expect(result.output[0].content[0].type).toBe("output_text");
    expect(JSON.parse(result.output[0].content[0].text)).toEqual(explanation());
    expect(client).toHaveBeenCalledOnce();
  });
  it("strips Google model, tokens, interaction id and timestamps from DOT envelope", async () => {
    const normalized = await createWith(fakeClient())(payload()) as Record<string, unknown>;
    expect(Object.keys(normalized).sort()).toEqual(["output", "status"]);
    for (const secret of ["model", "usage", "id", "object", "created", "steps"]) {
      expect(normalized).not.toHaveProperty(secret);
    }
  });
  it("returns only an unverified teacher-reviewed switch explanation through E4-A", async () => {
    const preview = await previewExploreAiMockProvider(EXPLAIN, {
      resolveLesson: getExploreLessonFixture,
      transport: createWith(fakeClient()),
    });
    expect(preview.proposal).toEqual(explanation());
    expect(preview.requiresApproval).toBe(true);
    expect(preview.warning.toLowerCase()).toContain("unverified");
  });
  it("validates a full proposed E1/E2 lesson separately through unchanged B1 and A", async () => {
    const preview = await previewExploreAiMockProvider(CREATE, {
      resolveLesson: getExploreLessonFixture,
      transport: createWith(fakeClient(response(geminiEnvelope(lessonProposal())))),
    });
    expect(preview.proposal).toEqual(lessonProposal());
    expect(preview.requiresApproval).toBe(true);
  });
  it("never exposes Gemini's fake header, token usage or raw interaction metadata", async () => {
    const preview = await previewExploreAiMockProvider(EXPLAIN, {
      transport: createWith(fakeClient()), resolveLesson: getExploreLessonFixture,
    });
    const json = JSON.stringify(preview);
    for (const forbidden of [
      FAKE_KEY, '"usage"', '"steps"', '"model"', '"total_output_tokens"',
      '"output_text"', '"x-goog-api-key"',
    ]) expect(json).not.toContain(forbidden);
  });
  it("never applies, approves, mutates or executes a proposed scene", async () => {
    const before = JSON.stringify(getExploreLessonFixture("circuit-components"));
    const preview = await previewExploreAiMockProvider(EXPLAIN, {
      transport: createWith(fakeClient()), resolveLesson: getExploreLessonFixture,
    });
    expect(Object.keys(preview).sort()).toEqual(["proposal", "requiresApproval", "warning"]);
    expect(preview).not.toHaveProperty("commands");
    expect(preview).not.toHaveProperty("approved");
    expect(preview).not.toHaveProperty("script");
    expect(JSON.stringify(getExploreLessonFixture("circuit-components"))).toBe(before);
  });
});

describe("E4-B3C-A RED — Gemini failure, refusal, network and stream protections", () => {
  it("rejects simulated 429 and 500 without disclosing a Google upstream error body", async () => {
    for (const status of [429, 500]) {
      const client = fakeClient(response({ error: "OFFLINE_PRIVATE_UPSTREAM" }, status));
      await expect(createWith(client)(payload()))
        .rejects.not.toThrow("OFFLINE_PRIVATE_UPSTREAM");
      expect(client).toHaveBeenCalledOnce();
    }
  });
  it("rejects redirects rather than reaching an alternate provider URL", async () => {
    const client = fakeClient(new Response("redirect", {
      status: 302, headers: { Location: "https://untrusted.example" },
    }));
    await expect(createWith(client)(payload())).rejects.toThrow();
    expect(client).toHaveBeenCalledOnce();
  });
  it("rejects non-JSON HTTP media types, including HTML error pages", async () => {
    const client = fakeClient(response(geminiEnvelope(), 200, "text/html"));
    await expect(createWith(client)(payload())).rejects.toThrow();
    expect(client).toHaveBeenCalledOnce();
  });
  it("rejects advertised response Content-Length larger than 65,536 bytes", async () => {
    const client = fakeClient(new Response(JSON.stringify(geminiEnvelope()), {
      headers: { "Content-Type": "application/json", "Content-Length": "65537" },
    }));
    await expect(createWith(client)(payload())).rejects.toThrow();
    expect(client).toHaveBeenCalledOnce();
  });
  it("rejects actual response bytes over 65,536 even when size is not advertised", async () => {
    const client = fakeClient(response({ ...geminiEnvelope(), injection: "a".repeat(70000) }));
    await expect(createWith(client)(payload())).rejects.toThrow();
    expect(client).toHaveBeenCalledOnce();
  });
  it("rejects invalid JSON without passing text to the B1 preview validator", async () => {
    const client = fakeClient(new Response("{broken", {
      headers: { "Content-Type": "application/json" },
    }));
    await expect(createWith(client)(payload())).rejects.toThrow();
    expect(client).toHaveBeenCalledOnce();
  });
  it("rejects invalid UTF-8 bytes with a fatal decoder", async () => {
    const client = fakeClient(new Response(new Uint8Array([0xc3, 0x28]), {
      headers: { "Content-Type": "application/json" },
    }));
    await expect(createWith(client)(payload())).rejects.toThrow();
    expect(client).toHaveBeenCalledOnce();
  });
  it("rejects incomplete, failed, running and safety-blocked interaction status", async () => {
    for (const status of ["incomplete", "failed", "in_progress", "blocked"]) {
      const client = fakeClient(response({ ...geminiEnvelope(), status }));
      await expect(createWith(client)(payload())).rejects.toThrow();
      expect(client).toHaveBeenCalledOnce();
    }
  });
  it("rejects interaction-level unsafe, refusal or safety metadata instead of ignoring it", async () => {
    const invalid = [
      { ...geminiEnvelope(), blocked: true },
      { ...geminiEnvelope(), refusal: "blocked" },
      { ...geminiEnvelope(), safety: { blocked: true } },
    ];
    for (const body of invalid) {
      const client = fakeClient(response(body));
      await expect(createWith(client)(payload())).rejects.toThrow();
      expect(client).toHaveBeenCalledOnce();
    }
  });
  it("rejects tool calls, extra steps and multiple native content parts", async () => {
    const body = geminiEnvelope();
    const extras = [
      { ...body, steps: [{ type: "tool_call", name: "code_execution", args: {} }] },
      { ...body, steps: [...body.steps, ...body.steps] },
      { ...body, steps: [{ type: "model_output",
        content: [
          { type: "text", text: JSON.stringify(explanation()) },
          { type: "text", text: "{}" },
        ] }] },
    ];
    for (const value of extras) {
      const client = fakeClient(response(value));
      await expect(createWith(client)(payload())).rejects.toThrow();
      expect(client).toHaveBeenCalledOnce();
    }
  });
  it("rejects wrong object or fake verified claims through E4-A semantic validation", async () => {
    const invalid = [
      { ...explanation(), evidenceStatus: "verified" },
      { ...explanation(), objectId: "battery" },
    ];
    for (const proposed of invalid) {
      const client = fakeClient(response(geminiEnvelope(proposed)));
      await expect(previewExploreAiMockProvider(EXPLAIN, {
        transport: createWith(client), resolveLesson: getExploreLessonFixture,
      })).rejects.toThrow();
      expect(client).toHaveBeenCalledOnce();
    }
  });
  it("rejects multiple raw top-level candidate text outputs", async () => {
    const fake = geminiEnvelope();
    const client = fakeClient(response({ ...fake, output_text: "{}" }));
    await expect(createWith(client)(payload())).rejects.toThrow();
    expect(client).toHaveBeenCalledOnce();
  });
  it("rejects a synthetic failing HTTP client and suppresses its sensitive message", async () => {
    const client = vi.fn(async (url: string, init: RequestInit): Promise<Response> => {
      void url;
      void init;
      throw new Error("UPSTREAM_FAKE_SECRET=" + FAKE_KEY);
    });
    let rejected: unknown;
    try {
      await createWith(client)(payload());
    } catch (error) {
      rejected = error;
    }
    expect(rejected).toBeInstanceOf(Error);
    const message = rejected instanceof Error ? rejected.message : String(rejected);
    expect(message).not.toContain(FAKE_KEY);
    expect(message).not.toContain("UPSTREAM_FAKE_SECRET");
    expect(client).toHaveBeenCalledOnce();
  });
  it("rejects an aborted hanging fake HTTP callback within configured timeout", async () => {
    const client = vi.fn((url: string, init: RequestInit): Promise<Response> => {
      void url;
      return new Promise<Response>((resolvePending, reject) => {
        void resolvePending;
        init.signal?.addEventListener("abort", () => reject(new Error("fake aborted")),
          { once: true });
      });
    });
    await expect(createWith(client, 20)(payload())).rejects.toThrow();
    expect(client).toHaveBeenCalledOnce();
  });
  it("never retries fake HTTP after a timeout, quota rejection or upstream error", async () => {
    const client = vi.fn(async (url: string, init: RequestInit): Promise<Response> => {
      void url;
      void init;
      throw new Error("simulated offline transport error");
    });
    await expect(createWith(client)(payload())).rejects.toThrow();
    expect(client).toHaveBeenCalledTimes(1);
  });
  it("does not invoke real global fetch or any browser-side API", async () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      const client = fakeClient();
      await createWith(client)(payload());
      expect(client).toHaveBeenCalledOnce();
      expect(spy).not.toHaveBeenCalled();
    } finally { spy.mockRestore(); }
  });
  it("keeps imported Gemini adapter fully separate from accepted routes and UI", () => {
    const adapterSource = read("lib/exploreGeminiTransport.ts");
    for (const forbidden of [
      "globalThis.fetch(", "process.env", '"use client"', "localStorage",
      "OPENAI_API_KEY", "GEMINI_API_KEY", "createExploreOpenAiTransport(",
    ]) expect(adapterSource).not.toContain(forbidden);
    for (const path of [
      "app/api/ai/explore/route.ts", "lib/exploreAiMockHttp.ts",
      "lib/exploreAiLiveTrialGate.ts", "lib/exploreOpenAiTransport.ts",
      "app/infographic/page.tsx", "app/studio/page.tsx",
    ]) expect(read(path)).not.toContain("exploreGeminiTransport");
  });
});
