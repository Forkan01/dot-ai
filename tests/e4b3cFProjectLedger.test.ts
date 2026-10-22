import { describe, expect, it, vi } from "vitest";
import { claimGeminiProjectForTrialOffline, type GeminiTrialAuthorityReviewV1, type GeminiTrialProjectLedgerV1 } from "@/lib/exploreGeminiTrialAuthority";

const PROJECT = "a".repeat(64), REQUEST = "b".repeat(64), SESSION = "c".repeat(64);
function review(change: Record<string, unknown> = {}): GeminiTrialAuthorityReviewV1 {
  return {
    status: "authority-reviewed-offline", reason: null,
    requestDigest: REQUEST, providerProjectBindingDigest: PROJECT,
    reviewerSessionDigest: SESSION, dispatchAllowed: false,
    realIdentityVerified: false, ...change,
  } as GeminiTrialAuthorityReviewV1;
}
function ledger(backing = new Set<string>()) {
  const claimProjectOnce = vi.fn(async (project: string, request: string) => {
    if (project.length !== 64 || request.length !== 64) return false;
    if (backing.has(project)) return false;
    backing.add(project);
    return true;
  });
  return { claimProjectOnce, backing };
}

describe("E4-B3C-F RED — injected project-scoped ledger, no real storage", () => {
  it("accepts a first simulated project claim without enabling live dispatch", async () => {
    const db = ledger();
    const r = await claimGeminiProjectForTrialOffline(review(), db);
    expect(r.status).toBe("claimed-injected-ledger-offline");
    expect(r.dispatchAllowed).toBe(false);
    expect(r.durableStorageVerified).toBe(false);
    expect(db.claimProjectOnce).toHaveBeenCalledExactlyOnceWith(PROJECT, REQUEST);
  });
  it("carries only the opaque project and reviewed request digests", async () => {
    const r = await claimGeminiProjectForTrialOffline(review(), ledger());
    expect(r.status).toBe("claimed-injected-ledger-offline");
    if (r.status === "claimed-injected-ledger-offline") {
      expect(r.providerProjectBindingDigest).toBe(PROJECT);
      expect(r.requestDigest).toBe(REQUEST);
    }
  });
  it("rejects request changes under the same one-use project key", async () => {
    const db = ledger();
    const first = await claimGeminiProjectForTrialOffline(review(), db);
    const second = await claimGeminiProjectForTrialOffline(review({ requestDigest: "f".repeat(64) }), db);
    expect(first.status).toBe("claimed-injected-ledger-offline");
    expect(second.status).toBe("blocked");
    expect(db.backing.size).toBe(1);
  });
  it("simulates process restart using distinct ledger wrappers around shared backing", async () => {
    const backing = new Set<string>();
    const first = await claimGeminiProjectForTrialOffline(review(), ledger(backing));
    const second = await claimGeminiProjectForTrialOffline(review(), ledger(backing));
    expect(first.status).toBe("claimed-injected-ledger-offline");
    expect(second.status).toBe("blocked");
  });
  it("makes at most one concurrent simulated project claim", async () => {
    const db = ledger();
    const results = await Promise.all([
      claimGeminiProjectForTrialOffline(review(), db),
      claimGeminiProjectForTrialOffline(review(), db),
    ]);
    expect(results.map(r => r.status).sort()).toEqual(["blocked", "claimed-injected-ledger-offline"]);
  });
  it("blocks denied authority without calling the ledger", async () => {
    const db = ledger();
    const denied = { status: "blocked", reason: "not reviewed",
      requestDigest: null, providerProjectBindingDigest: null, reviewerSessionDigest: null,
      dispatchAllowed: false, realIdentityVerified: false } as GeminiTrialAuthorityReviewV1;
    expect((await claimGeminiProjectForTrialOffline(denied, db)).status).toBe("blocked");
    expect(db.claimProjectOnce).not.toHaveBeenCalled();
  });
  it("blocks forged authority flags", async () => {
    for (const patch of [{ dispatchAllowed: true }, { realIdentityVerified: true }, { reason: "not reviewed" }]) {
      const db = ledger();
      expect((await claimGeminiProjectForTrialOffline(review(patch), db)).status).toBe("blocked");
      expect(db.claimProjectOnce).not.toHaveBeenCalled();
    }
  });
  it("rejects malformed opaque digests before consuming the project", async () => {
    for (const patch of [
      { requestDigest: "bad" }, { reviewerSessionDigest: "bad" },
      { providerProjectBindingDigest: "bad" }, { extraField: "unexpected" },
    ]) {
      const db = ledger();
      expect((await claimGeminiProjectForTrialOffline(review(patch), db)).status).toBe("blocked");
      expect(db.claimProjectOnce).not.toHaveBeenCalled();
    }
  });
  it("requires an injected callable atomic claim interface", async () => {
    for (const fake of [null, {}, { claimProjectOnce: false }]) {
      expect((await claimGeminiProjectForTrialOffline(review(), fake as unknown as GeminiTrialProjectLedgerV1)).status).toBe("blocked");
    }
  });
  it("does not return detailed storage failures", async () => {
    const bad: GeminiTrialProjectLedgerV1 = {
      claimProjectOnce: async () => { throw new Error("internal-storage-detail"); },
    };
    const r = await claimGeminiProjectForTrialOffline(review(), bad);
    expect(r.status).toBe("blocked");
    expect(JSON.stringify(r)).not.toContain("internal-storage-detail");
  });
  it("never retries an uncertain or declined storage attempt", async () => {
    const fail = vi.fn(async () => { throw new Error("uncertain"); });
    const r = await claimGeminiProjectForTrialOffline(review(), { claimProjectOnce: fail });
    expect(r.status).toBe("blocked");
    expect(fail).toHaveBeenCalledTimes(1);
    const decline = vi.fn(async () => false);
    const d = await claimGeminiProjectForTrialOffline(review(), { claimProjectOnce: decline });
    expect(d.status).toBe("blocked");
    expect(decline).toHaveBeenCalledTimes(1);
  });
  it("has no enabled provider transport or actual persistence", async () => {
    const network = vi.spyOn(globalThis, "fetch");
    try {
      const result = await claimGeminiProjectForTrialOffline(review(), ledger());
      expect(result.dispatchAllowed).toBe(false);
      expect(network).not.toHaveBeenCalled();
    } finally {
      network.mockRestore();
    }
  });
});
