import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { buildExploreAiMockPayload, previewExploreAiMockProvider } from "@/lib/exploreAiProviderGateway";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";
import { getCircuitExploreViewpoints } from "@/lib/exploreViewpointFixtures";
import { getCircuitExploreTeachingSequence } from "@/lib/exploreTeachingSequenceFixtures";
import { createExploreOpenAiTransport } from "@/lib/exploreOpenAiTransport";

const FAKE_KEY = "offline-fake-only-not-a-credential";
const EXPLAIN = {
  mode: "explain-object" as const, prompt: "Explain the switch.",
  lessonId: "circuit-components", objectId: "switch",
};
const CREATE = {
  mode: "propose-lesson" as const,
  prompt: "Create a conceptual circuit learning scene.",
};
function explanation() {
  return {
    format: "dot-explore-ai-proposal" as const, version: 1 as const,
    kind: "explain-object" as const, evidenceStatus: "unverified" as const,
    summary: "Proposed switch lesson", lessonId: "circuit-components",
    objectId: "switch",
    explanation: "A switch interrupts a conducting path in a real circuit.",
    question: "What changes when the switch is open?",
  };
}
function lessonProposal() {
  const authored = getExploreLessonFixture("circuit-components")!;
  const lesson = {
    ...authored, id: "candidate-basic-circuit",
    scene: { ...authored.scene, id: "candidate-basic-circuit-scene" },
  };
  return {
    format: "dot-explore-ai-proposal" as const, version: 1 as const,
    kind: "propose-lesson" as const, evidenceStatus: "unverified" as const,
    summary: "A proposed basic circuit lesson", lesson,
    viewpoints: { ...getCircuitExploreViewpoints(), lessonId: lesson.id },
    sequence: { ...getCircuitExploreTeachingSequence(), lessonId: lesson.id },
  };
}
function responseEnvelope(output: unknown = explanation()) {
  return {
    id: "resp_fake_23",
    object: "response",
    created_at: 1750000000,
    model: "gpt-4o-mini",
    status: "completed",
    usage: { input_tokens: 100, output_tokens: 200 },
    output: [{
      id: "msg_fake_23", type: "message", role: "assistant", status: "completed",
      content: [{ type: "output_text", text: JSON.stringify(output) }],
    }],
  };
}
function response(
  output: unknown = responseEnvelope(),
  status = 200,
  type = "application/json"
): Response {
  return new Response(JSON.stringify(output), {
    status, headers: { "Content-Type": type },
  });
}
function network(result: Response = response()) {
  return vi.fn(async (url: string, init: RequestInit): Promise<Response> => {
    void url;
    void init;
    return result;
  });
}
function createWith(client: (url: string, init: RequestInit) => Promise<Response>, timeoutMs = 1000) {
  return createExploreOpenAiTransport({
    apiKey: FAKE_KEY,
    model: "gpt-4o-mini", // offline test fixture only, not live approval
    httpClient: client,
    timeoutMs,
  });
}
const payload = () => buildExploreAiMockPayload(EXPLAIN, getExploreLessonFixture);
const source = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

describe("E4-B3A RED — fake provider response normalization and E4-A preview", () => {
  it("normalizes completed provider metadata to one B1-acceptable output envelope", async () => {
    const fake = network();
    const result = await createWith(fake)(payload()) as Record<string, unknown>;
    expect(Object.keys(result).sort()).toEqual(["id", "output", "status"]);
    expect(result.status).toBe("completed");
    expect(fake).toHaveBeenCalledOnce();
  });
  it("strips usage, model, timestamps and upstream provider object fields", async () => {
    const result = await createWith(network())(payload()) as Record<string, unknown>;
    for (const forbidden of ["usage", "model", "created_at", "object", "apiKey"]) {
      expect(result).not.toHaveProperty(forbidden);
    }
  });
  it("preserves exact assistant text for later E4-B1 safety validation", async () => {
    const result = await createWith(network())(payload()) as {
      output: { role: string; content: { type: string; text: string }[] }[];
    };
    expect(result.output).toHaveLength(1);
    expect(result.output[0].role).toBe("assistant");
    expect(result.output[0].content[0].type).toBe("output_text");
    expect(JSON.parse(result.output[0].content[0].text)).toEqual(explanation());
  });
  it("integrates with unchanged E4-B1 and returns a review-only switch explanation", async () => {
    const transport = createWith(network());
    const preview = await previewExploreAiMockProvider(EXPLAIN, {
      transport, resolveLesson: getExploreLessonFixture,
    });
    expect(preview.proposal).toEqual(explanation());
    expect(preview.requiresApproval).toBe(true);
    expect(preview.warning.toLowerCase()).toContain("unverified");
  });
  it("integrates with unchanged E4-B1 for a complete proposed E1/E2 new lesson", async () => {
    const transport = createWith(network(response(responseEnvelope(lessonProposal()))));
    const preview = await previewExploreAiMockProvider(CREATE, {
      transport, resolveLesson: getExploreLessonFixture,
    });
    expect(preview.proposal).toEqual(lessonProposal());
    expect(preview.requiresApproval).toBe(true);
  });
  it("does not leak fake Authorization, usage data or raw provider metadata in preview", async () => {
    const transport = createWith(network());
    const preview = await previewExploreAiMockProvider(EXPLAIN, {
      transport, resolveLesson: getExploreLessonFixture,
    });
    const text = JSON.stringify(preview);
    expect(text).not.toContain(FAKE_KEY);
    for (const forbidden of ['"usage"', '"output_text"', '"model"', '"authorization"']) {
      expect(text).not.toContain(forbidden);
    }
  });
  it("never grants automatic approval, commands, executable scripts or scene edits", async () => {
    const preview = await previewExploreAiMockProvider(EXPLAIN, {
      transport: createWith(network()), resolveLesson: getExploreLessonFixture,
    });
    expect(Object.keys(preview).sort()).toEqual(["proposal", "requiresApproval", "warning"]);
    expect(preview).not.toHaveProperty("approved");
    expect(preview).not.toHaveProperty("commands");
    expect(preview).not.toHaveProperty("script");
    expect(preview.proposal.evidenceStatus).toBe("unverified");
  });
  it("does not modify the authored source lesson after reviewing fake provider output", async () => {
    const before = JSON.stringify(getExploreLessonFixture("circuit-components"));
    await previewExploreAiMockProvider(EXPLAIN, {
      transport: createWith(network()), resolveLesson: getExploreLessonFixture,
    });
    expect(JSON.stringify(getExploreLessonFixture("circuit-components"))).toBe(before);
  });
});

describe("E4-B3A RED — sanitize upstream failures without retries or external HTTP", () => {
  it("rejects non-2xx 429 and 500 responses without leaking upstream details", async () => {
    for (const code of [429, 500]) {
      const fake = network(response({ error: { message: "FAKE_PRIVATE_PROVIDER_MESSAGE" } }, code));
      await expect(createWith(fake)(payload())).rejects.not.toThrow("FAKE_PRIVATE_PROVIDER_MESSAGE");
      expect(fake).toHaveBeenCalledTimes(1);
    }
  });
  it("rejects HTTP redirects instead of accepting a different provider endpoint", async () => {
    const fake = network(new Response("redirect", {
      status: 302, headers: { Location: "https://untrusted.example" },
    }));
    await expect(createWith(fake)(payload())).rejects.toThrow();
    expect(fake).toHaveBeenCalledOnce();
  });
  it("rejects non-JSON media types", async () => {
    const fake = network(response(responseEnvelope(), 200, "text/html"));
    await expect(createWith(fake)(payload())).rejects.toThrow();
    expect(fake).toHaveBeenCalledOnce();
  });
  it("rejects advertised response sizes above 65536 bytes", async () => {
    const fake = network(new Response(JSON.stringify(responseEnvelope()), {
      status: 200,
      headers: { "Content-Type": "application/json", "Content-Length": "70000" },
    }));
    await expect(createWith(fake)(payload())).rejects.toThrow();
    expect(fake).toHaveBeenCalledOnce();
  });
  it("rejects actually streamed JSON bodies larger than 65536 bytes", async () => {
    const fake = network(response({ ...responseEnvelope(), tooMuchData: "A".repeat(70000) }));
    await expect(createWith(fake)(payload())).rejects.toThrow();
    expect(fake).toHaveBeenCalledOnce();
  });
  it("rejects malformed JSON without synthesizing a successful response", async () => {
    const fake = network(new Response("{not json", {
      status: 200, headers: { "Content-Type": "application/json" },
    }));
    await expect(createWith(fake)(payload())).rejects.toThrow();
    expect(fake).toHaveBeenCalledOnce();
  });
  it("rejects invalid UTF-8 from the fake provider", async () => {
    const fake = network(new Response(new Uint8Array([0xc3, 0x28]), {
      status: 200, headers: { "Content-Type": "application/json" },
    }));
    await expect(createWith(fake)(payload())).rejects.toThrow();
    expect(fake).toHaveBeenCalledOnce();
  });
  it("rejects incomplete, failed and refusal responses", async () => {
    for (const result of [
      { ...responseEnvelope(), status: "incomplete" },
      { ...responseEnvelope(), status: "failed" },
      { ...responseEnvelope(), output: [{ type: "message", role: "assistant", status: "completed",
        content: [{ type: "refusal", refusal: "I cannot help" }] }] },
    ]) {
      const fake = network(response(result));
      await expect(createWith(fake)(payload())).rejects.toThrow();
      expect(fake).toHaveBeenCalledOnce();
    }
  });
  it("rejects tool calls and additional provider output messages", async () => {
    const original = responseEnvelope();
    for (const output of [
      [{ type: "function_call", name: "delete_scene", arguments: "{}" }],
      [...original.output, ...original.output],
    ]) {
      const fake = network(response({ ...original, output }));
      await expect(createWith(fake)(payload())).rejects.toThrow();
      expect(fake).toHaveBeenCalledOnce();
    }
  });
  it("rejects duplicate content parts instead of trusting the first candidate", async () => {
    const current = responseEnvelope();
    const altered = {
      ...current, output: [{ ...current.output[0],
        content: [
          { type: "output_text", text: JSON.stringify(explanation()) },
          { type: "output_text", text: "{}" },
        ],
      }],
    };
    const fake = network(response(altered));
    await expect(createWith(fake)(payload())).rejects.toThrow();
    expect(fake).toHaveBeenCalledOnce();
  });
  it("leaves false verified claims for strict accepted E4-A rejection", async () => {
    const bad = { ...explanation(), evidenceStatus: "verified" };
    const fake = network(response(responseEnvelope(bad)));
    await expect(previewExploreAiMockProvider(EXPLAIN, {
      transport: createWith(fake), resolveLesson: getExploreLessonFixture,
    })).rejects.toThrow();
    expect(fake).toHaveBeenCalledOnce();
  });
  it("rejects wrong-object explanations through accepted E4-B1 binding validation", async () => {
    const bad = { ...explanation(), objectId: "battery" };
    const fake = network(response(responseEnvelope(bad)));
    await expect(previewExploreAiMockProvider(EXPLAIN, {
      transport: createWith(fake), resolveLesson: getExploreLessonFixture,
    })).rejects.toThrow();
    expect(fake).toHaveBeenCalledOnce();
  });
  it("masks injected fake network errors and never exposes synthetic credential text", async () => {
    const fake = vi.fn(async (url: string, init: RequestInit): Promise<Response> => {
      void url;
      void init;
      throw new Error("FAKE_PRIVATE_UPSTREAM_ERROR " + FAKE_KEY);
    });
    let rejected: unknown;
    try {
      await createWith(fake)(payload());
    } catch (error) {
      rejected = error;
    }
    expect(rejected).toBeInstanceOf(Error);
    const message = rejected instanceof Error ? rejected.message : String(rejected);
    expect(message).not.toContain(FAKE_KEY);
    expect(message).not.toContain("FAKE_PRIVATE_UPSTREAM_ERROR");
    expect(fake).toHaveBeenCalledOnce();
  });
  it("aborts an injected hanging fake HTTP callback with a bounded timeout", async () => {
    const hanging = vi.fn((url: string, init: RequestInit): Promise<Response> => {
      void url;
      return new Promise<Response>((resolvePending, reject) => {
        void resolvePending;
        init.signal?.addEventListener("abort", () => reject(new Error("fake aborted")), { once: true });
      });
    });
    await expect(createWith(hanging, 20)(payload())).rejects.toThrow();
    expect(hanging).toHaveBeenCalledOnce();
  });
  it("does not retry the same fake HTTP request after failure", async () => {
    const fake = vi.fn(async (url: string, init: RequestInit): Promise<Response> => {
      void url;
      void init;
      throw new Error("offline-only simulated network failure");
    });
    await expect(createWith(fake)(payload())).rejects.toThrow();
    expect(fake).toHaveBeenCalledTimes(1);
  });
  it("never invokes real global fetch or a browser-side provider", async () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      const fake = network();
      await createWith(fake)(payload());
      expect(fake).toHaveBeenCalledTimes(1);
      expect(spy).not.toHaveBeenCalled();
    } finally { spy.mockRestore(); }
  });
  it("does not import into B1/B2 accepted routes, StudentExplore, Infographic or Studio", () => {
    for (const path of [
      "lib/exploreAiProviderGateway.ts", "lib/exploreAiMockHttp.ts",
      "app/api/ai/explore/route.ts", "components/StudentExplore.tsx",
      "app/infographic/page.tsx", "app/studio/page.tsx",
    ]) {
      expect(source(path)).not.toContain("exploreOpenAiTransport");
    }
    const adapter = source("lib/exploreOpenAiTransport.ts");
    expect(adapter).not.toContain("process.env");
    expect(adapter).not.toContain("globalThis.fetch(");
  });
});
