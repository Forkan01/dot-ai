import { describe, expect, it, vi } from "vitest";
import { requestLocalInfographicAiPlan } from "@/lib/infographicAiClient";
import { createEditableInfographicDemoLayer, createAuthoredInfographicFrame } from "@/lib/infographicAuthoringDemo";
import type { DotInfographicLayerV1 } from "@/lib/infographicScene";

const layer = () => createEditableInfographicDemoLayer();
const scene = () => createAuthoredInfographicFrame(0, 800, 600, layer()).scene;
const plan = {
  format: "dot-infographic-ai-plan",
  version: 1,
  summary: "Show feedback",
  diagram: { kind: "process-flow", title: "Control", steps: ["Measure", "Adjust"] },
};
function mock(status = 200, body: unknown = plan) {
  return vi.fn<typeof fetch>().mockResolvedValue(new Response(
    JSON.stringify(body), {
      status, headers: { "Content-Type": "application/json" },
    }
  ));
}
const request = (fetchImpl = mock()) =>
  requestLocalInfographicAiPlan("Explain feedback", scene(), layer(), { fetchImpl });

describe("T24-M UI RED — browser-safe infographic generation transport", () => {
  it("posts only to the fixed relative infographic route, never to a model provider", async () => {
    const fetchImpl = mock();
    await request(fetchImpl);
    expect(fetchImpl).toHaveBeenCalledOnce();
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe("/api/ai/infographic");
    expect(init?.method).toBe("POST");
    expect(init?.cache).toBe("no-store");
    expect(init?.redirect).toBe("error");
    expect(init?.credentials).toBe("same-origin");
  });

  it("sends only prompt, semantic scene and validated infographic layer", async () => {
    const fetchImpl = mock();
    await request(fetchImpl);
    const body = JSON.parse(String(fetchImpl.mock.calls[0][1]?.body));
    expect(Object.keys(body).sort()).toEqual(["infographic", "prompt", "scene"]);
    expect(body.prompt).toBe("Explain feedback");
    expect(body.scene.objects.map((obj: { id: string }) => obj.id)).toEqual(["sun", "earth"]);
    expect(body.infographic.nodes.some((node: { id: string }) => node.id === "lesson-heading")).toBe(true);
  });

  it("allowlists fields and excludes particle internals, private keys, and client-specified model", async () => {
    const original = scene();
    const contaminated = {
      ...original, secret: "PRIVATE_KEY", nextDotId: 77,
      groups: [{ dots: [{ targetX: 2, targetY: 3 }] }],
      objects: original.objects.map((object) => ({
        ...object, apiKey: "PRIVATE_KEY",
      })),
    };
    const fetchImpl = mock();
    await requestLocalInfographicAiPlan("Show a flow", contaminated, layer(), { fetchImpl });
    const init = fetchImpl.mock.calls[0][1]!;
    const body = String(init.body);
    for (const name of ["PRIVATE_KEY", "nextDotId", "groups", "targetX", "targetY",
      "apiKey", "systemInstruction", "OPENAI_MODEL"]) {
      expect(body).not.toContain(name);
    }
    expect(new Headers(init.headers).get("authorization")).toBeNull();
  });

  it("returns canonical strictly parsed v1 AI infographic plan JSON, not an applied edit", async () => {
    expect(JSON.parse(await request())).toEqual(plan);
  });

  it("rejects unknown fields, executable plans and legacy DOT command scripts", async () => {
    for (const body of [
      { ...plan, autoApply: true },
      { format: "dot-ai-plan", version: 1, summary: "Oops", script: "delete earth" },
      { ...plan, diagram: { ...plan.diagram, code: "eval" } },
    ]) {
      await expect(request(mock(200, body))).rejects.toThrow();
    }
  });

  it("rejects blank, oversized and non-string prompts without calling fetch", async () => {
    const fetchImpl = mock();
    for (const prompt of ["", "  ", "x".repeat(1001), 3, null]) {
      await expect(requestLocalInfographicAiPlan(prompt as string, scene(), layer(), { fetchImpl }))
        .rejects.toThrow(/prompt|request|invalid/i);
    }
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("rejects unknown primitive references and malformed infographic layers before sending", async () => {
    const fetchImpl = mock();
    const bad: DotInfographicLayerV1 = {
      nodes: [{
        kind: "primitive-ref", id: "bad-ref", objectId: "missing",
        role: "illustration",
      }],
      links: [],
    };
    await expect(requestLocalInfographicAiPlan("Show dots", scene(), bad, { fetchImpl }))
      .rejects.toThrow();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("rejects more than 128 scene objects and oversized context before sending", async () => {
    const fetchImpl = mock();
    const original = scene();
    const huge = {
      ...original,
      objects: Array.from({ length: 129 }, (_, i) => ({
        ...original.objects[0], id: "many-" + i,
      })),
    };
    await expect(requestLocalInfographicAiPlan("Describe", huge, layer(), { fetchImpl }))
      .rejects.toThrow();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("does not echo HTTP response errors, credentials or provider secrets", async () => {
    const secret = "sk-DO_NOT_LEAK";
    const fetchImpl = mock(403, { error: secret });
    await expect(request(fetchImpl)).rejects.toThrow(/disabled|local|unavailable/i);
    try {
      await request(fetchImpl);
    } catch (error) {
      expect(String(error)).not.toContain(secret);
    }
  });

  it("sanitizes provider errors and network exception text", async () => {
    const secret = "sk-NETWORK_SECRET";
    await expect(request(mock(502, { error: secret }))).rejects.toThrow(/AI|planning|request/i);
    const network = vi.fn<typeof fetch>().mockRejectedValue(new Error(secret));
    try {
      await request(network);
      throw new Error("expected rejection");
    } catch (error) {
      expect(String(error)).not.toContain(secret);
    }
  });

  it("honors an injected AbortSignal and returns a cancellation error without leaking exceptions", async () => {
    const controller = new AbortController();
    controller.abort();
    const fetchImpl = vi.fn<typeof fetch>().mockRejectedValue(new Error("AbortError with secret"));
    await expect(requestLocalInfographicAiPlan("Explain", scene(), layer(), {
      fetchImpl, signal: controller.signal,
    })).rejects.toThrow(/cancel/i);
    if (fetchImpl.mock.calls.length) {
      expect(fetchImpl.mock.calls[0][1]?.signal).toBe(controller.signal);
    }
  });

  it("rejects malformed, empty and oversized HTTP results before preview", async () => {
    for (const raw of ["{", "", "x".repeat(16385)]) {
      const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response(raw, { status: 200 }));
      await expect(request(fetchImpl)).rejects.toThrow();
    }
  });

  it("does not mutate the original layer or scene or automatically approve", async () => {
    const originalScene = scene(), originalLayer = layer();
    const snapshot = JSON.stringify({ originalScene, originalLayer });
    const fetchImpl = mock();
    await requestLocalInfographicAiPlan("Explain", originalScene, originalLayer, { fetchImpl });
    expect(JSON.stringify({ originalScene, originalLayer })).toBe(snapshot);
    expect(fetchImpl).toHaveBeenCalledOnce();
  });
});
