import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  claimGeminiTrustedAdmissionOnceOffline,
  type GeminiTrustedAdmissionEvidenceReviewV1,
  type GeminiAdmissionOneUseStoreV1,
  type GeminiAdmissionOneUseReviewV1,
  type GeminiAdmissionClaimKeyV1,
} from "@/lib/exploreGeminiTrustedAdmission";

const PROJECT = "a".repeat(64);
const REQUEST = "b".repeat(64);
const BINDING = "c".repeat(64);

function review(patch: Record<string, unknown> = {}): GeminiTrustedAdmissionEvidenceReviewV1 {
  return {
    status: "admission-evidence-reviewed-offline", reason: null,
    projectBindingDigest: PROJECT, requestDigest: REQUEST,
    admissionBindingDigest: BINDING, expiresAtEpochMs: 1_790_000_130_000,
    synthetic: true, dispatchAllowed: false,
    realIdentityVerified: false, durableStorageVerified: false,
    ...patch,
  } as GeminiTrustedAdmissionEvidenceReviewV1;
}
function store() {
  const used = new Set<string>();
  const claimOnce = vi.fn(async (key: GeminiAdmissionClaimKeyV1) => {
    // Simulates a single atomic project-key claim before the first async gap.
    if (used.has(key.projectBindingDigest)) return "duplicate" as const;
    used.add(key.projectBindingDigest);
    return "claimed" as const;
  });
  return { claimOnce };
}
function reviewed(result: GeminiAdmissionOneUseReviewV1):
  asserts result is Extract<GeminiAdmissionOneUseReviewV1, {
    status: "claimed-injected-store-offline"
  }> {
  expect(result.status).toBe("claimed-injected-store-offline");
  if (result.status !== "claimed-injected-store-offline") {
    throw new Error("Intentional E4-B3C-J claim RED: no positive behavior yet");
  }
}

describe("E4-B3C-J RED — one-use injected-store admission with zero live authority", () => {
  it("accepts a single simulated successful claim without elevating trust", async () => {
    const result = await claimGeminiTrustedAdmissionOnceOffline(review(), store());
    reviewed(result);
    expect(result.synthetic).toBe(true);
    expect(result.dispatchAllowed).toBe(false);
    expect(result.realIdentityVerified).toBe(false);
    expect(result.durableStorageVerified).toBe(false);
  });
  it("hands exactly the project, request and admission digest tuple to a mock store", async () => {
    const injected = store();
    const result = await claimGeminiTrustedAdmissionOnceOffline(review(), injected);
    reviewed(result);
    expect(injected.claimOnce).toHaveBeenCalledTimes(1);
    expect(injected.claimOnce).toHaveBeenCalledWith({
      projectBindingDigest: PROJECT,
      requestDigest: REQUEST,
      admissionBindingDigest: BINDING,
    });
  });
  it("simulates exactly one project-wide claim even for distinct admission digests", async () => {
    const injected = store();
    const first = await claimGeminiTrustedAdmissionOnceOffline(review(), injected);
    const second = await claimGeminiTrustedAdmissionOnceOffline(
      review({ admissionBindingDigest: "d".repeat(64) }), injected,
    );
    reviewed(first);
    expect(second.status).toBe("blocked");
    expect(injected.claimOnce).toHaveBeenCalledTimes(2);
  });
  it("simulates a race safely using a shared atomic mock store", async () => {
    const injected = store();
    const [first, second] = await Promise.all([
      claimGeminiTrustedAdmissionOnceOffline(review(), injected),
      claimGeminiTrustedAdmissionOnceOffline(review(), injected),
    ]);
    expect([first.status, second.status].sort()).toEqual([
      "blocked", "claimed-injected-store-offline",
    ]);
    expect(injected.claimOnce).toHaveBeenCalledTimes(2);
  });
  it("permits independent mock projects to claim separately, without real durability", async () => {
    const injected = store();
    const first = await claimGeminiTrustedAdmissionOnceOffline(review(), injected);
    const second = await claimGeminiTrustedAdmissionOnceOffline(
      review({ projectBindingDigest: "f".repeat(64) }), injected,
    );
    reviewed(first);
    reviewed(second);
    expect(second.projectBindingDigest).toBe("f".repeat(64));
    expect(second.durableStorageVerified).toBe(false);
  });
  it("returns only safe digests and flags, never store internals or identity secrets", async () => {
    const result = await claimGeminiTrustedAdmissionOnceOffline(review(), store());
    reviewed(result);
    const text = JSON.stringify(result);
    expect(text).not.toContain("claimOnce");
    expect(text).not.toContain("sessionDigest");
    expect(text).not.toContain("nonceDigest");
    expect(text).not.toContain("subjectDigest");
    expect(text).not.toContain("credentials");
    expect(text).not.toContain("API_KEY");
  });
  it("blocks a rejected previous admission without invoking any injected store", async () => {
    const injected = store();
    const result = await claimGeminiTrustedAdmissionOnceOffline(review({
      status: "blocked", reason: "OFFLINE_ADMISSION_DENIED",
      requestDigest: null, projectBindingDigest: null,
      admissionBindingDigest: null, expiresAtEpochMs: null,
    }), injected);
    expect(result.status).toBe("blocked");
    expect(injected.claimOnce).not.toHaveBeenCalled();
  });
  it("rejects malformed review, unexpected keys and inconsistent result shapes", async () => {
    for (const change of [
      { status: "wrong" }, { reason: "non-null" },
      { expiresAtEpochMs: null }, { expiresAtEpochMs: NaN },
      { extra: "secret" }, { synthetic: false },
    ]) {
      const injected = store();
      const result = await claimGeminiTrustedAdmissionOnceOffline(review(change), injected);
      expect(result.status).toBe("blocked");
      expect(injected.claimOnce).not.toHaveBeenCalled();
    }
  });
  it("rejects reviews that claim real identity, real durability or dispatch approval", async () => {
    for (const change of [
      { dispatchAllowed: true }, { realIdentityVerified: true },
      { durableStorageVerified: true },
    ]) {
      const injected = store();
      const result = await claimGeminiTrustedAdmissionOnceOffline(review(change), injected);
      expect(result.status).toBe("blocked");
      expect(injected.claimOnce).not.toHaveBeenCalled();
    }
  });
  it("blocks forged fingerprints instead of accepting a malformed one-use key", async () => {
    for (const change of [
      { requestDigest: "invalid" }, { projectBindingDigest: "Z".repeat(64) },
      { admissionBindingDigest: "x".repeat(64) },
      { requestDigest: null }, { projectBindingDigest: null },
    ]) {
      const injected = store();
      const result = await claimGeminiTrustedAdmissionOnceOffline(review(change), injected);
      expect(result.status).toBe("blocked");
      expect(injected.claimOnce).not.toHaveBeenCalled();
    }
  });
  it("fails closed for injected duplicate, uncertain or throwing mock storage", async () => {
    const injected: GeminiAdmissionOneUseStoreV1[] = [
      { claimOnce: async () => "duplicate" },
      { claimOnce: async () => "uncertain" },
      { claimOnce: async () => { throw new Error("SECRET_DB_ERROR"); } },
    ];
    for (const mockStore of injected) {
      const result = await claimGeminiTrustedAdmissionOnceOffline(review(), mockStore);
      expect(result.status).toBe("blocked");
      expect(result.dispatchAllowed).toBe(false);
      expect(JSON.stringify(result)).not.toContain("SECRET_DB_ERROR");
    }
  });
  it("does not implement HTTP, retries, real persistence, credential loading or route wiring", async () => {
    const network = vi.spyOn(globalThis, "fetch");
    try {
      const result = await claimGeminiTrustedAdmissionOnceOffline(review(), store());
      expect(result.dispatchAllowed).toBe(false);
      expect(network).not.toHaveBeenCalled();
    } finally {
      network.mockRestore();
    }
    const source = readFileSync(resolve(process.cwd(), "lib/exploreGeminiTrustedAdmission.ts"), "utf8");
    for (const forbidden of [
      "process.env", "GEMINI_API_KEY", "fetch(", "globalThis.fetch",
      "localStorage", "console.log", "new PrismaClient", "new Pool(",
      "https://generativelanguage.googleapis.com",
    ]) expect(source).not.toContain(forbidden);
    for (const path of [
      "app/api/ai/explore/route.ts", "app/api/ai/plan/route.ts",
    ]) expect(readFileSync(resolve(process.cwd(), path), "utf8"))
      .not.toContain("exploreGeminiTrustedAdmission");
  });
});
