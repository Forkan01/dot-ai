import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  claimGeminiDurableProjectBoundaryOffline,
  type GeminiAtomicProjectStoreAdapterV1,
  type GeminiProjectClaimInputV1,
  type GeminiTrustedIdentityReviewV1,
} from "@/lib/exploreGeminiTrustedBoundary";

const PROJECT = "a".repeat(64);
const REQUEST = "b".repeat(64);
const SUBJECT = "c".repeat(64);
const NONCE = "e".repeat(64);

function review(patch: Record<string, unknown> = {}): GeminiTrustedIdentityReviewV1 {
  return {
    status: "identity-adapter-reviewed-offline", reason: null,
    projectBindingDigest: PROJECT, requestDigest: REQUEST,
    subjectDigest: SUBJECT, nonceDigest: NONCE,
    dispatchAllowed: false, realIdentityVerified: false, ...patch,
  } as GeminiTrustedIdentityReviewV1;
}
function store(backing = new Map<string, GeminiProjectClaimInputV1>()) {
  const claimProjectOnce = vi.fn(async (
    input: GeminiProjectClaimInputV1,
  ): Promise<"claimed" | "already-claimed"> => {
    if (backing.has(input.projectBindingDigest)) return "already-claimed";
    backing.set(input.projectBindingDigest, input);
    return "claimed";
  });
  return { claimProjectOnce, backing };
}

describe("E4-B3C-H RED — injected atomic project store, no real durability", () => {
  it("accepts a single simulated atomic project claim but never enables dispatch", async () => {
    const db = store();
    const result = await claimGeminiDurableProjectBoundaryOffline(review(), db);
    expect(result.status).toBe("claimed-injected-atomic-store-offline");
    expect(result.dispatchAllowed).toBe(false);
    expect(result.realIdentityVerified).toBe(false);
    expect(result.durableStorageVerified).toBe(false);
  });
  it("binds project key to approved request and principal plus one-use nonce", async () => {
    const db = store();
    const result = await claimGeminiDurableProjectBoundaryOffline(review(), db);
    expect(result.status).toBe("claimed-injected-atomic-store-offline");
    expect(db.claimProjectOnce).toHaveBeenCalledExactlyOnceWith({
      projectBindingDigest: PROJECT, requestDigest: REQUEST,
      subjectDigest: SUBJECT, nonceDigest: NONCE,
    });
  });
  it("permits the first claim only even when request, subject and nonce change", async () => {
    const db = store();
    const first = await claimGeminiDurableProjectBoundaryOffline(review(), db);
    const second = await claimGeminiDurableProjectBoundaryOffline(review({
      requestDigest: "f".repeat(64),
      subjectDigest: "1".repeat(64),
      nonceDigest: "2".repeat(64),
    }), db);
    expect(first.status).toBe("claimed-injected-atomic-store-offline");
    expect(second.status).toBe("blocked");
    expect(db.backing.size).toBe(1);
  });
  it("simulates restart with separate store adapters sharing a single backing map", async () => {
    const backing = new Map<string, GeminiProjectClaimInputV1>();
    const first = await claimGeminiDurableProjectBoundaryOffline(review(), store(backing));
    const second = await claimGeminiDurableProjectBoundaryOffline(review(), store(backing));
    expect(first.status).toBe("claimed-injected-atomic-store-offline");
    expect(second.status).toBe("blocked");
  });
  it("allows at most one concurrent simulated project claim", async () => {
    const db = store();
    const statuses = await Promise.all([
      claimGeminiDurableProjectBoundaryOffline(review(), db),
      claimGeminiDurableProjectBoundaryOffline(review(), db),
    ]);
    expect(statuses.map(r => r.status).sort()).toEqual([
      "blocked", "claimed-injected-atomic-store-offline",
    ]);
    expect(db.backing.size).toBe(1);
  });
  it("does not invoke storage for blocked or forged identity review", async () => {
    const blocked: GeminiTrustedIdentityReviewV1 = {
      status: "blocked", reason: "not reviewed",
      projectBindingDigest: null, requestDigest: null,
      subjectDigest: null, nonceDigest: null,
      dispatchAllowed: false, realIdentityVerified: false,
    };
    const db = store();
    expect((await claimGeminiDurableProjectBoundaryOffline(blocked, db)).status).toBe("blocked");
    expect(db.claimProjectOnce).not.toHaveBeenCalled();
    for (const patch of [
      { reason: "not reviewed" }, { dispatchAllowed: true },
      { realIdentityVerified: true }, { secret: "must reject" },
    ]) {
      const fake = store();
      expect((await claimGeminiDurableProjectBoundaryOffline(
        review(patch), fake,
      )).status).toBe("blocked");
      expect(fake.claimProjectOnce).not.toHaveBeenCalled();
    }
  });
  it("rejects malformed digests or invalid review status before consuming project", async () => {
    for (const patch of [
      { projectBindingDigest: "bad" }, { requestDigest: "bad" },
      { subjectDigest: "bad" }, { nonceDigest: "bad" },
      { status: "not-reviewed" },
    ]) {
      const fake = store();
      expect((await claimGeminiDurableProjectBoundaryOffline(
        review(patch), fake,
      )).status).toBe("blocked");
      expect(fake.claimProjectOnce).not.toHaveBeenCalled();
    }
  });
  it("fails closed if the injected store is missing or not callable", async () => {
    for (const bad of [null, {}, { claimProjectOnce: true }]) {
      expect((await claimGeminiDurableProjectBoundaryOffline(
        review(), bad as unknown as GeminiAtomicProjectStoreAdapterV1,
      )).status).toBe("blocked");
    }
  });
  it("redacts storage errors and never retries an uncertain write", async () => {
    const fail = vi.fn(async (_input: GeminiProjectClaimInputV1): Promise<"claimed"> => {
      void _input;
      throw Error("sensitive-storage-connection-string");
    });
    const result = await claimGeminiDurableProjectBoundaryOffline(
      review(), { claimProjectOnce: fail },
    );
    expect(result.status).toBe("blocked");
    expect(fail).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(result)).not.toContain("sensitive-storage-connection-string");
  });
  it("rejects uncertain results, duplicate records and unexpected store return values", async () => {
    for (const outcome of ["uncertain", "already-claimed", "forged-success", null]) {
      const attempt = vi.fn(async () => outcome);
      expect((await claimGeminiDurableProjectBoundaryOffline(
        review(),
        { claimProjectOnce: attempt as unknown as GeminiAtomicProjectStoreAdapterV1["claimProjectOnce"] },
      )).status).toBe("blocked");
      expect(attempt).toHaveBeenCalledTimes(1);
    }
  });
  it("does not expose subject, nonce, token, session or storage implementation details", async () => {
    const db = store();
    const result = await claimGeminiDurableProjectBoundaryOffline(review(), db);
    expect(result.dispatchAllowed).toBe(false);
    expect(result.realIdentityVerified).toBe(false);
    expect(result.durableStorageVerified).toBe(false);
    expect(JSON.stringify(result)).not.toContain(SUBJECT);
    expect(JSON.stringify(result)).not.toContain(NONCE);
  });
  it("never creates a database, reads credentials, or sends HTTP requests", async () => {
    const network = vi.spyOn(globalThis, "fetch");
    try {
      await claimGeminiDurableProjectBoundaryOffline(review(), store());
      expect(network).not.toHaveBeenCalled();
    } finally {
      network.mockRestore();
    }
    const source = readFileSync(resolve(process.cwd(), "lib/exploreGeminiTrustedBoundary.ts"), "utf8");
    for (const forbidden of [
      "process.env", "GEMINI_API_KEY", "globalThis.fetch",
      "fetch(", "localStorage", "new PrismaClient", "new Pool(",
    ]) expect(source).not.toContain(forbidden);
  });
});
