import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  handleDotAliveAnimationHttp,
} from "../lib/dotAliveAnimationHttp";
import {
  generateDotAliveGeminiAnimation, DOT_ANIMATION_FORMAT_EXAMPLE,
} from "../lib/dotAliveGeminiAnimation";
import {validateDotAnimatedAnswerPlan} from "../lib/dotAnimatedAnswerTypes";
import {assertGeneratedVisualQuality} from "../lib/dotAnimatedAnswerSemanticQuality";
import {
  dotAliveAnimationAiReady,
  requestDotAliveAnimatedAnswer,
} from "../lib/dotAliveAnimationClient";
import { createDotAliveAiGate } from "../lib/dotAliveAiHttp";
import {
  PHOTOSYNTHESIS_ANIMATED_ANSWER,
} from "../lib/dotAnimatedAnswerFixtures";
import {
  compileDotAnimatedAnswer,
} from "../lib/dotAnimatedAnswerCompiler";

const topic = "How does photosynthesis work?";
const endpoint = "http://127.0.0.1:3000/api/ai/alive/animate";
const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");
const minimal = {
  ...PHOTOSYNTHESIS_ANIMATED_ANSWER,
  objects: PHOTOSYNTHESIS_ANIMATED_ANSWER.objects.filter(o =>
    ["sun", "plant", "water", "carbon-dioxide"].includes(o.id)).map(o =>
      o.id === "plant" ? { ...o, paths: o.paths.slice(0, 5) } : o),
  actions: PHOTOSYNTHESIS_ANIMATED_ANSWER.actions.slice(0, 2),
  durationMs: 10000,
};

function request(
  body: unknown = { topic },
  headers: Record<string, string> = {},
  url = endpoint,
): Request {
  return new Request(url, {
    method: "POST",
    headers: {
      host: "127.0.0.1:3000",
      origin: "http://127.0.0.1:3000",
      "content-type": "application/json",
      ...headers,
    },
    body: JSON.stringify(body),
  });
}
function deps() {
  return {
    enabled: true, isDevelopment: true,
    apiKey: "test-key-secret", model: "test-gemini",
    generate: vi.fn(async () => minimal),
    gate: createDotAliveAiGate(),
    now: () => 1000,
  };
}
function candidate(text: string, finishReason = "STOP") {
  return Response.json({
    candidates: [{
      finishReason,
      content: { parts: [{ text }] },
    }],
  });
}

describe("C8D — local-only Gemini semantic DOT animations", () => {
  it("compiles the mock animation fixture before any network-dependent test", () => {
    expect(compileDotAnimatedAnswer(minimal).dotCount).toBeGreaterThan(120);
    expect(JSON.stringify(minimal).length).toBeLessThan(24000);
    expect(minimal.actions).toHaveLength(2);
    expect(minimal.objects).toHaveLength(4);
  });

  it("keeps the JSON-mode format example valid under DOT's strict guards", () => {
    const plan = validateDotAnimatedAnswerPlan(DOT_ANIMATION_FORMAT_EXAMPLE);
    expect(assertGeneratedVisualQuality(plan)).toEqual(plan);
    expect(compileDotAnimatedAnswer(plan).dotCount).toBeGreaterThan(120);
    expect(plan.objects).toHaveLength(3);
    expect(plan.actions).toHaveLength(2);
  });

  it("categorizes malformed Gemini responses without leaking content or making another call", async () => {
    const examples: ReadonlyArray<[string, unknown]> = [
      ["dot-plan-json-rejected", "{ \"format\": \"dot-animated-answer\", \"version\": 1, invalid-unquoted-field: true }"],
      ["dot-plan-fields-rejected", {...minimal, objects: [
        {...minimal.objects[0], extraField: "do not expose"},
        ...minimal.objects.slice(1),
      ]}],
      ["dot-plan-text-rejected", {...minimal, answer: "no"}],
      ["dot-plan-bounds-rejected", {...minimal, viewport: {width: 512, height: 360}}],
      ["dot-plan-references-rejected", {...minimal, actions: [
        {...minimal.actions[0], toId: "missing-object"},
        ...minimal.actions.slice(1),
      ]}],
      ["dot-plan-timing-rejected", {...minimal, actions: [
        {...minimal.actions[0], startMs: 9500, durationMs: 3000},
        ...minimal.actions.slice(1),
      ]}],
      ["dot-plan-budget-rejected", {...minimal, objects:
        Array.from({length:11},(_,i)=>({
          ...minimal.objects[0], id:"compact-object-"+i,
          paths:[{id:"triangle",role:"contour",closed:true,points:[
            {x:70,y:60},{x:100,y:60},{x:85,y:90},
          ]}],
        })),
      }],
      ["dot-plan-question-mismatch", {...minimal, question: "How does the Sun shine?"}],
    ];
    for (const [expected, bad] of examples) {
      const raw = typeof bad === "string" ? bad : JSON.stringify(bad);
      // Keep the fixture under the upstream envelope's 24k character cap,
      // so it tests the plan budget instead of the earlier response limit.
      expect(raw.length).toBeLessThan(24000);
      const upstream = vi.fn(async () => candidate(raw));
      await expect(generateDotAliveGeminiAnimation(topic, {
        apiKey: "test-key-secret", model: "test-gemini",
        fetchImpl: upstream as typeof fetch,
      })).rejects.toMatchObject({code: expected});
      expect(upstream).toHaveBeenCalledTimes(1);
    }
  });

  it("readiness GET performs no paid generation and needs explicit opt-in", async () => {
    const d = deps();
    const get = await handleDotAliveAnimationHttp(new Request(endpoint, {
      headers: { host: "127.0.0.1:3000" },
    }), d);
    expect(get.status).toBe(200);
    expect(await get.json()).toEqual({
      enabled: true, mode: "dot-animated-answer",
      configuredModel: "test-gemini", modelVerified: false,
    });
    expect(d.generate).not.toHaveBeenCalled();
    const disabled = await handleDotAliveAnimationHttp(
      new Request(endpoint), { ...d, enabled: false });
    expect(disabled.status).toBe(200);
    expect((await disabled.json()).enabled).toBe(false);
  });

  it("only one POST returns a validated executable-code-free animation plan", async () => {
    const d = deps();
    const res = await handleDotAliveAnimationHttp(request(), d);
    expect(res.status).toBe(200);
    const value = await res.json();
    expect(value.plan.format).toBe("dot-animated-answer");
    expect(value.plan.actions[0].kind).toBe("flow");
    expect(value.scientificallyVerified).toBe(false);
    expect(value.persisted).toBe(false);
    expect(value.modelGenerated).toBe(true);
    expect(value).not.toHaveProperty("apiKey");
    expect(value).not.toHaveProperty("html");
    expect(d.generate).toHaveBeenCalledTimes(1);
    expect((await handleDotAliveAnimationHttp(request(), d)).status).toBe(429);
    expect(d.generate).toHaveBeenCalledTimes(1);
  });

  it("fails closed on production, missing key and disabled flags", async () => {
    for (const flags of [
      { enabled: false },
      { isDevelopment: false },
      { apiKey: "" },
      { model: "" },
    ]) {
      const d = { ...deps(), ...flags };
      const res = await handleDotAliveAnimationHttp(request(), d);
      expect(res.status).toBe(403);
      expect(d.generate).not.toHaveBeenCalled();
    }
  });

  it("rejects foreign origin, forwarded host, bad media type and input tricks", async () => {
    const bad = [
      request({ topic }, { origin: "https://outside.example" }),
      request({ topic }, { host: "127.0.0.1:9999" }),
      request({ topic }, { "x-forwarded-host": "remote.example" }),
      request({ topic }, { "sec-fetch-site": "cross-site" }),
      request({ topic }, { "content-type": "text/plain" }),
      request({ topic: "<script>evil</script>" }),
      request({ topic, apiKey: "attacker-secret" }),
      request({ topic, model: "provider-selected" }),
      request({ topic: "x".repeat(121) }),
      request({ topic }, {}, "https://example.com/api/ai/alive/animate"),
      request({ topic }, {}, "http://127.0.0.1:3000/api/ai/alive"),
    ];
    for (const r of bad) {
      const d = deps();
      expect((await handleDotAliveAnimationHttp(r, d)).ok).toBe(false);
      expect(d.generate).not.toHaveBeenCalled();
    }
  });

  it("uses loopback alias safely when Next rewrites request URL", async () => {
    const d = deps();
    const res = await handleDotAliveAnimationHttp(
      request({ topic }, {
        host: "127.0.0.1:3000",
        "x-forwarded-host": "localhost:3000",
      }, "http://localhost:3000/api/ai/alive/animate"), d,
    );
    expect(res.status).toBe(200);
  });

  it("rejects mock generated unsafe shapes and strips raw exceptions", async () => {
    const d = deps();
    const generator = vi.fn(async () => ({
      ...minimal, extraProviderCode: "alert(secret)",
    }));
    const res = await handleDotAliveAnimationHttp(request(), {
      ...d, generate: generator as unknown as typeof d.generate,
    });
    expect(res.status).toBe(502);
    const output = await res.text();
    expect(output).toContain("dot-plan-rejected");
    expect(output).not.toContain("alert(secret)");
    expect(output).not.toContain("test-key-secret");
  });

  it("sends a single Gemini JSON animation request with fixed-host key header", async () => {
    const upstream = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      expect(String(_input)).toBe(
        "https://generativelanguage.googleapis.com/v1beta/models/test-gemini:generateContent",
      );
      const headers = init?.headers as Record<string, string>;
      expect(headers["x-goog-api-key"]).toBe("test-key-secret");
      expect(String(_input)).not.toContain("test-key-secret");
      const payload = JSON.parse(init?.body as string);
      expect(payload.generationConfig.responseMimeType).toBe("application/json");
      // JSON-only mode matches the working mesh planner and avoids
      // deeply nested provider-side schemas; DOT still fully validates output.
      expect(payload.generationConfig).not.toHaveProperty("responseJsonSchema");
      expect(payload.generationConfig).not.toHaveProperty("responseSchema");
      expect(payload.systemInstruction.parts[0].text)
        .toContain("Top-level keys: format,version,id,question,answer,viewport,durationMs,objects,actions");
      expect(payload.systemInstruction.parts[0].text)
        .toContain("Each action has keys id,kind,fromId,toId,startMs,durationMs,particleCount,color,caption,curve");
      expect(payload.contents[0].parts[0].text)
        .toContain("top-level question property must exactly match");
      expect(init?.method).toBe("POST");
      return candidate(JSON.stringify(minimal));
    });
    const response = await generateDotAliveGeminiAnimation(topic, {
      apiKey: "test-key-secret",
      model: "test-gemini",
      fetchImpl: upstream as typeof fetch,
    });
    expect(response).toEqual(minimal);
    expect(upstream).toHaveBeenCalledTimes(1);
  });

  it("classifies upstream 500/502/503/504 precisely without retries or secrets", async () => {
    for (const status of [500, 502, 503, 504] as const) {
      const upstream = vi.fn(async () => new Response(null, { status }));
      await expect(generateDotAliveGeminiAnimation(topic, {
        apiKey: "test-key-secret", model: "test-gemini",
        fetchImpl: upstream as typeof fetch,
      })).rejects.toMatchObject({code: "provider-" + status});
      expect(upstream).toHaveBeenCalledTimes(1);

      const client = vi.fn(async () => Response.json({
        code: "provider-" + status,
        error: "Redacted upstream error",
      }, { status: 502 }));
      await expect(requestDotAliveAnimatedAnswer(topic, client as typeof fetch))
        .rejects.toThrow("HTTP " + status);
      expect(client).toHaveBeenCalledTimes(1);
    }
  });

  it("rejects malformed or partial upstream JSON without retry", async () => {
    const cases = [
      candidate("{}", "MAX_TOKENS"),
      candidate("{ this is not JSON"),
      candidate(JSON.stringify({ ...minimal, html: "<script/>" })),
      Response.json({ candidates: [] }),
    ];
    for (const incoming of cases) {
      const upstream = vi.fn(async () => incoming);
      await expect(generateDotAliveGeminiAnimation(topic, {
        apiKey: "test-key-secret", model: "test-gemini",
        fetchImpl: upstream as typeof fetch,
      })).rejects.toBeDefined();
      expect(upstream).toHaveBeenCalledTimes(1);
    }
  });

  it("browser readiness is free and generated responses are independently revalidated", async () => {
    const fetchReady = vi.fn<(
      input: RequestInfo | URL, init?: RequestInit,
    ) => Promise<Response>>(async () => Response.json({
      enabled: true, mode: "dot-animated-answer",
    }));
    expect(await dotAliveAnimationAiReady(fetchReady as typeof fetch)).toBe(true);
    expect(fetchReady).toHaveBeenCalledTimes(1);
    expect(fetchReady.mock.calls[0][0]).toBe("/api/ai/alive/animate");
    expect(fetchReady.mock.calls[0][1]?.method).toBe("GET");

    const response = Response.json({
      plan: minimal, mode: "dot-animated-answer",
      scientificallyVerified: false,
      modelGenerated: true,
    });
    const fetchGenerated = vi.fn(async () => response);
    const result = await requestDotAliveAnimatedAnswer(
      topic, fetchGenerated as typeof fetch,
    );
    expect(result).toEqual(minimal);
    expect(fetchGenerated).toHaveBeenCalledTimes(1);
    await expect(requestDotAliveAnimatedAnswer("hello", vi.fn(async () =>
      Response.json({
        plan: { ...minimal, autoSave: true },
        mode: "dot-animated-answer",
        scientificallyVerified: false,
        modelGenerated: true,
      })) as typeof fetch)).rejects.toThrow("independent safety validator");
  });

  it("keeps offline fast path and hides credentials from student homepage", () => {
    const home = read("components/DotAlivePreview.tsx");
    const session = read("components/DotAnimatedAnswerSession.tsx");
    const route = read("app/api/ai/alive/animate/route.ts");
    expect(home.indexOf("resolveOfflineDotAnimatedAnswer(topic)"))
      .toBeLessThan(home.indexOf("requestDotAliveAnimatedAnswer(topic)"));
    expect(home).toContain("dotAliveAnimationAiReady()");
    expect(home).toContain("animationPendingRef.current");
    expect(home).toContain("Arbitrary AI generation isn't enabled yet.");
    expect(home).toContain('source={answerOrigin}');
    expect(session).toContain("AI-generated · Unverified");
    expect(home).not.toContain("GEMINI_API_KEY");
    expect(home).not.toContain("requestDotAliveAiVisual(");
    expect(home).not.toContain("<DotAliveAiReviewSession");
    expect(route).toContain('process.env.NODE_ENV === "development"');
    expect(route).toContain("DOT_ALIVE_ANIMATION_AI_LOCAL_ENABLED");
    expect(route).not.toContain("NEXT_PUBLIC_GEMINI");
    expect(home).not.toContain("fetch(");
  });
});
