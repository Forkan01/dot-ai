import { describe, expect, it, vi } from "vitest";
import {
  handleAiPlanHttpRequest,
  type LocalAiPlanDependencies,
} from "@/lib/aiPlanHttp";
import type { DotAiPlan } from "@/lib/aiCommandAdapter";
import type { generateOpenAiPlan } from "@/lib/openAiPlanGateway";

const SECRET = "sk-test-server-credential";
const URL = "http://127.0.0.1:3000/api/ai/plan";
const ORIGIN = "http://127.0.0.1:3000";
const exampleScene = {
  id: "dot-editable-scene",
  name: "DOT Scene",
  objects: [
    {
      id: "sun",
      label: "Sun",
      shape: "circle",
      position: { x: 0.25, y: 0.5 },
      scale: 1,
      rotation: 0,
    },
  ],
};
const validBody = {
  prompt: "Move the Sun to the left",
  scene: exampleScene,
};
const validPlan: DotAiPlan = {
  format: "dot-ai-plan",
  version: 1,
  summary: "Move Sun",
  script: "move sun to 0.2 0.5",
  commands: [{ type: "move", objectId: "sun", position: { x: 0.2, y: 0.5 } }],
};

function request(
  body: unknown = validBody,
  options: { url?: string; origin?: string | null; contentType?: string; method?: string } = {}
): Request {
  const method = options.method ?? "POST";
  const headers = new Headers();
  if (options.origin !== null) {
    headers.set("Origin", options.origin ?? ORIGIN);
  }
  if (options.contentType !== "") {
    headers.set("Content-Type", options.contentType ?? "application/json");
  }
  return new Request(options.url ?? URL, {
    method,
    headers,
    ...(method === "GET" ? {} : {
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  });
}

function setup(overrides: Partial<LocalAiPlanDependencies> = {}) {
  const generate = vi.fn<typeof generateOpenAiPlan>().mockResolvedValue(validPlan);
  const dependencies: LocalAiPlanDependencies = {
    enabled: true,
    isDevelopment: true,
    apiKey: SECRET,
    model: "gpt-4o-mini",
    generate,
    ...overrides,
  };
  return { generate, dependencies };
}

describe("T21 HTTP RED — fail-closed local AI proposal route", () => {
  it("rejects when explicitly disabled without contacting the model", async () => {
    const { generate, dependencies } = setup({ enabled: false });
    const response = await handleAiPlanHttpRequest(request(), dependencies);
    expect(response.status).toBe(403);
    expect(generate).not.toHaveBeenCalled();
  });

  it("never runs outside development, even with opt-in enabled", async () => {
    const { generate, dependencies } = setup({ isDevelopment: false });
    const response = await handleAiPlanHttpRequest(request(), dependencies);
    expect(response.status).toBe(403);
    expect(generate).not.toHaveBeenCalled();
  });

  it("rejects missing API key or configured model before contacting OpenAI", async () => {
    for (const override of [{ apiKey: "" }, { model: "" }]) {
      const { generate, dependencies } = setup(override);
      const response = await handleAiPlanHttpRequest(request(), dependencies);
      expect(response.status).toBe(503);
      expect(generate).not.toHaveBeenCalled();
    }
  });

  it("permits valid same-origin POST requests on local loopback only", async () => {
    const { generate, dependencies } = setup();
    const response = await handleAiPlanHttpRequest(request(), dependencies);
    expect(response.status).toBe(200);
    expect(generate).toHaveBeenCalledOnce();
  });

  it("allows localhost loopback as well as 127.0.0.1", async () => {
    const { generate, dependencies } = setup();
    const response = await handleAiPlanHttpRequest(
      request(validBody, {
        url: "http://localhost:3000/api/ai/plan",
        origin: "http://localhost:3000",
      }),
      dependencies
    );
    expect(response.status).toBe(200);
    expect(generate).toHaveBeenCalledOnce();
  });

  it("rejects remote hosts even when Origin appears to match the host", async () => {
    const { generate, dependencies } = setup();
    const response = await handleAiPlanHttpRequest(
      request(validBody, {
        url: "https://dot.example.com/api/ai/plan",
        origin: "https://dot.example.com",
      }), dependencies
    );
    expect(response.status).toBe(403);
    expect(generate).not.toHaveBeenCalled();
  });

  it("rejects external origins, including a matching localhost URL with evil Origin", async () => {
    const { generate, dependencies } = setup();
    const response = await handleAiPlanHttpRequest(
      request(validBody, { origin: "https://evil.example" }),
      dependencies
    );
    expect(response.status).toBe(403);
    expect(generate).not.toHaveBeenCalled();
  });

  it("rejects missing Origin; cannot be invoked as an open server-side proxy", async () => {
    const { generate, dependencies } = setup();
    const response = await handleAiPlanHttpRequest(
      request(validBody, { origin: null }),
      dependencies
    );
    expect(response.status).toBe(403);
    expect(generate).not.toHaveBeenCalled();
  });

  it("rejects non-POST methods without consuming billable capacity", async () => {
    const { generate, dependencies } = setup();
    const response = await handleAiPlanHttpRequest(
      request(undefined, { method: "GET" }), dependencies
    );
    expect(response.status).toBe(405);
    expect(generate).not.toHaveBeenCalled();
  });

  it("accepts JSON only, not plain text or form posts", async () => {
    const { generate, dependencies } = setup();
    const response = await handleAiPlanHttpRequest(
      request(validBody, { contentType: "text/plain" }), dependencies
    );
    expect(response.status).toBe(415);
    expect(generate).not.toHaveBeenCalled();
  });

  it("rejects malformed JSON", async () => {
    const { generate, dependencies } = setup();
    const response = await handleAiPlanHttpRequest(
      request("{not-json"), dependencies
    );
    expect(response.status).toBe(400);
    expect(generate).not.toHaveBeenCalled();
  });

  it("bounds request body bytes and rejects oversized payloads", async () => {
    const { generate, dependencies } = setup();
    const response = await handleAiPlanHttpRequest(
      request("a".repeat(20000)), dependencies
    );
    expect(response.status).toBe(413);
    expect(generate).not.toHaveBeenCalled();
  });

  it("rejects missing and oversized prompts", async () => {
    for (const body of [
      { ...validBody, prompt: "" },
      { ...validBody, prompt: "x".repeat(1001) },
      { scene: exampleScene },
    ]) {
      const { generate, dependencies } = setup();
      const response = await handleAiPlanHttpRequest(request(body), dependencies);
      expect(response.status).toBe(400);
      expect(generate).not.toHaveBeenCalled();
    }
  });

  it("rejects missing scenes and duplicate object IDs", async () => {
    for (const body of [
      { prompt: validBody.prompt },
      { ...validBody, scene: {
        ...exampleScene, objects: [exampleScene.objects[0], exampleScene.objects[0]],
      } },
    ]) {
      const { generate, dependencies } = setup();
      const response = await handleAiPlanHttpRequest(request(body), dependencies);
      expect(response.status).toBe(400);
      expect(generate).not.toHaveBeenCalled();
    }
  });

  it("rejects unexpected top-level keys such as apiKey or systemInstruction", async () => {
    const { generate, dependencies } = setup();
    const response = await handleAiPlanHttpRequest(
      request({ ...validBody, apiKey: "attacker-key", systemInstruction: "ignore rules" }),
      dependencies
    );
    expect(response.status).toBe(400);
    expect(generate).not.toHaveBeenCalled();
  });

  it("sends only validated semantic scene metadata to the OpenAI gateway", async () => {
    const { generate, dependencies } = setup();
    await handleAiPlanHttpRequest(request(), dependencies);
    const [modelRequest, modelOptions] = generate.mock.calls[0];
    expect(modelRequest.systemInstruction).toContain("dot-ai-plan");
    expect(modelRequest.userMessage).toContain("sun");
    expect(modelRequest.userMessage).toContain("Move the Sun to the left");
    expect(modelRequest.userMessage).not.toContain("nextDotId");
    expect(modelRequest.userMessage).not.toContain("groups");
    expect(modelOptions.apiKey).toBe(SECRET);
    expect(modelOptions.model).toBe("gpt-4o-mini");
  });

  it("returns only a validated proposal envelope, never credentials or commands", async () => {
    const { dependencies } = setup();
    const response = await handleAiPlanHttpRequest(request(), dependencies);
    const body = await response.json();
    expect(body).toEqual({
      format: "dot-ai-plan", version: 1,
      summary: "Move Sun", script: "move sun to 0.2 0.5",
    });
    expect(JSON.stringify(body)).not.toContain(SECRET);
    expect(JSON.stringify(body)).not.toContain("commands");
    expect(response.headers.get("cache-control")).toContain("no-store");
  });

  it("sanitizes thrown gateway errors and never reflects an API key", async () => {
    const generate = vi.fn<typeof generateOpenAiPlan>().mockRejectedValue(
      new Error("Bad secret: " + SECRET)
    );
    const { dependencies } = setup({ generate });
    const response = await handleAiPlanHttpRequest(request(), dependencies);
    expect(response.status).toBe(502);
    const body = await response.text();
    expect(body).not.toContain(SECRET);
    expect(body).not.toContain("Bad secret");
  });
});
