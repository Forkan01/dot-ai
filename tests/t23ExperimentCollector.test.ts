import { describe, expect, it, vi } from "vitest";
import {
  collectDotAiExperiment,
  getDotAiCollectedResponse,
  type DotAiCollectionOptions,
} from "@/lib/aiExperimentCollector";
import { prepareDotAiExperiment } from "@/lib/aiExperimentProtocol";

const study = () => prepareDotAiExperiment({
  model: "research-model-v1",
  runId: "t23-collector-001",
});

const sampleText = JSON.stringify({
  format: "dot-ai-plan",
  version: 1,
  summary: "Collected mock output",
  script: "add dot at 0.5 0.5",
});

const authorized = {
  mode: "collect",
  authorizeRequests: true,
} as const;

describe("T23-B RED — bounded, opt-in sequential response collection", () => {
  it("defaults to dry-run, with zero requests and all 16 samples skipped", async () => {
    const provider = vi.fn(async () => sampleText);
    const result = await collectDotAiExperiment(study(), { provider });
    expect(result).toMatchObject({
      schemaVersion: "dot-ai-collection-v1",
      benchmarkVersion: "dot-ai-benchmark-v1",
      model: "research-model-v1",
      runId: "t23-collector-001",
      mode: "dry-run",
      planned: 16,
      attempted: 0,
      received: 0,
      failed: 0,
      skipped: 16,
    });
    expect(result.samples).toHaveLength(16);
    expect(result.samples.every((s) => s.status === "skipped")).toBe(true);
    expect(provider).not.toHaveBeenCalled();
  });

  it("does not invoke a supplied provider without explicit authorization", async () => {
    const provider = vi.fn(async () => sampleText);
    await expect(collectDotAiExperiment(study(), {
      mode: "collect",
      provider,
    })).rejects.toThrow(/authoriz|approv|opt-in|permission/i);
    expect(provider).not.toHaveBeenCalled();
  });

  it("cannot collect without an injected provider, even after authorization", async () => {
    await expect(collectDotAiExperiment(study(), {
      ...authorized,
    })).rejects.toThrow(/provider|callback/i);
  });

  it("runs every approved callback sequentially in the frozen task order", async () => {
    const seen: string[] = [];
    let inFlight = 0;
    let peak = 0;
    const provider = vi.fn(async (task: { sampleId: string }) => {
      inFlight++;
      peak = Math.max(peak, inFlight);
      seen.push(task.sampleId);
      await Promise.resolve();
      inFlight--;
      return sampleText;
    });
    const protocol = study();
    const result = await collectDotAiExperiment(protocol, {
      ...authorized, provider,
    });
    expect(peak).toBe(1);
    expect(provider).toHaveBeenCalledTimes(16);
    expect(seen).toEqual(protocol.tasks.map((t) => t.sampleId));
    expect(result).toMatchObject({
      mode: "collect", planned: 16, attempted: 16,
      received: 16, failed: 0, skipped: 0,
    });
    expect(result.samples.every((s) => s.status === "received")).toBe(true);
  });

  it("stores untrusted plan text in private memory without parsing or applying it", async () => {
    const unparsed = "This is unparseable JSON from a mock provider";
    const result = await collectDotAiExperiment(study(), {
      ...authorized,
      provider: async () => unparsed,
    });
    expect(result.received).toBe(16);
    expect(result.samples[0].status).toBe("received");
    expect(getDotAiCollectedResponse(
      result, "T22-V1-CREATE-01:r1"
    )).toBe(unparsed);
    expect(getDotAiCollectedResponse(result, "does-not-exist")).toBeUndefined();
  });

  it("never exposes raw model text in enumerable or JSON report metadata", async () => {
    const sensitive = "private-provider-output-not-for-export-123";
    const result = await collectDotAiExperiment(study(), {
      ...authorized, provider: async () => sensitive,
    });
    expect(Object.keys(result.samples[0]).sort()).toEqual([
      "caseId", "sampleId", "status", "trial",
    ]);
    expect(JSON.stringify(result)).not.toContain(sensitive);
    expect(getDotAiCollectedResponse(result, result.samples[0].sampleId))
      .toBe(sensitive);
  });

  it("isolates thrown provider messages and continues without automatic retries", async () => {
    const secret = "PRIVATE_UPSTREAM_TOKEN_NEVER_LOG";
    let calls = 0;
    const result = await collectDotAiExperiment(study(), {
      ...authorized,
      provider: async () => {
        calls++;
        if (calls === 1) throw new Error(secret);
        return sampleText;
      },
    });
    expect(calls).toBe(16);
    expect(result).toMatchObject({
      attempted: 16, received: 15, failed: 1, skipped: 0,
    });
    expect(result.samples[0].status).toBe("provider-error");
    expect(result.samples[1].status).toBe("received");
    expect(JSON.stringify(result)).not.toContain(secret);
    expect(getDotAiCollectedResponse(result, result.samples[0].sampleId))
      .toBeUndefined();
  });

  it("rejects nontext, blank or oversized provider results without retaining them", async () => {
    let calls = 0;
    const result = await collectDotAiExperiment(study(), {
      ...authorized,
      provider: async () => {
        calls++;
        if (calls === 1) return { notAPlan: true };
        if (calls === 2) return "";
        if (calls === 3) return "x".repeat(16385);
        return sampleText;
      },
    });
    expect(result).toMatchObject({
      attempted: 16, received: 13, failed: 3, skipped: 0,
    });
    expect(result.samples.slice(0, 3).map((s) => s.status))
      .toEqual(["invalid-response", "invalid-response", "invalid-response"]);
    for (const item of result.samples.slice(0, 3)) {
      expect(getDotAiCollectedResponse(result, item.sampleId))
        .toBeUndefined();
    }
  });

  it("stops after timeout and never starts an overlapping request", async () => {
    let active = 0;
    let calls = 0;
    let aborted = false;
    const result = await collectDotAiExperiment(study(), {
      ...authorized,
      timeoutMs: 35,
      provider: async (_task, signal) => {
        calls++;
        active++;
        signal.addEventListener("abort", () => {
          aborted = true;
          active--;
        }, { once: true });
        return new Promise(() => {});
      },
    });
    expect(calls).toBe(1);
    expect(active).toBe(0);
    expect(aborted).toBe(true);
    expect(result).toMatchObject({
      attempted: 1, received: 0, failed: 1, skipped: 15,
    });
    expect(result.samples[0].status).toBe("timed-out");
    expect(result.samples.slice(1).every((s) => s.status === "skipped")).toBe(true);
  });

  it("does nothing when the study was cancelled before starting", async () => {
    const controller = new AbortController();
    controller.abort();
    const provider = vi.fn(async () => sampleText);
    const result = await collectDotAiExperiment(study(), {
      ...authorized, provider, signal: controller.signal,
    });
    expect(result.attempted).toBe(0);
    expect(result.skipped).toBe(16);
    expect(provider).not.toHaveBeenCalled();
  });

  it("stops when the experiment is cancelled and skips remaining tasks", async () => {
    const controller = new AbortController();
    let calls = 0;
    const result = await collectDotAiExperiment(study(), {
      ...authorized, signal: controller.signal,
      provider: async () => {
        calls++;
        controller.abort();
        return sampleText;
      },
    });
    expect(calls).toBe(1);
    expect(result.attempted).toBe(1);
    expect(result.skipped).toBe(15);
    expect(result.samples[0].status).toBe("cancelled");
    expect(result.received).toBe(0);
  });

  it("refuses forged or tampered manifests before ever calling a provider", async () => {
    const provider = vi.fn(async () => sampleText);
    const protocol = study();
    const bad = [
      { ...protocol, tasks: [...protocol.tasks].reverse() },
      { ...protocol, plannedRequests: 49 },
      { ...protocol, validatorCaseIds: [] },
      { ...protocol, tasks: protocol.tasks.map((task, i) =>
        i === 0 ? { ...task, request: {
          ...task.request,
          userMessage: "sneaked answer",
        } } : task) },
    ];
    for (const changed of bad) {
      await expect(collectDotAiExperiment(changed, {
        ...authorized, provider,
      })).rejects.toThrow(/protocol|manifest|study|invalid|tamper/i);
    }
    expect(provider).not.toHaveBeenCalled();
  });

  it("checks options and time limits before invoking callbacks", async () => {
    const provider = vi.fn(async () => sampleText);
    const bad: unknown[] = [
      { ...authorized, provider, timeoutMs: 0 },
      { ...authorized, provider, timeoutMs: 60001 },
      { ...authorized, provider, timeoutMs: 1.5 },
      { ...authorized, provider, mode: "run-live" },
      { ...authorized, provider, apiKey: "sk-not-allowed" },
      { ...authorized, provider, baseUrl: "https://example.org" },
      { ...authorized, provider, autoApply: true },
    ];
    for (const value of bad) {
      await expect(collectDotAiExperiment(
        study(), value as DotAiCollectionOptions
      )).rejects.toThrow();
    }
    expect(provider).not.toHaveBeenCalled();
  });

  it("honors a two-trial manifest with 32 separately identified responses", async () => {
    const protocol = prepareDotAiExperiment({
      model: "research-model-v1",
      runId: "t23-collector-001",
      trials: 2,
      maxRequests: 32,
    });
    const result = await collectDotAiExperiment(protocol, {
      ...authorized, provider: async () => sampleText,
    });
    expect(result).toMatchObject({
      planned: 32, attempted: 32, received: 32, failed: 0, skipped: 0,
    });
    expect(result.samples[0].sampleId).toBe("T22-V1-CREATE-01:r1");
    expect(result.samples[16].sampleId).toBe("T22-V1-CREATE-01:r2");
    expect(result.samples[31].sampleId).toBe("T22-V1-SEMANTIC-02:r2");
    expect(new Set(result.samples.map((s) => s.sampleId)).size).toBe(32);
  });

  it("keeps synthetic baseline text out of collected samples and never fetches", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const result = await collectDotAiExperiment(study());
    expect(result.samples).toHaveLength(16);
    for (const item of result.samples) {
      expect(getDotAiCollectedResponse(result, item.sampleId)).toBeUndefined();
    }
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
