import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { GeminiNativeTrialWireReviewV1 } from "@/lib/exploreGeminiNativeTrialWire";
import type {
  GeminiTrustedIdentityReviewV1, GeminiDurableClaimReviewV1,
} from "@/lib/exploreGeminiTrustedBoundary";
import type {
  GeminiRestrictedTransportPolicyV1,
  GeminiRestrictedTransportSimulatedOutcomeV1,
} from "@/lib/exploreGeminiRestrictedTransport";
import type {
  GeminiAdmissionMockSessionV1, GeminiAdmissionMockPolicyV1,
  GeminiAdmissionClaimKeyV1, GeminiAdmissionOneUseStoreV1,
} from "@/lib/exploreGeminiTrustedAdmission";
import {
  runGeminiOfflineJourney,
  type GeminiOfflineJourneyInputV1,
} from "@/lib/exploreGeminiOfflineJourney";

const MODEL = "gemini-3.8-flash"; // Synthetic, NOT Google-confirmed access.
const PROJECT = "a".repeat(64);
const SUBJECT = "c".repeat(64);
const SESSION = "d".repeat(64);
const NONCE = "e".repeat(64);
const NOW = 1_790_000_100_000;
const BODY = JSON.stringify({
  model: MODEL, system_instruction: "Private DOT mock instruction",
  input: "Explain a circuit switch.",
  response_format: [{
    type: "text", mime_type: "application/json",
    schema: {
      type: "object", properties: { summary: { type: "string" } },
      required: ["summary"], additionalProperties: false,
    },
  }],
  generation_config: { max_output_tokens: 256 },
  tools: [], store: false, stream: false, background: false,
});
const REQUEST = createHash("sha256").update(BODY, "utf8").digest("hex");

function wire(patch: Record<string, unknown> = {}): GeminiNativeTrialWireReviewV1 {
  return {
    status: "native-wire-reviewed-offline", reason: null, bodyJson: BODY,
    requestDigest: REQUEST, projectAlias: "private-dot-trial-demo",
    dispatchAllowed: false, liveTransportEnabled: false, ...patch,
  } as GeminiNativeTrialWireReviewV1;
}
function identity(patch: Record<string, unknown> = {}): GeminiTrustedIdentityReviewV1 {
  return {
    status: "identity-adapter-reviewed-offline", reason: null,
    projectBindingDigest: PROJECT, requestDigest: REQUEST,
    subjectDigest: SUBJECT, nonceDigest: NONCE,
    dispatchAllowed: false, realIdentityVerified: false, ...patch,
  } as GeminiTrustedIdentityReviewV1;
}
function claim(patch: Record<string, unknown> = {}): GeminiDurableClaimReviewV1 {
  return {
    status: "claimed-injected-atomic-store-offline",
    projectBindingDigest: PROJECT, requestDigest: REQUEST,
    dispatchAllowed: false, realIdentityVerified: false,
    durableStorageVerified: false, ...patch,
  } as GeminiDurableClaimReviewV1;
}
function transportPolicy(patch: Record<string, unknown> = {}):
  GeminiRestrictedTransportPolicyV1 {
  return {
    route: "interactions-v1", timeoutMs: 5000, maxAttempts: 1,
    allowStreaming: false, allowTools: false, allowStorage: false,
    allowBackground: false, ...patch,
  } as GeminiRestrictedTransportPolicyV1;
}
function session(patch: Record<string, unknown> = {}): GeminiAdmissionMockSessionV1 {
  return {
    verification: "injected-offline-only", scope: "one-shot-local-gemini",
    issuer: "offline-issuer", audience: "dot-local-trial",
    subjectDigest: SUBJECT, sessionDigest: SESSION, nonceDigest: NONCE,
    projectBindingDigest: PROJECT, requestDigest: REQUEST,
    issuedAtEpochMs: NOW - 30_000, expiresAtEpochMs: NOW + 30_000,
    ...patch,
  } as GeminiAdmissionMockSessionV1;
}
function admissionPolicy(patch: Record<string, unknown> = {}):
  GeminiAdmissionMockPolicyV1 {
  return {
    expectedIssuer: "offline-issuer", expectedAudience: "dot-local-trial",
    authorizedSubjectDigest: SUBJECT, expectedSessionDigest: SESSION,
    expectedNonceDigest: NONCE, nowEpochMs: NOW, maxSessionAgeMs: 60_000,
    developerOnly: true, requireLocalContext: true, maxAttempts: 1,
    ...patch,
  } as GeminiAdmissionMockPolicyV1;
}
function response(patch: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    object: "interaction", model: MODEL, status: "completed",
    steps: [{
      type: "model_output", content: [{
        type: "text", text: JSON.stringify({ summary: "Circuit explanation" }),
      }],
    }],
    usage: {
      total_input_tokens: 7, total_output_tokens: 20,
      total_thought_tokens: 22, total_cached_tokens: 3,
      total_tool_use_tokens: 0, total_tokens: 49,
    },
    ...patch,
  };
}
function outcome(patch: Record<string, unknown> = {}):
  GeminiRestrictedTransportSimulatedOutcomeV1 {
  return {
    httpStatus: 200, timedOut: false, transportError: false,
    responseFixture: response(), ...patch,
  } as GeminiRestrictedTransportSimulatedOutcomeV1;
}
function packet(patch: Record<string, unknown> = {}): GeminiOfflineJourneyInputV1 {
  return {
    wire: wire(), identity: identity(), projectClaim: claim(),
    transportPolicy: transportPolicy(), session: session(),
    admissionPolicy: admissionPolicy(), simulatedOutcome: outcome(), ...patch,
  } as GeminiOfflineJourneyInputV1;
}
function store() {
  const claimOnce = vi.fn(async (_key: GeminiAdmissionClaimKeyV1) => "claimed" as const);
  return { claimOnce };
}

describe("E4-B3C-K RED — synthetic workflow rejects unsafe stages without dispatch", () => {
  it("blocks altered E-stage native wire and avoids invoking a mock store", async () => {
    for (const change of [
      { status: "blocked" }, { dispatchAllowed: true },
      { liveTransportEnabled: true }, { bodyJson: JSON.stringify({ modified: true }) },
      { secret: "unsafe" },
    ]) {
      const injected = store();
      const result = await runGeminiOfflineJourney(packet({ wire: wire(change) }), injected);
      expect(result.status).toBe("blocked");
      expect(injected.claimOnce).not.toHaveBeenCalled();
    }
  });
  it("blocks unreviewed or falsely verified H identity before mock claim", async () => {
    for (const change of [
      { status: "blocked" }, { realIdentityVerified: true },
      { requestDigest: "f".repeat(64) }, { nonceDigest: "f".repeat(64) },
      { hiddenCredential: "unsafe" },
    ]) {
      const injected = store();
      expect((await runGeminiOfflineJourney(
        packet({ identity: identity(change) }), injected,
      )).status).toBe("blocked");
      expect(injected.claimOnce).not.toHaveBeenCalled();
    }
  });
  it("blocks forged or ambiguous H project claims before invoking J mock store", async () => {
    for (const change of [
      { status: "blocked" }, { durableStorageVerified: true },
      { projectBindingDigest: "f".repeat(64) },
      { requestDigest: "f".repeat(64) }, { dispatchAllowed: true },
    ]) {
      const injected = store();
      expect((await runGeminiOfflineJourney(
        packet({ projectClaim: claim(change) }), injected,
      )).status).toBe("blocked");
      expect(injected.claimOnce).not.toHaveBeenCalled();
    }
  });
  it("rejects unsafe I transport policy before any one-use claim", async () => {
    for (const change of [
      { maxAttempts: 2 }, { timeoutMs: 30_000 },
      { allowTools: true }, { allowStreaming: true },
      { allowStorage: true }, { allowBackground: true },
      { route: "generateContent" },
    ]) {
      const injected = store();
      expect((await runGeminiOfflineJourney(
        packet({ transportPolicy: transportPolicy(change) }), injected,
      )).status).toBe("blocked");
      expect(injected.claimOnce).not.toHaveBeenCalled();
    }
  });
  it("rejects mock identity sessions that are expired, crossed or forged", async () => {
    for (const change of [
      { verification: "real-authenticated" }, { scope: "multi-shot" },
      { expiresAtEpochMs: NOW }, { issuedAtEpochMs: NOW + 1 },
      { expiresAtEpochMs: NOW + 30_001 }, // 60001ms > 60000ms policy.
      { nonceDigest: "f".repeat(64) }, { subjectDigest: "f".repeat(64) },
      { requestDigest: "f".repeat(64) },
    ]) {
      const injected = store();
      expect((await runGeminiOfflineJourney(
        packet({ session: session(change) }), injected,
      )).status).toBe("blocked");
      expect(injected.claimOnce).not.toHaveBeenCalled();
    }
  });
  it("rejects mock policies with widened scope or untrusted clock assumptions", async () => {
    for (const change of [
      { developerOnly: false }, { requireLocalContext: false },
      { maxAttempts: 2 }, { expectedAudience: "other-audience" },
      { authorizedSubjectDigest: "f".repeat(64) },
      { nowEpochMs: NOW + 40_000 }, { maxSessionAgeMs: 600_001 },
    ]) {
      const injected = store();
      expect((await runGeminiOfflineJourney(
        packet({ admissionPolicy: admissionPolicy(change) }), injected,
      )).status).toBe("blocked");
      expect(injected.claimOnce).not.toHaveBeenCalled();
    }
  });
  it("rejects explicit request-digest swaps before consuming a fake claim", async () => {
    const injected = store();
    expect((await runGeminiOfflineJourney(packet({
      wire: wire({ requestDigest: "f".repeat(64) }),
    }), injected)).status).toBe("blocked");
    expect(injected.claimOnce).not.toHaveBeenCalled();
  });
  it("rejects cross-project mismatches between H identity and J session", async () => {
    const injected = store();
    expect((await runGeminiOfflineJourney(packet({
      session: session({ projectBindingDigest: "f".repeat(64) }),
    }), injected)).status).toBe("blocked");
    expect(injected.claimOnce).not.toHaveBeenCalled();
  });
  it("fails closed for duplicate, uncertain and throwing injected one-use claims", async () => {
    const cases: GeminiAdmissionOneUseStoreV1[] = [
      { claimOnce: async () => "duplicate" },
      { claimOnce: async () => "uncertain" },
      { claimOnce: async () => { throw Error("SECRET_STORE_FAILURE"); } },
    ];
    for (const injected of cases) {
      const result = await runGeminiOfflineJourney(packet(), injected);
      expect(result.status).toBe("blocked");
      expect(result.dispatchAllowed).toBe(false);
      expect(JSON.stringify(result)).not.toContain("SECRET_STORE_FAILURE");
    }
  });
  it("blocks synthetic HTTP errors and timeouts, without enabling dispatch", async () => {
    for (const change of [
      { httpStatus: 429 }, { httpStatus: 500 }, { httpStatus: 201 },
      { timedOut: true }, { transportError: true },
    ]) {
      const result = await runGeminiOfflineJourney(packet({
        simulatedOutcome: outcome(change),
      }), store());
      expect(result.status).toBe("blocked");
      expect(result.providerVerified).toBe(false);
      expect(result.dispatchAllowed).toBe(false);
    }
  });
  it("rejects tool-containing, failed or malformed fake model responses", async () => {
    for (const modification of [
      { status: "failed" },
      { steps: [{ type: "function_call", name: "unsafe" }] },
      { steps: [{ type: "model_output", content: [{ type: "text", text: "[]" }] }] },
      { usage: {
        total_input_tokens: 7, total_output_tokens: 20,
        total_thought_tokens: 22, total_cached_tokens: 3,
        total_tool_use_tokens: 2, total_tokens: 51,
      } },
    ]) {
      const result = await runGeminiOfflineJourney(packet({
        simulatedOutcome: outcome({ responseFixture: response(modification) }),
      }), store());
      expect(result.status).toBe("blocked");
      expect(result.providerVerified).toBe(false);
    }
  });
  it("does not use network, credentials, real databases, logs or live DOT routes", async () => {
    const network = vi.spyOn(globalThis, "fetch");
    try {
      const result = await runGeminiOfflineJourney(packet(), store());
      expect(result.dispatchAllowed).toBe(false);
      expect(result.synthetic).toBe(true);
      expect(network).not.toHaveBeenCalled();
    } finally {
      network.mockRestore();
    }
    const source = readFileSync(resolve(process.cwd(), "lib/exploreGeminiOfflineJourney.ts"), "utf8");
    for (const forbidden of [
      "process.env", "GEMINI_API_KEY", "fetch(", "globalThis.fetch",
      "localStorage", "console.log", "new PrismaClient", "new Pool(",
      "generativelanguage.googleapis.com",
    ]) expect(source).not.toContain(forbidden);
    for (const route of [
      "app/api/ai/explore/route.ts", "app/api/ai/plan/route.ts",
      "app/api/ai/infographic/route.ts",
    ]) expect(readFileSync(resolve(process.cwd(), route), "utf8"))
      .not.toContain("exploreGeminiOfflineJourney");
  });
});
