import { describe, expect, it, vi } from "vitest";
import {
  generateOpenAiPlan,
  type OpenAiGatewayOptions,
} from "@/lib/openAiPlanGateway";
import type { DotAiRequest } from "@/lib/aiCommandAdapter";

const SECRET = "sk-local-private-test-credential";
const ENDPOINT = "https://api.openai.com/v1/responses";
const model = "gpt-4o-mini";

const request: DotAiRequest = {
  systemInstruction: "Convert a user's request into an exact dot-ai-plan JSON object.",
  userMessage: JSON.stringify({
    userRequest: "Create a circle in the center",
    scene: { id: "solar", name: "Solar System", objects: [] },
  }),
};

function planJson(script = "add circle at 0.5 0.5"): string {
  return JSON.stringify({
    format: "dot-ai-plan",
    version: 1,
    summary: "Add a circle",
    script,
  });
}

function providerResponse(output: string = planJson()): Response {
  return new Response(JSON.stringify({
    id: "resp_mock_t21",
    status: "completed",
    output: [{
      id: "msg_mock_t21",
      type: "message",
      role: "assistant",
      content: [{ type: "output_text", text: output }],
    }],
  }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

function mockGateway(response = providerResponse()) {
  const fetcher = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => response);
  const options: OpenAiGatewayOptions = {
    apiKey: SECRET,
    model,
    fetchImpl: fetcher as typeof fetch,
  };
  return { fetcher, options };
}

describe("T21 RED — secure, bounded OpenAI Responses gateway", () => {
  it("sends a POST only to the fixed OpenAI Responses endpoint", async () => {
    const { fetcher, options } = mockGateway();
    await generateOpenAiPlan(request, options);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0][0]).toBe(ENDPOINT);
    expect(fetcher.mock.calls[0][1]?.method).toBe("POST");
  });

  it("sends credentials only as a bearer header, never in the model input", async () => {
    const { fetcher, options } = mockGateway();
    await generateOpenAiPlan(request, options);
    const init = fetcher.mock.calls[0][1]!;
    const headers = new Headers(init.headers);
    expect(headers.get("authorization")).toBe("Bearer " + SECRET);
    expect(headers.get("content-type")).toMatch(/application\/json/i);
    expect(JSON.stringify(init.body)).not.toContain(SECRET);
    expect(init.credentials).not.toBe("include");
  });

  it("keeps static instructions and user data as separate role messages", async () => {
    const { fetcher, options } = mockGateway();
    await generateOpenAiPlan(request, options);
    const body = JSON.parse(String(fetcher.mock.calls[0][1]?.body));
    expect(body.model).toBe(model);
    expect(body.input).toEqual([
      { role: "system", content: request.systemInstruction },
      { role: "user", content: request.userMessage },
    ]);
    expect(body.store).toBe(false);
    expect(body.max_output_tokens).toBeGreaterThan(0);
    expect(body.max_output_tokens).toBeLessThanOrEqual(2048);
    expect(body.tools).toBeUndefined();
  });

  it("enforces the exact T20 plan envelope via JSON-schema structured output", async () => {
    const { fetcher, options } = mockGateway();
    await generateOpenAiPlan(request, options);
    const body = JSON.parse(String(fetcher.mock.calls[0][1]?.body));
    expect(body.text.format.type).toBe("json_schema");
    expect(body.text.format.strict).toBe(true);
    const schema = body.text.format.schema;
    expect(schema.type).toBe("object");
    expect(schema.additionalProperties).toBe(false);
    expect(schema.required.sort()).toEqual(["format", "script", "summary", "version"]);
    expect(Object.keys(schema.properties).sort())
      .toEqual(["format", "script", "summary", "version"]);
  });

  it("returns only a T20-validated DOT plan, never provider credentials", async () => {
    const { options } = mockGateway();
    const result = await generateOpenAiPlan(request, options);
    expect(result.format).toBe("dot-ai-plan");
    expect(result.script).toBe("add circle at 0.5 0.5");
    expect(result.commands).toEqual([
      { type: "add", shape: "circle", position: { x: 0.5, y: 0.5 } },
    ]);
    expect(JSON.stringify(result)).not.toContain(SECRET);
  });

  it("rejects missing credentials or model before attempting any fetch", async () => {
    const { fetcher, options } = mockGateway();
    for (const override of [
      { apiKey: "" },
      { apiKey: "  " },
      { model: "" },
      { model: "  " },
    ]) {
      await expect(generateOpenAiPlan(
        request, { ...options, ...override }
      )).rejects.toThrow();
    }
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("rejects oversized or invalid model inputs before fetching", async () => {
    const { fetcher, options } = mockGateway();
    for (const bad of [
      { ...request, userMessage: "x".repeat(12001) },
      { ...request, systemInstruction: "" },
      { ...request, userMessage: " " },
      { ...request, userMessage: null as unknown as string },
    ]) {
      await expect(generateOpenAiPlan(bad, options)).rejects.toThrow();
    }
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("sanitizes upstream 429 errors and does not copy provider response details", async () => {
    const upstream = new Response(JSON.stringify({
      error: { message: "Do not expose user account details or " + SECRET },
    }), { status: 429 });
    const { options } = mockGateway(upstream);
    let errorMessage = "";
    try {
      await generateOpenAiPlan(request, options);
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : String(error);
    }
    expect(errorMessage).toMatch(/429/);
    expect(errorMessage).not.toContain(SECRET);
    expect(errorMessage).not.toContain("user account details");
  });

  it("rejects malformed JSON from the provider without returning raw content", async () => {
    const { options } = mockGateway(new Response("{ invalid JSON", { status: 200 }));
    await expect(generateOpenAiPlan(request, options)).rejects.toThrow();
  });

  it("rejects model-produced text that fails the T20/T19 command grammar", async () => {
    const { options } = mockGateway(providerResponse(planJson("delete imaginary-id")));
    // A syntactically valid delete is a proposal; it is checked against
    // real scene IDs in the existing T20 preview approval phase.
    const proposed = await generateOpenAiPlan(request, options);
    expect(proposed.commands[0].type).toBe("delete");

    const second = mockGateway(providerResponse(planJson("execute shell rm -rf")));
    await expect(generateOpenAiPlan(request, second.options)).rejects.toThrow();
  });

  it("rejects model refusals or missing structured output text", async () => {
    const refusing = new Response(JSON.stringify({
      status: "completed",
      output: [{
        type: "message",
        role: "assistant",
        content: [{ type: "refusal", refusal: "cannot comply" }],
      }],
    }), { status: 200 });
    const missing = new Response(JSON.stringify({
      status: "completed", output: [],
    }), { status: 200 });
    for (const response of [refusing, missing]) {
      const { options } = mockGateway(response);
      await expect(generateOpenAiPlan(request, options)).rejects.toThrow();
    }
  });

  it("rejects incomplete responses instead of accepting partial plans", async () => {
    const response = new Response(JSON.stringify({
      status: "incomplete",
      incomplete_details: { reason: "max_output_tokens" },
      output: [{
        type: "message",
        content: [{ type: "output_text", text: planJson() }],
      }],
    }), { status: 200 });
    const { options } = mockGateway(response);
    await expect(generateOpenAiPlan(request, options)).rejects.toThrow();
  });

  it("rejects ambiguous multiple output messages to avoid executing mixed plans", async () => {
    const response = new Response(JSON.stringify({
      status: "completed",
      output: [
        { type: "message", role: "assistant",
          content: [{ type: "output_text", text: planJson() }] },
        { type: "message", role: "assistant",
          content: [{ type: "output_text", text: planJson("delete sun") }] },
      ],
    }), { status: 200 });
    const { options } = mockGateway(response);
    await expect(generateOpenAiPlan(request, options)).rejects.toThrow();
  });

  it("attaches an abort signal to the provider fetch", async () => {
    const { fetcher, options } = mockGateway();
    await generateOpenAiPlan(request, options);
    const signal = fetcher.mock.calls[0][1]?.signal;
    expect(signal).toBeInstanceOf(AbortSignal);
  });

  it("rejects invalid or unbounded timeout settings without a provider call", async () => {
    const { fetcher, options } = mockGateway();
    for (const timeoutMs of [0, -1, Infinity, 300001]) {
      await expect(generateOpenAiPlan(
        request, { ...options, timeoutMs }
      )).rejects.toThrow();
    }
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("does not expose secret details if the provider fetch throws", async () => {
    const fetcher = vi.fn(async () => {
      throw new Error("Network unavailable, token " + SECRET);
    });
    let errorMessage = "";
    try {
      await generateOpenAiPlan(request, {
        apiKey: SECRET,
        model,
        fetchImpl: fetcher as typeof fetch,
      });
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : String(error);
    }
    expect(fetcher).toHaveBeenCalledOnce();
    expect(errorMessage).not.toContain(SECRET);
  });
});
