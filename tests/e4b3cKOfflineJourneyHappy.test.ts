import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import type { GeminiNativeTrialWireReviewV1 } from "@/lib/exploreGeminiNativeTrialWire";
import type {
  GeminiTrustedIdentityReviewV1,
  GeminiDurableClaimReviewV1,
} from "@/lib/exploreGeminiTrustedBoundary";
import type {
  GeminiRestrictedTransportPolicyV1,
  GeminiRestrictedTransportSimulatedOutcomeV1,
} from "@/lib/exploreGeminiRestrictedTransport";
import type {
  GeminiAdmissionMockSessionV1,
  GeminiAdmissionMockPolicyV1,
  GeminiAdmissionClaimKeyV1,
} from "@/lib/exploreGeminiTrustedAdmission";
import {
  runGeminiOfflineJourney,
  type GeminiOfflineJourneyInputV1,
  type GeminiOfflineJourneyReviewV1,
} from "@/lib/exploreGeminiOfflineJourney";

const MODEL = "gemini-3.8-flash"; // Synthetic fixture label, NOT model entitlement.
const PROJECT = "a".repeat(64);
const SUBJECT = "c".repeat(64);
const SESSION = "d".repeat(64);
const NONCE = "e".repeat(64);
const NOW = 1_790_000_100_000;
const BODY = JSON.stringify({
  model: MODEL,
  system_instruction: "Private DOT mock instruction",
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
const BINDING = createHash("sha256")
  .update([PROJECT, REQUEST, SUBJECT, SESSION, NONCE].join(":"), "utf8")
  .digest("hex");

function wire(patch: Record<string, unknown> = {}): GeminiNativeTrialWireReviewV1 {
  return {
    status: "native-wire-reviewed-offline", reason: null,
    bodyJson: BODY, requestDigest: REQUEST, projectAlias: "private-dot-trial-demo",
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
  const used = new Set<string>();
  const claimOnce = vi.fn(async (key: GeminiAdmissionClaimKeyV1) => {
    if (used.has(key.projectBindingDigest)) return "duplicate" as const;
    used.add(key.projectBindingDigest); // Mock atomicity before any await.
    return "claimed" as const;
  });
  return { claimOnce };
}
function completed(result: GeminiOfflineJourneyReviewV1):
  asserts result is Extract<GeminiOfflineJourneyReviewV1, {
    status: "offline-journey-completed"
  }> {
  expect(result.status).toBe("offline-journey-completed");
  if (result.status !== "offline-journey-completed") {
    throw Error("Intentional K RED: composed synthetic journey is unimplemented");
  }
}

describe("E4-B3C-K RED — full successful synthetic E/H/I/J journey", () => {
  it("composes a coherent offline input into a non-dispatching journey receipt", async () => {
    const result = await runGeminiOfflineJourney(packet(), store());
    completed(result);
    expect(result.synthetic).toBe(true);
    expect(result.dispatchAllowed).toBe(false);
    expect(result.realIdentityVerified).toBe(false);
    expect(result.durableStorageVerified).toBe(false);
    expect(result.providerVerified).toBe(false);
  });
  it("preserves the exact E-stage SHA-256 request fingerprint", async () => {
    const result = await runGeminiOfflineJourney(packet(), store());
    completed(result);
    expect(result.requestDigest).toBe(REQUEST);
  });
  it("binds the H/J project and admission digests without adding a real permit", async () => {
    const result = await runGeminiOfflineJourney(packet(), store());
    completed(result);
    expect(result.projectBindingDigest).toBe(PROJECT);
    expect(result.admissionBindingDigest).toBe(BINDING);
  });
  it("returns only sanitized native-style synthetic usage counters", async () => {
    const result = await runGeminiOfflineJourney(packet(), store());
    completed(result);
    expect(result.inputTokens).toBe(7);
    expect(result.outputTokens).toBe(20);
    expect(result.thoughtTokens).toBe(22);
    expect(result.cachedTokens).toBe(3);
    expect(result.totalTokens).toBe(49);
  });
  it("invokes the injected one-use project claim exactly once with bounded keys", async () => {
    const injected = store();
    const result = await runGeminiOfflineJourney(packet(), injected);
    completed(result);
    expect(injected.claimOnce).toHaveBeenCalledTimes(1);
    expect(injected.claimOnce).toHaveBeenCalledWith({
      projectBindingDigest: PROJECT,
      requestDigest: REQUEST,
      admissionBindingDigest: BINDING,
    });
  });
  it("simulates a same-project replay: first completed, subsequent blocked", async () => {
    const injected = store();
    const first = await runGeminiOfflineJourney(packet(), injected);
    const second = await runGeminiOfflineJourney(packet(), injected);
    completed(first);
    expect(second.status).toBe("blocked");
    expect(injected.claimOnce).toHaveBeenCalledTimes(2);
  });
  it("simulates an atomic race: exactly one of two matching journeys completes", async () => {
    const injected = store();
    const [first, second] = await Promise.all([
      runGeminiOfflineJourney(packet(), injected),
      runGeminiOfflineJourney(packet(), injected),
    ]);
    expect([first.status, second.status].sort()).toEqual([
      "blocked", "offline-journey-completed",
    ]);
    expect(injected.claimOnce).toHaveBeenCalledTimes(2);
  });
  it("allows independent synthetic projects with a shared injected mock store", async () => {
    const injected = store();
    const otherProject = "f".repeat(64);
    const secondPacket = packet({
      identity: identity({ projectBindingDigest: otherProject }),
      projectClaim: claim({ projectBindingDigest: otherProject }),
      session: session({ projectBindingDigest: otherProject }),
    });
    const first = await runGeminiOfflineJourney(packet(), injected);
    const second = await runGeminiOfflineJourney(secondPacket, injected);
    completed(first);
    completed(second);
    expect(second.projectBindingDigest).toBe(otherProject);
    expect(injected.claimOnce).toHaveBeenCalledTimes(2);
  });
  it("redacts raw prompt, output text, issuer, session and nonce from success", async () => {
    const result = await runGeminiOfflineJourney(packet(), store());
    completed(result);
    const cleaned = JSON.stringify(result);
    for (const privateValue of [
      "Explain a circuit switch", "Private DOT mock instruction",
      "Circuit explanation", "offline-issuer", SUBJECT, SESSION, NONCE,
    ]) expect(cleaned).not.toContain(privateValue);
  });
  it("accepts a shorter mock admission window without changing trusted flags", async () => {
    const result = await runGeminiOfflineJourney(packet({
      session: session({
        issuedAtEpochMs: NOW - 4_000, expiresAtEpochMs: NOW + 4_000,
      }),
      admissionPolicy: admissionPolicy({ maxSessionAgeMs: 8_000 }),
    }), store());
    completed(result);
    expect(result.realIdentityVerified).toBe(false);
  });
  it("accepts zero mock thought tokens while maintaining correct total", async () => {
    const usage = {
      total_input_tokens: 7, total_output_tokens: 20,
      total_thought_tokens: 0, total_cached_tokens: 0,
      total_tool_use_tokens: 0, total_tokens: 27,
    };
    const result = await runGeminiOfflineJourney(packet({
      simulatedOutcome: outcome({ responseFixture: response({ usage }) }),
    }), store());
    completed(result);
    expect(result.thoughtTokens).toBe(0);
    expect(result.totalTokens).toBe(27);
  });
  it("accepts a later, still-valid mock policy instant without real clock access", async () => {
    const result = await runGeminiOfflineJourney(packet({
      admissionPolicy: admissionPolicy({ nowEpochMs: NOW + 15_000 }),
    }), store());
    completed(result);
    expect(result.synthetic).toBe(true);
    expect(result.providerVerified).toBe(false);
  });
});
