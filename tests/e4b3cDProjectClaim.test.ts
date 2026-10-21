import { describe, expect, it, vi } from "vitest";
import {
  claimGeminiTrialProjectOffline,
  type GeminiProjectTrialLedgerV1,
  type GeminiTrialConsentV1,
  type GeminiTrialPreflightResultV1,
} from "@/lib/exploreGeminiTrialPreflight";

const DIGEST = "b".repeat(64);
const PROJECT = "private-dot-trial-demo";
function checklist(change: Partial<Extract<GeminiTrialPreflightResultV1, {status: "checklist-ready-offline"}>> = {}): GeminiTrialPreflightResultV1 {
  return {
    status: "checklist-ready-offline", reason: null,
    projectAlias: PROJECT, requestDigest: DIGEST,
    dispatchAllowed: false, providerVerified: false,
    ...change,
  };
}
function consent(change: Partial<GeminiTrialConsentV1> = {}): GeminiTrialConsentV1 {
  return {
    reviewedRequestDigest: DIGEST,
    adultDeveloperExplicitApproval: true,
    confirmExactlyOnePotentialCall: true,
    issuedAtEpochMs: 100_000,
    nowEpochMs: 101_000,
    expiresAtEpochMs: 120_000,
    ...change,
  };
}
function ledger() {
  const claimed = new Set<string>();
  const claimProjectOnce = vi.fn(async (alias: string): Promise<boolean> => {
    if (claimed.has(alias)) return false;
    claimed.add(alias);
    return true;
  });
  return { claimProjectOnce, claimed };
}
const BLOCKED: GeminiTrialPreflightResultV1 = {
  status: "blocked", reason: "not reviewed", requestDigest: null,
  projectAlias: null, dispatchAllowed: false, providerVerified: false,
};

describe("E4-B3C-D RED — offline project-wide durable-claim contract", () => {
  it("claims a single reviewed synthetic project only for the first approved offline attempt", async () => {
    const shared = ledger();
    const result = await claimGeminiTrialProjectOffline(checklist(), consent(), shared);
    expect(result.status).toBe("claimed-offline");
    expect(result.dispatchAllowed).toBe(false);
    expect(shared.claimProjectOnce).toHaveBeenCalledExactlyOnceWith(PROJECT);
    if (result.status === "claimed-offline") {
      expect(result.requestDigest).toBe(DIGEST);
      expect(result.projectAlias).toBe(PROJECT);
    }
  });
  it("uses a project-level claim, not a digest-only claim that a changed body could bypass", async () => {
    const shared = ledger();
    const first = await claimGeminiTrialProjectOffline(checklist(), consent(), shared);
    const newDigest = "c".repeat(64);
    const second = await claimGeminiTrialProjectOffline(
      checklist({ requestDigest: newDigest }),
      consent({ reviewedRequestDigest: newDigest }), shared,
    );
    expect(first.status).toBe("claimed-offline");
    expect(second.status).toBe("blocked");
    expect(shared.claimed.size).toBe(1);
  });
  it("blocks replay even with a distinct caller sharing the same injected ledger", async () => {
    const shared = ledger();
    const first = await claimGeminiTrialProjectOffline(checklist(), consent(), shared);
    const second = await claimGeminiTrialProjectOffline(checklist(), consent(), shared);
    expect(first.status).toBe("claimed-offline");
    expect(second.status).toBe("blocked");
  });
  it("lets at most one concurrent request win an atomic shared ledger claim", async () => {
    const shared: GeminiProjectTrialLedgerV1 = ledger();
    const results = await Promise.all([
      claimGeminiTrialProjectOffline(checklist(), consent(), shared),
      claimGeminiTrialProjectOffline(checklist(), consent(), shared),
    ]);
    expect(results.map(r => r.status).sort()).toEqual(["blocked", "claimed-offline"]);
    expect(results.every(r => r.dispatchAllowed === false)).toBe(true);
  });
  it("rejects a blocked or falsely provider-verified preflight before touching storage", async () => {
    for (const value of [
      BLOCKED,
      checklist({ providerVerified: true as unknown as false }),
      checklist({ dispatchAllowed: true as unknown as false }),
    ]) {
      const store = ledger();
      expect((await claimGeminiTrialProjectOffline(value, consent(), store)).status).toBe("blocked");
      expect(store.claimProjectOnce).not.toHaveBeenCalled();
    }
  });
  it("refuses both absent adult approval and absent one-call confirmation", async () => {
    for (const change of [
      { adultDeveloperExplicitApproval: false },
      { confirmExactlyOnePotentialCall: false },
    ]) {
      const store = ledger();
      expect((await claimGeminiTrialProjectOffline(checklist(), consent(change), store)).status)
        .toBe("blocked");
      expect(store.claimProjectOnce).not.toHaveBeenCalled();
    }
  });
  it("blocks a changed reviewed request digest without consulting storage", async () => {
    const store = ledger();
    const result = await claimGeminiTrialProjectOffline(
      checklist(), consent({ reviewedRequestDigest: "c".repeat(64) }), store,
    );
    expect(result.status).toBe("blocked");
    expect(store.claimProjectOnce).not.toHaveBeenCalled();
  });
  it("rejects malformed, expired or untrusted simulated approval timestamps", async () => {
    for (const change of [
      { issuedAtEpochMs: 120_000 },
      { nowEpochMs: 120_001 },
      { expiresAtEpochMs: 101_000 },
      { nowEpochMs: NaN },
      { expiresAtEpochMs: Infinity },
      { issuedAtEpochMs: -10 },
      { issuedAtEpochMs: 100_000.5 },
      { expiresAtEpochMs: 100_000 + 60 * 60 * 1000 },
    ]) {
      const store = ledger();
      expect((await claimGeminiTrialProjectOffline(checklist(), consent(change), store)).status)
        .toBe("blocked");
      expect(store.claimProjectOnce).not.toHaveBeenCalled();
    }
  });
  it("rejects invalid project alias or nonhex request digest", async () => {
    for (const candidate of [
      checklist({ projectAlias: "../other" }),
      checklist({ projectAlias: "" }),
      checklist({ requestDigest: "not-a-digest" }),
    ]) {
      const store = ledger();
      expect((await claimGeminiTrialProjectOffline(candidate, consent(), store)).status)
        .toBe("blocked");
      expect(store.claimProjectOnce).not.toHaveBeenCalled();
    }
  });
  it("fails closed and redacts arbitrary injected ledger storage errors", async () => {
    const broken: GeminiProjectTrialLedgerV1 = {
      claimProjectOnce: async () => { throw Error("PRIVATE_STORAGE_ACCOUNT_NUMBER"); },
    };
    const result = await claimGeminiTrialProjectOffline(checklist(), consent(), broken);
    expect(result.status).toBe("blocked");
    expect(JSON.stringify(result)).not.toContain("PRIVATE_STORAGE_ACCOUNT_NUMBER");
  });
  it("does not automatically retry a failed or ambiguous ledger claim", async () => {
    const claimProjectOnce = vi.fn(async (): Promise<boolean> => {
      throw new Error("uncertain persistence outcome");
    });
    const result = await claimGeminiTrialProjectOffline(
      checklist(), consent(), { claimProjectOnce },
    );
    expect(result.status).toBe("blocked");
    expect(claimProjectOnce).toHaveBeenCalledTimes(1);
  });
  it("never authorizes HTTP dispatch even when an injected fake ledger allows reservation", async () => {
    const network = vi.spyOn(globalThis, "fetch");
    try {
      const result = await claimGeminiTrialProjectOffline(checklist(), consent(), ledger());
      expect(result.status).toBe("claimed-offline");
      expect(result.dispatchAllowed).toBe(false);
      expect(network).not.toHaveBeenCalled();
      expect(result).not.toHaveProperty("apiKey");
      expect(result).not.toHaveProperty("send");
    } finally {
      network.mockRestore();
    }
  });
});
