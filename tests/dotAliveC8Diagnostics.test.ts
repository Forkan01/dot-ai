import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  DotAliveGeminiFailure,
  generateDotAliveGeminiVisualPlan,
} from "../lib/dotAliveGeminiVisualSearch";
import { createDotAliveAiGate, handleDotAliveAiHttp } from "../lib/dotAliveAiHttp";
import { amSyntheticPlan } from "../lib/syntheticVisualPlans";

const url = "http://127.0.0.1:3000/api/ai/alive";
const data = { topic: "The water cycle", intent: "explore" };
function request() {
  return new Request(url, {
    method: "POST",
    headers: {
      origin: "http://127.0.0.1:3000",
      host: "127.0.0.1:3000",
      "content-type": "application/json",
    },
    body: JSON.stringify(data),
  });
}
function fakeGemini(result: unknown, status = 200) {
  const fetchImpl = vi.fn(async () =>
    Response.json(result, { status })) as unknown as typeof fetch;
  return fetchImpl;
}
const options = {
  apiKey: "testing-key-not-real",
  model: "fake-model",
};

describe("C8A redacted failure classification and model check", () => {
  it.each([
    [400, "provider-400"], [401, "provider-401"], [403, "provider-403"],
    [404, "provider-404"], [429, "provider-429"], [503, "provider-5xx"],
  ] as const)("classifies provider HTTP %i without disclosing content", async (status, code) => {
    const fake = fakeGemini({
      error: { message: "sensitive provider details must not be echoed" },
    }, status);
    await expect(generateDotAliveGeminiVisualPlan(data.topic, {
      ...options, fetchImpl: fake,
    })).rejects.toMatchObject({ code });
    expect(fake).toHaveBeenCalledTimes(1);
  });

  it("distinguishes safe schema/config HTTP 400 categories without returning raw provider messages", async () => {
    for (const [message, code] of [
      [
        "INVALID_ARGUMENT: responseJsonSchema exceeded complexity: PRIVATE-STRING",
        "provider-schema-400",
      ],
      [
        "INVALID_ARGUMENT: generationConfig.maxOutputTokens invalid: PRIVATE-STRING",
        "provider-request-400",
      ],
      [
        "INVALID_ARGUMENT: unspecified PRIVATE-STRING",
        "provider-400",
      ],
    ]) {
      const fake = fakeGemini({ error: { message } }, 400);
      try {
        await generateDotAliveGeminiVisualPlan(data.topic, {
          ...options, fetchImpl: fake,
        });
        throw new Error("Expected the mocked provider to reject");
      } catch (error) {
        expect(error).toBeInstanceOf(DotAliveGeminiFailure);
        expect(error).toMatchObject({ code });
        expect(String(error)).not.toContain("PRIVATE-STRING");
        expect(String(error)).not.toContain("testing-key-not-real");
      }
      expect(fake).toHaveBeenCalledTimes(1);
    }
  });

  it("classifies a truncated Gemini output without exposing JSON", async () => {
    const fake = fakeGemini({
      candidates: [{
        finishReason: "MAX_TOKENS",
        content: { parts: [{ text: "{}" }] },
      }],
    });
    await expect(generateDotAliveGeminiVisualPlan(data.topic, {
      ...options, fetchImpl: fake,
    })).rejects.toMatchObject({ code: "response-incomplete" });
    expect(fake).toHaveBeenCalledTimes(1);
  });

  it("classifies structurally invalid plans separately", async () => {
    const fake = fakeGemini({
      candidates: [{
        finishReason: "STOP",
        content: { parts: [{
          text: JSON.stringify({ ...amSyntheticPlan("water-cycle"), autoSave: true }),
        }] },
      }],
    });
    await expect(generateDotAliveGeminiVisualPlan(data.topic, {
      ...options, fetchImpl: fake,
    })).rejects.toMatchObject({ code: "dot-plan-rejected" });
    expect(fake).toHaveBeenCalledTimes(1);
  });

  it("returns a redacted diagnostic code without provider output or secrets", async () => {
    const generator = vi.fn(async () => {
      throw new DotAliveGeminiFailure("provider-404");
    });
    const response = await handleDotAliveAiHttp(request(), {
      enabled: true, isDevelopment: true,
      apiKey: "never-display-this", model: "fake-model",
      gate: createDotAliveAiGate(),
      now: () => 1000,
      generate: generator,
    });
    expect(response.status).toBe(502);
    const text = await response.text();
    expect(text).toContain('"code":"provider-404"');
    expect(text).not.toContain("never-display-this");
    expect(text).not.toContain("fake-model");
    expect(generator).toHaveBeenCalledTimes(1);
  });

  it("metadata checker requires local opt-in, never generates or logs a key", () => {
    const script = readFileSync(
      resolve(process.cwd(), "scripts/dot-alive-model-check.mjs"), "utf8",
    );
    expect(script).toContain('method: "GET"');
    expect(script).toContain('"x-goog-api-key": apiKey');
    expect(script).toContain("supportedGenerationMethods");
    expect(script).toContain("process.argv.length !== 2");
    expect(script).toContain("generationRequests: 0");
    expect(script).not.toContain('method: "POST"');
    expect(script).not.toContain("process.stdout.write(apiKey)");
    expect(script).not.toContain("JSON.stringify(process.env)");
  });
});
