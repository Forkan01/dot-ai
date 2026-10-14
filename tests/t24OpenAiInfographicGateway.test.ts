import { describe, expect, it, vi } from "vitest";
import { generateOpenAiInfographicPlan } from "@/lib/openAiInfographicGateway";
import { buildInfographicAiRequest } from "@/lib/infographicAiPlanning";
import { createEditableInfographicDemoLayer, createAuthoredInfographicFrame } from "@/lib/infographicAuthoringDemo";
import type { DotAiRequest } from "@/lib/aiCommandAdapter";
import type { OpenAiGatewayOptions } from "@/lib/openAiPlanGateway";

const SECRET = "sk-private-t24m-test-only";
const ENDPOINT = "https://api.openai.com/v1/responses";
const model = "gpt-4o-mini";
const original = createEditableInfographicDemoLayer();
const scene = createAuthoredInfographicFrame(0, 800, 600, original).scene;
const request: DotAiRequest = buildInfographicAiRequest("Explain feedback control", original, scene);
const plan = {
  format: "dot-infographic-ai-plan",
  version: 1,
  summary: "Explain the control loop",
  diagram: { kind: "process-flow", title: "Control", steps: ["Measure", "Correct"] },
} as const;
const compare = {
  format: "dot-infographic-ai-plan",
  version: 1,
  summary: "Compare signal representations",
  diagram: { kind: "comparison", title: "Signals", left: "Analog", right: "Digital" },
} as const;

function output(text = JSON.stringify(plan), status = "completed"): Response {
  return new Response(JSON.stringify({
    status,
    output: [{
      type: "message", role: "assistant",
      content: [{ type: "output_text", text }],
    }],
  }), { status: 200 });
}
function mock(response = output()) {
  const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(response);
  const options: OpenAiGatewayOptions = { apiKey: SECRET, model, fetchImpl };
  return { fetchImpl, options };
}

describe("T24-M RED — separate server-side semantic infographic model gateway", () => {
  it("sends exactly one POST to the pinned OpenAI Responses endpoint", async () => {
    const { fetchImpl, options } = mock();
    expect(await generateOpenAiInfographicPlan(request, options)).toEqual(plan);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl.mock.calls[0][0]).toBe(ENDPOINT);
    expect(fetchImpl.mock.calls[0][1]?.method).toBe("POST");
  });

  it("keeps API credentials only in the authorization header", async () => {
    const { fetchImpl, options } = mock();
    await generateOpenAiInfographicPlan(request, options);
    const init = fetchImpl.mock.calls[0][1]!;
    const headers = new Headers(init.headers);
    expect(headers.get("authorization")).toBe("Bearer " + SECRET);
    expect(headers.get("content-type")).toMatch(/application\/json/i);
    expect(String(init.body)).not.toContain(SECRET);
    expect(init.credentials).toBe("omit");
  });

  it("passes immutable system instructions and user data as separate roles", async () => {
    const { fetchImpl, options } = mock();
    await generateOpenAiInfographicPlan(request, options);
    const body = JSON.parse(String(fetchImpl.mock.calls[0][1]?.body));
    expect(body.input).toEqual([
      { role: "system", content: request.systemInstruction },
      { role: "user", content: request.userMessage },
    ]);
    expect(body.tools).toBeUndefined();
  });

  it("uses a strict structured-output schema for infographic plans, not DOT commands", async () => {
    const { fetchImpl, options } = mock();
    await generateOpenAiInfographicPlan(request, options);
    const body = JSON.parse(String(fetchImpl.mock.calls[0][1]?.body));
    expect(body.text.format.type).toBe("json_schema");
    expect(body.text.format.strict).toBe(true);
    const schema = JSON.stringify(body.text.format.schema);
    expect(schema).toContain("dot-infographic-ai-plan");
    expect(schema).toContain("process-flow");
    expect(schema).toContain("comparison");
    expect(schema).not.toContain('"script"');
  });

  it("disables provider storage, redirects, caches, cookies and tools", async () => {
    const { fetchImpl, options } = mock();
    await generateOpenAiInfographicPlan(request, options);
    const init = fetchImpl.mock.calls[0][1]!;
    const body = JSON.parse(String(init.body));
    expect(body.store).toBe(false);
    expect(body.max_output_tokens).toBeGreaterThan(0);
    expect(body.max_output_tokens).toBeLessThanOrEqual(2048);
    expect(body.tools).toBeUndefined();
    expect(init.cache).toBe("no-store");
    expect(init.redirect).toBe("error");
    expect(init.credentials).toBe("omit");
  });

  it("validates comparison responses into the exact T24-L plan envelope", async () => {
    const { options } = mock(output(JSON.stringify(compare)));
    expect(await generateOpenAiInfographicPlan(request, options)).toEqual(compare);
  });

  it("rejects old DOT script plans and executable model output", async () => {
    const { options } = mock(output(JSON.stringify({
      format: "dot-ai-plan", version: 1, summary: "Delete", script: "delete earth",
    })));
    await expect(generateOpenAiInfographicPlan(request, options)).rejects.toThrow();
  });

  it("rejects forged auto approval and unknown nested fields", async () => {
    const { options } = mock(output(JSON.stringify({
      ...plan, autoApply: true,
      diagram: { ...plan.diagram, execute: "something" },
    })));
    await expect(generateOpenAiInfographicPlan(request, options)).rejects.toThrow();
  });

  it("rejects refusal, incomplete and extra provider messages", async () => {
    const { options } = mock(output(JSON.stringify(plan), "incomplete"));
    await expect(generateOpenAiInfographicPlan(request, options)).rejects.toThrow();
    const multiple = new Response(JSON.stringify({
      status: "completed",
      output: [
        { type: "message", role: "assistant", content: [{ type: "output_text", text: JSON.stringify(plan) }] },
        { type: "message", role: "assistant", content: [{ type: "output_text", text: JSON.stringify(plan) }] },
      ],
    }), { status: 200 });
    await expect(generateOpenAiInfographicPlan(request, mock(multiple).options))
      .rejects.toThrow();
  });

  it("rejects malformed, empty and huge upstream responses", async () => {
    for (const response of [
      new Response("broken", { status: 200 }),
      new Response("", { status: 200 }),
      new Response("x".repeat(65537), { status: 200 }),
    ]) {
      await expect(generateOpenAiInfographicPlan(request, mock(response).options))
        .rejects.toThrow();
    }
  });

  it("rejects upstream errors without reflecting provider secrets", async () => {
    const { options } = mock(new Response(SECRET, { status: 429 }));
    await expect(generateOpenAiInfographicPlan(request, options))
      .rejects.not.toThrow(SECRET);
    await expect(generateOpenAiInfographicPlan(request, options))
      .rejects.toThrow();
  });

  it("validates bounded gateway configuration before any provider call", async () => {
    const { fetchImpl, options } = mock();
    for (const invalid of [
      { ...options, apiKey: "" },
      { ...options, model: "" },
      { ...options, timeoutMs: 0 },
      { ...options, timeoutMs: -10 },
      { ...options, timeoutMs: 300001 },
    ]) {
      await expect(generateOpenAiInfographicPlan(request, invalid)).rejects.toThrow();
    }
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("rejects oversized or malformed request instructions and context", async () => {
    const { fetchImpl, options } = mock();
    await expect(generateOpenAiInfographicPlan({
      systemInstruction: "x".repeat(8001), userMessage: "{}",
    }, options)).rejects.toThrow();
    await expect(generateOpenAiInfographicPlan({
      ...request, userMessage: "x".repeat(12001),
    }, options)).rejects.toThrow();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("handles offline transport errors without leaking upstream exceptions", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockRejectedValue(new Error(SECRET));
    await expect(generateOpenAiInfographicPlan(request, { apiKey: SECRET, model, fetchImpl }))
      .rejects.not.toThrow(SECRET);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
