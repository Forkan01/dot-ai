import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import {
  reserveGeminiTrialOffline,
  type GeminiAtomicOneShotLedgerV1,
  type GeminiLiveApprovalReviewV1,
  type GeminiLiveReviewResultV1,
} from "@/lib/exploreGeminiLiveReadiness";

const BODY = Object.freeze({
  model: "gemini-3.8-flash", // Synthetic only.
  generation_config: { max_output_tokens: 256 },
  store: false, stream: false, background: false, tools: [],
});
function digest(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value), "utf8").digest("hex");
}
function preview(
  change: Partial<Extract<GeminiLiveReviewResultV1, { status: "reviewable" }>> = {},
): GeminiLiveReviewResultV1 {
  return {
    status: "reviewable", blockers: [], requestBody: BODY,
    requestDigest: digest(BODY), dispatchAllowed: false, ...change,
  };
}
function approval(
  change: Partial<GeminiLiveApprovalReviewV1> = {},
): GeminiLiveApprovalReviewV1 {
  return {
    developerExplicitOnePotentialCallConsent: true,
    reviewedRequestDigest: digest(BODY),
    nowEpochMs: 1_000,
    expiresAtEpochMs: 2_000,
    ...change,
  };
}
function ledger() {
  const claimed = new Set<string>();
  const consumeOnce = vi.fn(async (value: string) => {
    if (claimed.has(value)) return false;
    claimed.add(value);
    return true;
  });
  return { consumeOnce, claimed };
}
const blocked: GeminiLiveReviewResultV1 = {
  status: "blocked", blockers: ["No reviewed outbound context"],
  requestBody: null, requestDigest: null, dispatchAllowed: false,
};

describe("E4-B3C-C RED — exact reviewed-body permission and atomic one-shot reservation", () => {
  it("can create an OFFLINE reservation only after a matching, unexpired explicit approval", async () => {
    const one = ledger();
    const result = await reserveGeminiTrialOffline(preview(), approval(), one);
    expect(result.status).toBe("reserved-offline");
    expect(result.dispatchAllowed).toBe(false);
    if (result.status === "reserved-offline") {
      expect(result.digest).toBe(digest(BODY));
    }
    expect(one.consumeOnce).toHaveBeenCalledExactlyOnceWith(digest(BODY));
  });
  it("never treats a dry-run reservation as authority to invoke an HTTP client", async () => {
    const network = vi.spyOn(globalThis, "fetch");
    try {
      const result = await reserveGeminiTrialOffline(preview(), approval(), ledger());
      expect(result.status).toBe("reserved-offline");
      expect(result.dispatchAllowed).toBe(false);
      expect(network).not.toHaveBeenCalled();
    } finally {
      network.mockRestore();
    }
  });
  it("denies missing explicit user approval before touching the durable ledger", async () => {
    const store = ledger();
    const result = await reserveGeminiTrialOffline(
      preview(), approval({ developerExplicitOnePotentialCallConsent: false }), store,
    );
    expect(result.status).toBe("blocked");
    expect(store.consumeOnce).not.toHaveBeenCalled();
  });
  it("denies a digest different from the exact candidate request before reservation", async () => {
    const store = ledger();
    const result = await reserveGeminiTrialOffline(
      preview(), approval({ reviewedRequestDigest: "f".repeat(64) }), store,
    );
    expect(result.status).toBe("blocked");
    expect(store.consumeOnce).not.toHaveBeenCalled();
  });
  it("rejects tampering of request body after fingerprint generation", async () => {
    const store = ledger();
    const changedBody = { ...BODY, generation_config: { max_output_tokens: 4096 } };
    const result = await reserveGeminiTrialOffline(
      preview({ requestBody: changedBody }), approval(), store,
    );
    expect(result.status).toBe("blocked");
    expect(store.consumeOnce).not.toHaveBeenCalled();
  });
  it("rejects expired, invalid and not-yet-valid approval windows", async () => {
    for (const settings of [
      approval({ expiresAtEpochMs: 999 }),
      approval({ nowEpochMs: 2_000, expiresAtEpochMs: 2_000 }),
      approval({ expiresAtEpochMs: 0 }),
      approval({ nowEpochMs: NaN }),
      approval({ expiresAtEpochMs: Infinity }),
    ]) {
      const store = ledger();
      expect((await reserveGeminiTrialOffline(preview(), settings, store)).status).toBe("blocked");
      expect(store.consumeOnce).not.toHaveBeenCalled();
    }
  });
  it("rejects blocked/unreviewable preview without consulting the ledger", async () => {
    const store = ledger();
    expect((await reserveGeminiTrialOffline(blocked, approval(), store)).status).toBe("blocked");
    expect(store.consumeOnce).not.toHaveBeenCalled();
  });
  it("atomically rejects replay for the same digest even with a new gate invocation", async () => {
    const shared = ledger();
    const first = await reserveGeminiTrialOffline(preview(), approval(), shared);
    const second = await reserveGeminiTrialOffline(preview(), approval(), shared);
    expect(first.status).toBe("reserved-offline");
    expect(second.status).toBe("blocked");
    expect(shared.consumeOnce).toHaveBeenCalledTimes(2);
  });
  it("allows at most one of two concurrent reservations sharing the same atomic ledger", async () => {
    const shared: GeminiAtomicOneShotLedgerV1 = ledger();
    const results = await Promise.all([
      reserveGeminiTrialOffline(preview(), approval(), shared),
      reserveGeminiTrialOffline(preview(), approval(), shared),
    ]);
    expect(results.map(r => r.status).sort()).toEqual(["blocked", "reserved-offline"]);
    expect(results.every(r => r.dispatchAllowed === false)).toBe(true);
  });
  it("fails closed when injected persistence throws or becomes unavailable", async () => {
    const throwing: GeminiAtomicOneShotLedgerV1 = {
      consumeOnce: async () => { throw new Error("PRIVATE_STORAGE_DETAILS"); },
    };
    const result = await reserveGeminiTrialOffline(preview(), approval(), throwing);
    expect(result.status).toBe("blocked");
    expect(JSON.stringify(result)).not.toContain("PRIVATE_STORAGE_DETAILS");
  });
  it("does not reopen a permit after an ambiguous attempt with a claimed ledger key", async () => {
    const shared = ledger();
    const first = await reserveGeminiTrialOffline(preview(), approval(), shared);
    expect(first.status).toBe("reserved-offline");
    // A crashed worker or uncertain upstream result cannot automatically reset claim.
    const afterRestart = await reserveGeminiTrialOffline(preview(), approval(), shared);
    expect(afterRestart.status).toBe("blocked");
    expect(shared.claimed.size).toBe(1);
  });
  it("does not authorize transmitting to Google even if review and reservation succeed", async () => {
    const result = await reserveGeminiTrialOffline(preview(), approval(), ledger());
    expect(result.dispatchAllowed).toBe(false);
    expect(result).not.toHaveProperty("apiKey");
    expect(result).not.toHaveProperty("send");
    expect(result).not.toHaveProperty("request");
  });
});
