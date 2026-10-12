import { describe, expect, it, vi } from "vitest";
import { requestLocalDotAiPlan } from "@/lib/aiClientPlan";
import type { MultiObjectScene } from "@/lib/multiObjectScenes";

const scene: MultiObjectScene = {
  id: "dot-editable-scene",
  name: "DOT Scene",
  objects: [{
    id: "sun",
    label: "Sun",
    shape: "circle",
    position: { x: 0.25, y: 0.5 },
    scale: 1,
    rotation: 0,
  }],
};

const plan = {
  format: "dot-ai-plan",
  version: 1,
  summary: "Move the Sun",
  script: "move sun to 0.2 0.5",
};

function mockResponse(status = 200, data: unknown = plan) {
  const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
    new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json" },
    })
  );
  return fetchImpl;
}

describe("T21 RED — browser-safe DOT AI plan client", () => {
  it("POSTs to the fixed relative same-origin endpoint only", async () => {
    const fetchImpl = mockResponse();
    await requestLocalDotAiPlan("Move sun", scene, { fetchImpl });
    expect(fetchImpl).toHaveBeenCalledOnce();
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe("/api/ai/plan");
    expect(init?.method).toBe("POST");
    expect(init?.cache).toBe("no-store");
    expect(init?.credentials).toBe("same-origin");
  });

  it("sends only an allowlisted semantic scene and user prompt, never particles", async () => {
    const fetchImpl = mockResponse();
    const extra = {
      ...scene,
      objects: [{
        ...scene.objects[0],
        groups: [{ dots: [{ id: 999, x: 42, targetX: 13 }] }],
        nextDotId: 987,
      }],
      groups: [{ dots: [{ id: 1234, x: 1 }] }],
      nextDotId: 1234,
      apiKey: "NEVER_SEND",
    };
    await requestLocalDotAiPlan("Move the Sun", extra, { fetchImpl });
    const body = JSON.parse(String(fetchImpl.mock.calls[0][1]?.body));
    expect(Object.keys(body).sort()).toEqual(["prompt", "scene"]);
    expect(body.prompt).toBe("Move the Sun");
    expect(body.scene).toEqual(scene);
    expect(JSON.stringify(body)).not.toMatch(/groups|dots|nextDotId|apiKey|NEVER_SEND/);
  });

  it("never sends arbitrary model, system instructions, or a bearer header", async () => {
    const fetchImpl = mockResponse();
    await requestLocalDotAiPlan("Add a circle", scene, { fetchImpl });
    const init = fetchImpl.mock.calls[0][1]!;
    expect(JSON.stringify(init.body)).not.toMatch(/systemInstruction|model|apiKey/);
    expect(new Headers(init.headers).get("authorization")).toBeNull();
    expect(new Headers(init.headers).get("content-type")).toMatch(/application\/json/i);
  });

  it("accepts only strictly validated T20 plan envelopes", async () => {
    const fetchImpl = mockResponse();
    const response = await requestLocalDotAiPlan("Move sun", scene, { fetchImpl });
    expect(JSON.parse(response)).toEqual(plan);
  });

  it("rejects model output with invalid commands or unexpected fields", async () => {
    for (const invalid of [
      { ...plan, script: "run arbitrary JS" },
      { ...plan, autoApply: true },
      { ...plan, version: 3 },
    ]) {
      await expect(requestLocalDotAiPlan(
        "Move sun", scene, { fetchImpl: mockResponse(200, invalid) }
      )).rejects.toThrow();
    }
  });

  it("rejects invalid prompts and oversized scene data without making requests", async () => {
    const fetchImpl = mockResponse();
    for (const prompt of ["", " ", "x".repeat(1001)]) {
      await expect(requestLocalDotAiPlan(prompt, scene, { fetchImpl }))
        .rejects.toThrow();
    }
    const oversized: MultiObjectScene = {
      ...scene,
      objects: Array.from({ length: 129 }, (_, i) => ({
        ...scene.objects[0],
        id: "dot-" + i,
      })),
    };
    await expect(requestLocalDotAiPlan(
      "add a dot", oversized, { fetchImpl }
    )).rejects.toThrow();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("reports disabled local API without echoing server response bodies", async () => {
    const secret = "DO_NOT_EXPOSE_PROVIDER_TOKEN";
    const fetchImpl = mockResponse(403, { error: secret });
    await expect(requestLocalDotAiPlan(
      "Move sun", scene, { fetchImpl }
    )).rejects.toThrow(/disabled|local/i);
    try {
      await requestLocalDotAiPlan("Move sun", scene, { fetchImpl });
    } catch (error) {
      expect(String(error)).not.toContain(secret);
    }
  });

  it("sanitizes provider errors and network exceptions", async () => {
    const fetchImpl = mockResponse(502, { error: "sk-private-secret" });
    await expect(requestLocalDotAiPlan(
      "Move sun", scene, { fetchImpl }
    )).rejects.toThrow(/AI|request/i);
    const throwing = vi.fn<typeof fetch>().mockRejectedValue(
      new Error("Network exception sk-private-secret")
    );
    let failure = "";
    try {
      await requestLocalDotAiPlan("Move sun", scene, { fetchImpl: throwing });
    } catch (error) {
      failure = String(error);
    }
    expect(failure).not.toContain("sk-private-secret");
  });

  it("passes the AbortSignal and never executes commands client-side", async () => {
    const fetchImpl = mockResponse();
    const abortController = new AbortController();
    await requestLocalDotAiPlan("Move sun", scene, {
      fetchImpl,
      signal: abortController.signal,
    });
    const init = fetchImpl.mock.calls[0][1]!;
    expect(init.signal).toBe(abortController.signal);
    expect(typeof init.body).toBe("string");
  });

  it("rejects malformed or oversized HTTP responses before preview", async () => {
    const malformed = vi.fn<typeof fetch>().mockResolvedValue(
      new Response("{", { status: 200 })
    );
    await expect(requestLocalDotAiPlan(
      "Move sun", scene, { fetchImpl: malformed }
    )).rejects.toThrow();

    const oversized = vi.fn<typeof fetch>().mockResolvedValue(
      new Response("x".repeat(17000), { status: 200 })
    );
    await expect(requestLocalDotAiPlan(
      "Move sun", scene, { fetchImpl: oversized }
    )).rejects.toThrow();
  });
});
