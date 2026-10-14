import { describe, expect, it, vi } from "vitest";
import { createInfographicAiGenerationSession } from "@/lib/infographicAiGenerationSession";
import { createEditableInfographicDemoLayer, createAuthoredInfographicFrame } from "@/lib/infographicAuthoringDemo";

const layer = () => createEditableInfographicDemoLayer();
const scene = () => createAuthoredInfographicFrame(0, 800, 600, layer()).scene;
const goodPlan = JSON.stringify({
  format: "dot-infographic-ai-plan", version: 1,
  summary: "Signal flow",
  diagram: { kind: "process-flow", title: "Control", steps: ["Sense", "Act"] },
});
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((a, b) => { resolve = a; reject = b; });
  return { promise, resolve, reject };
}

describe("T24-M UI RED — cancellation and stale-generation protection", () => {
  it("delivers a completed proposal for preview without approving or modifying a scene", async () => {
    const onProposal = vi.fn(), onStatus = vi.fn();
    const request = vi.fn().mockResolvedValue(goodPlan);
    const original = layer(), before = JSON.stringify(original);
    const session = createInfographicAiGenerationSession({
      currentRevision: () => before,
      onProposal, onStatus, request,
    });
    await session.generate("Explain", scene(), original);
    expect(onProposal).toHaveBeenCalledExactlyOnceWith(goodPlan);
    expect(onStatus).toHaveBeenCalledWith("generating");
    expect(onStatus).toHaveBeenLastCalledWith("ready");
    expect(JSON.stringify(original)).toBe(before);
  });

  it("suppresses an earlier response when a newer generation starts", async () => {
    const first = deferred<string>(), second = deferred<string>();
    const requests = vi.fn().mockImplementationOnce(() => first.promise)
      .mockImplementationOnce(() => second.promise);
    const onProposal = vi.fn();
    const session = createInfographicAiGenerationSession({
      currentRevision: () => "same", request: requests,
      onProposal, onStatus: vi.fn(),
    });
    const a = session.generate("First", scene(), layer());
    const b = session.generate("Second", scene(), layer());
    second.resolve(goodPlan);
    await b;
    first.resolve(JSON.stringify({ malicious: true }));
    await a;
    expect(onProposal).toHaveBeenCalledExactlyOnceWith(goodPlan);
  });

  it("aborts the previous signal when a second request begins", async () => {
    const one = deferred<string>(), two = deferred<string>();
    const request = vi.fn().mockImplementationOnce(() => one.promise)
      .mockImplementationOnce(() => two.promise);
    const session = createInfographicAiGenerationSession({
      currentRevision: () => "1", request,
      onProposal: vi.fn(), onStatus: vi.fn(),
    });
    const a = session.generate("A", scene(), layer());
    const priorSignal = request.mock.calls[0][3].signal as AbortSignal;
    const b = session.generate("B", scene(), layer());
    expect(priorSignal.aborted).toBe(true);
    two.resolve(goodPlan); one.resolve(goodPlan);
    await Promise.all([a, b]);
  });

  it("Cancel stops a pending result even when transport ignores AbortSignal", async () => {
    const d = deferred<string>(), onProposal = vi.fn(), onStatus = vi.fn();
    const request = vi.fn().mockReturnValue(d.promise);
    const session = createInfographicAiGenerationSession({
      currentRevision: () => "revision",
      request, onProposal, onStatus,
    });
    const work = session.generate("Explain", scene(), layer());
    const signal = request.mock.calls[0][3].signal as AbortSignal;
    session.cancel();
    expect(signal.aborted).toBe(true);
    d.resolve(goodPlan);
    await work;
    expect(onProposal).not.toHaveBeenCalled();
    expect(onStatus).toHaveBeenLastCalledWith("canceled");
  });

  it("rejects a response when semantic revision changes while generating", async () => {
    const d = deferred<string>(), onProposal = vi.fn(), onStatus = vi.fn();
    let revision = "before";
    const session = createInfographicAiGenerationSession({
      currentRevision: () => revision,
      request: vi.fn().mockReturnValue(d.promise),
      onProposal, onStatus,
    });
    const work = session.generate("Explain", scene(), layer());
    revision = "after-edit";
    d.resolve(goodPlan);
    await work;
    expect(onProposal).not.toHaveBeenCalled();
    expect(onStatus).not.toHaveBeenLastCalledWith("ready");
  });

  it("dispose permanently blocks late results and subsequent generation", async () => {
    const d = deferred<string>(), onProposal = vi.fn();
    const session = createInfographicAiGenerationSession({
      currentRevision: () => "v1",
      request: vi.fn().mockReturnValue(d.promise),
      onProposal, onStatus: vi.fn(),
    });
    const running = session.generate("A", scene(), layer());
    session.dispose();
    d.resolve(goodPlan);
    await running;
    expect(onProposal).not.toHaveBeenCalled();
    await expect(session.generate("B", scene(), layer())).rejects.toThrow(/disposed|closed|cancel/i);
  });

  it("never exposes a rejected provider secret or emits a proposal on transport failure", async () => {
    const onProposal = vi.fn(), onStatus = vi.fn();
    const session = createInfographicAiGenerationSession({
      currentRevision: () => "v1",
      request: vi.fn().mockRejectedValue(new Error("sk-provider-token-private")),
      onProposal, onStatus,
    });
    await session.generate("Explain", scene(), layer());
    expect(onProposal).not.toHaveBeenCalled();
    expect(onStatus).toHaveBeenLastCalledWith("error");
    expect(JSON.stringify(onStatus.mock.calls)).not.toContain("sk-provider-token-private");
  });
});
