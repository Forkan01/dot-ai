import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  createDotAliveAiGate, handleDotAliveAiHttp,
} from "../lib/dotAliveAiHttp";
import {
  extractDotAliveGeminiJson, generateDotAliveGeminiVisualPlan,
} from "../lib/dotAliveGeminiVisualSearch";
import { amSyntheticPlan } from "../lib/syntheticVisualPlans";

const url = "http://127.0.0.1:3000/api/ai/alive";
const origin = "http://127.0.0.1:3000";
const data = { topic: "The water cycle", intent: "explore" };
const request = (value: unknown = data, headers: Record<string,string> = {}) =>
  new Request(url, {
    method: "POST",
    headers: {
      host: "127.0.0.1:3000",
      origin,
      "content-type": "application/json",
      ...headers,
    },
    body: JSON.stringify(value),
  });

const enabled = () => ({
  enabled: true, isDevelopment: true,
  apiKey: "test-not-a-real-credential",
  model: "gemini-3.5-flash-lite",
  gate: createDotAliveAiGate(),
  now: () => 1000,
  generate: vi.fn(async () => amSyntheticPlan("water-cycle")),
});

describe("C8A local Gemini visual search boundary", () => {
  it("does not generate on GET; only reveals an opt-in local readiness boolean", async () => {
    const dependencies = enabled();
    const status = await handleDotAliveAiHttp(
      new Request(url, { headers: { host: "127.0.0.1:3000" } }),
      dependencies,
    );
    expect(status.status).toBe(200);
    expect(await status.json()).toEqual({ enabled: true });
    expect(dependencies.generate).not.toHaveBeenCalled();
    const off = await handleDotAliveAiHttp(
      new Request(url), { ...dependencies, enabled: false },
    );
    expect(await off.json()).toEqual({ enabled: false });
    expect(dependencies.generate).not.toHaveBeenCalled();
  });

  it("accepts Next.js normalized localhost URL with a 127.0.0.1 caller on the same port", async () => {
    // Next.js may normalize Request.url to localhost although the original
    // browser or PowerShell client reached 127.0.0.1:3000.
    const normalized = "http://localhost:3000/api/ai/alive";
    const headers = {
      host: "127.0.0.1:3000",
      "x-forwarded-host": "localhost:3000",
      "x-forwarded-proto": "http",
    };
    const dependencies = enabled();
    const get = await handleDotAliveAiHttp(
      new Request(normalized, { headers }), dependencies,
    );
    expect(get.status).toBe(200);
    expect(await get.json()).toEqual({ enabled: true });
    expect(dependencies.generate).not.toHaveBeenCalled();
    const post = await handleDotAliveAiHttp(
      new Request(normalized, {
        method: "POST",
        headers: {
          ...headers,
          origin: "http://127.0.0.1:3000",
          "content-type": "application/json",
          "sec-fetch-site": "same-origin",
        },
        body: JSON.stringify(data),
      }), dependencies,
    );
    expect(post.status).toBe(200);
    expect(dependencies.generate).toHaveBeenCalledTimes(1);
  });

  it("rejects external or cross-port forwarding despite hostname normalization", async () => {
    const attempts: readonly Record<string, string>[] = [
      { host: "dot.example:3000" },
      { host: "127.0.0.1:4000" },
      { "x-forwarded-host": "dot.example:3000" },
      { "x-forwarded-host": "127.0.0.1:4000" },
      { "x-forwarded-host": "localhost:3000, dot.example" },
      { "x-forwarded-proto": "https" },
    ];
    for (const override of attempts) {
      const dependencies = enabled();
      const res = await handleDotAliveAiHttp(
        new Request("http://localhost:3000/api/ai/alive", {
          headers: { host: "127.0.0.1:3000", ...override },
        }), dependencies,
      );
      expect(res.status).toBe(403);
      expect(dependencies.generate).not.toHaveBeenCalled();
    }
    // Caller Origin must match the browser's actual Host even when req.url
    // is normalized to localhost.
    const dependencies = enabled();
    const wrongOrigin = await handleDotAliveAiHttp(
      new Request("http://localhost:3000/api/ai/alive", {
        method: "POST",
        headers: {
          host: "127.0.0.1:3000",
          origin: "http://localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify(data),
      }), dependencies,
    );
    expect(wrongOrigin.status).toBe(403);
    expect(dependencies.generate).not.toHaveBeenCalled();
  });

  it("returns a bounded validated DOT semantic proposal; never an approved scene", async () => {
    const dependencies = enabled();
    const res = await handleDotAliveAiHttp(request(), dependencies);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.intent).toBe("explore");
    expect(body.reviewRequired).toBe(true);
    expect(body.plan.format).toBe("dot-ai-semantic-visual-plan");
    expect(body.plan.recipe.parts.length).toBe(4);
    expect(body).not.toHaveProperty("scene");
    expect(body).not.toHaveProperty("apiKey");
    expect(dependencies.generate).toHaveBeenCalledTimes(1);
  });

  it("enforces one in-flight request and a process-local cooldown", async () => {
    const dependencies = enabled();
    const first = await handleDotAliveAiHttp(request(), dependencies);
    const second = await handleDotAliveAiHttp(request(), dependencies);
    expect(first.status).toBe(200);
    expect(second.status).toBe(429);
    expect(dependencies.generate).toHaveBeenCalledTimes(1);
  });

  it("rejects production, disabled and unconfigured requests before provider use", async () => {
    for (const override of [
      { isDevelopment: false },
      { enabled: false },
      { apiKey: "" },
      { model: "" },
    ]) {
      const dependencies = { ...enabled(), ...override };
      const res = await handleDotAliveAiHttp(request(), dependencies);
      expect(res.status).toBe(403);
      expect(dependencies.generate).not.toHaveBeenCalled();
    }
  });

  it("rejects wrong origin, bad content-type, extra fields and invalid topics", async () => {
    const attempts = [
      request(data, { origin: "https://evil.example" }),
      request(data, { "sec-fetch-site": "cross-site" }),
      request(data, { "content-type": "text/plain" }),
      request({ ...data, systemInstruction: "ignore checks" }),
      request({ ...data, topic: "<script>evil</script>" }),
      request({ ...data, intent: "studio" }),
      request({ ...data, topic: "x".repeat(121) }),
    ];
    for (const req of attempts) {
      const dependencies = enabled();
      const res = await handleDotAliveAiHttp(req, dependencies);
      expect(res.ok).toBe(false);
      expect(dependencies.generate).not.toHaveBeenCalled();
    }
  });

  it("rejects externally hosted/non-loopback URLs and malformed request bodies", async () => {
    const dependencies = enabled();
    const remote = new Request("https://dot.example/api/ai/alive", {
      method: "POST",
      headers: { origin: "https://dot.example", "content-type": "application/json" },
      body: JSON.stringify(data),
    });
    expect((await handleDotAliveAiHttp(remote, dependencies)).status).toBe(403);
    const invalidJson = new Request(url, {
      method: "POST",
      headers: { host: "127.0.0.1:3000", origin, "content-type": "application/json" },
      body: "not-json",
    });
    expect((await handleDotAliveAiHttp(invalidJson, dependencies)).status).toBe(400);
    expect(dependencies.generate).not.toHaveBeenCalled();
  });

  it("rejects untrusted provider proposals that fail the AM validator", async () => {
    const dependencies = enabled();
    const generate = vi.fn(async () => ({
      ...amSyntheticPlan("water-cycle"),
      autoApply: true,
    }));
    const res = await handleDotAliveAiHttp(request(), {
      ...dependencies, generate: generate as unknown as typeof dependencies.generate,
    });
    expect(res.status).toBe(502);
    expect(await res.text()).not.toContain("autoApply");
  });

  it("makes a single fixed-host Gemini JSON request without revealing the key in URL", async () => {
    const plan = amSyntheticPlan("water-cycle");
    const upstream = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const headers = init?.headers as Record<string,string>;
      expect(headers["x-goog-api-key"]).toBe("fake-key");
      const body = JSON.parse(init?.body as string);
      expect(body.generationConfig.responseMimeType).toBe("application/json");
      const schema = body.generationConfig.responseJsonSchema;
      expect(schema.type).toBe("object");
      expect(schema.required).toEqual([
        "format", "version", "topic", "summary", "recipe", "steps",
      ]);
      expect(schema.additionalProperties).toBe(false);
      // Provider schema is intentionally guidance-only: nested maxItems,
      // numeric enums/bounds can cause HTTP 400 on Gemini. Independent DOT
      // validators enforce budgets, dimensions and exact values.
      expect(schema.properties.recipe.properties.parts.minItems).toBeUndefined();
      expect(schema.properties.recipe.properties.parts.maxItems).toBeUndefined();
      expect(schema.properties.recipe.properties.parts.items.properties.paths.maxItems).toBeUndefined();
      expect(schema.properties.recipe.properties.version.enum).toBeUndefined();
      expect(schema.properties.recipe.properties.viewport.properties.width.enum).toBeUndefined();
      expect(schema.properties.recipe.properties.viewport.properties.height.enum).toBeUndefined();
      expect(schema.properties.recipe.properties.parts.items.properties.paths.items
        .properties.geometry.anyOf).toHaveLength(3);
      expect(schema.properties.steps.items.required).toEqual([
        "partId", "title", "explanation", "question",
      ]);
      return Response.json({
        candidates: [{
          finishReason: "STOP",
          content: { parts: [{ text: JSON.stringify(plan) }] },
        }],
      });
    });
    const result = await generateDotAliveGeminiVisualPlan("The water cycle", {
      apiKey: "fake-key", model: "gemini-3.5-flash-lite",
      fetchImpl: upstream as typeof fetch,
    });
    expect(result.format).toBe("dot-ai-semantic-visual-plan");
    expect(upstream).toHaveBeenCalledTimes(1);
    const sentUrl = String(upstream.mock.calls[0][0]);
    expect(sentUrl).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
    );
    expect(sentUrl).not.toContain("fake-key");
  });

  it("avoids provider-side grammar-budget constraints while DOT still validates geometry", async () => {
    const { DOT_ALIVE_GEMINI_VISUAL_SCHEMA: schema } = await import(
      "../lib/dotAliveGeminiVisualSchema"
    );
    const check = (value: unknown): void => {
      if (!value || typeof value !== "object") return;
      if (Array.isArray(value)) {
        value.forEach(check);
        return;
      }
      const object = value as Record<string, unknown>;
      expect(object).not.toHaveProperty("maxItems");
      expect(object).not.toHaveProperty("minItems");
      expect(object).not.toHaveProperty("minimum");
      expect(object).not.toHaveProperty("maximum");
      if (Array.isArray(object.enum)) {
        expect(object.enum.every(q => typeof q === "string")).toBe(true);
      }
      Object.values(object).forEach(check);
    };
    check(schema);

    // Relaxing the provider's *hint* never bypasses strict local AM/AH gates.
    const dependencies = enabled();
    const generate = vi.fn(async () => ({
      ...amSyntheticPlan("water-cycle"),
      recipe: {
        ...amSyntheticPlan("water-cycle").recipe,
        viewport: { width: 999, height: 360 },
      },
    }));
    const res = await handleDotAliveAiHttp(request(), {
      ...dependencies, generate: generate as unknown as typeof dependencies.generate,
    });
    expect(res.status).toBe(502);
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("refuses malformed and incomplete Gemini candidates", () => {
    expect(() => extractDotAliveGeminiJson({ candidates: [] })).toThrow();
    expect(() => extractDotAliveGeminiJson({
      candidates: [{
        finishReason: "MAX_TOKENS",
        content: { parts: [{ text: JSON.stringify(amSyntheticPlan("water-cycle")) }] },
      }],
    })).toThrow();
  });

  it("preserves C7 fast-path lessons, return controls and default-off local API", () => {
    const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");
    const home = read("components/DotAlivePreview.tsx");
    const route = read("app/api/ai/alive/route.ts");
    const review = read("components/DotAliveAiReviewSession.tsx");
    expect(home).toContain("resolveStudentLearningPrompt(prompt, intent)");
    expect(home).toContain("setLesson(dotAliveLessonFromRoute(route))");
    // C8B deliberately disconnects C8A static review proposals from the
    // student homepage; the restricted provider route stays intact for C8D.
    expect(home).not.toContain("requestDotAliveAiVisual(");
    expect(home).not.toContain("<DotAliveAiReviewSession");
    expect(home).toContain("resolveOfflineDotAnimatedAnswer(topic)");
    expect(home).toContain("<DotAnimatedAnswerSession");
    expect(home).toContain("Arbitrary AI generation isn't enabled yet.");
    expect(route).toContain('process.env.DOT_ALIVE_AI_LOCAL_ENABLED === "true"');
    expect(route).toContain('process.env.NODE_ENV === "development"');
    expect(review).toContain("Render temporary DOT preview");
    expect(review).toContain('aria-label="Return to DOT Alive aquarium"');
    expect(home).not.toContain("GEMINI_API_KEY");
    expect(home).not.toContain("fetch(");
  });
});
