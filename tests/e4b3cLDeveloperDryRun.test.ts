import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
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
  GeminiAdmissionOneUseStoreV1,
} from "@/lib/exploreGeminiTrustedAdmission";
import {
  runGeminiOfflineJourney,
  type GeminiOfflineJourneyInputV1,
  type GeminiOfflineJourneyReviewV1,
} from "@/lib/exploreGeminiOfflineJourney";

const MODEL = "gemini-3.8-flash"; // Fake test label; no model availability claim.
const PROJECT = "a".repeat(64);
const SUBJECT = "c".repeat(64);
const SESSION = "d".repeat(64);
const NONCE = "e".repeat(64);
const NOW = 1_790_000_100_000;
const INPUT = "Explain a circuit switch.";
const SYSTEM = "Private DOT mock instruction";
const OUTPUT = "Circuit explanation";
const BODY = JSON.stringify({
  model: MODEL,
  system_instruction: SYSTEM,
  input: INPUT,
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

function fixture(
  changes: Partial<GeminiOfflineJourneyInputV1> = {},
): GeminiOfflineJourneyInputV1 {
  const wire: GeminiNativeTrialWireReviewV1 = {
    status: "native-wire-reviewed-offline", reason: null,
    bodyJson: BODY, requestDigest: REQUEST,
    projectAlias: "private-dot-trial-demo",
    dispatchAllowed: false, liveTransportEnabled: false,
  };
  const identity: GeminiTrustedIdentityReviewV1 = {
    status: "identity-adapter-reviewed-offline", reason: null,
    projectBindingDigest: PROJECT, requestDigest: REQUEST,
    subjectDigest: SUBJECT, nonceDigest: NONCE,
    dispatchAllowed: false, realIdentityVerified: false,
  };
  const projectClaim: GeminiDurableClaimReviewV1 = {
    status: "claimed-injected-atomic-store-offline",
    projectBindingDigest: PROJECT, requestDigest: REQUEST,
    dispatchAllowed: false, realIdentityVerified: false,
    durableStorageVerified: false,
  };
  const transportPolicy: GeminiRestrictedTransportPolicyV1 = {
    route: "interactions-v1", timeoutMs: 5000, maxAttempts: 1,
    allowStreaming: false, allowTools: false, allowStorage: false,
    allowBackground: false,
  };
  const session: GeminiAdmissionMockSessionV1 = {
    verification: "injected-offline-only",
    scope: "one-shot-local-gemini",
    issuer: "offline-issuer", audience: "dot-local-trial",
    subjectDigest: SUBJECT, sessionDigest: SESSION, nonceDigest: NONCE,
    projectBindingDigest: PROJECT, requestDigest: REQUEST,
    issuedAtEpochMs: NOW - 30_000, expiresAtEpochMs: NOW + 30_000,
  };
  const admissionPolicy: GeminiAdmissionMockPolicyV1 = {
    expectedIssuer: "offline-issuer",
    expectedAudience: "dot-local-trial",
    authorizedSubjectDigest: SUBJECT,
    expectedSessionDigest: SESSION,
    expectedNonceDigest: NONCE,
    nowEpochMs: NOW, maxSessionAgeMs: 60_000,
    developerOnly: true, requireLocalContext: true, maxAttempts: 1,
  };
  const simulatedOutcome: GeminiRestrictedTransportSimulatedOutcomeV1 = {
    httpStatus: 200, timedOut: false, transportError: false,
    responseFixture: {
      object: "interaction", model: MODEL, status: "completed",
      steps: [{
        type: "model_output",
        content: [{ type: "text", text: JSON.stringify({ summary: OUTPUT }) }],
      }],
      usage: {
        total_input_tokens: 7, total_output_tokens: 20,
        total_thought_tokens: 22, total_cached_tokens: 3,
        total_tool_use_tokens: 0, total_tokens: 49,
      },
    },
  };
  return {
    wire, identity, projectClaim, transportPolicy, session,
    admissionPolicy, simulatedOutcome, ...changes,
  };
}

function fakeStore() {
  const used = new Set<string>();
  const claimOnce = vi.fn(async (key: GeminiAdmissionClaimKeyV1) => {
    // The key is explicitly the project, not the session or request.
    if (used.has(key.projectBindingDigest)) return "duplicate" as const;
    used.add(key.projectBindingDigest);
    return "claimed" as const;
  });
  return { claimOnce };
}

/** A strictly allowlisted report; never serialize input packets or responses. */
function demoLine(
  scenario: string,
  result: GeminiOfflineJourneyReviewV1,
  mockCalls: number,
): string {
  const record = {
    scenario,
    status: result.status,
    synthetic: result.synthetic,
    dispatchAllowed: result.dispatchAllowed,
    providerVerified: result.providerVerified,
    realIdentityVerified: result.realIdentityVerified,
    durableStorageVerified: result.durableStorageVerified,
    mockClaimCalls: mockCalls,
    totalTokens: result.status === "offline-journey-completed"
      ? result.totalTokens : null,
  };
  const line = `DOT_OFFLINE_DEMO ${JSON.stringify(record)}`;
  process.stdout.write(`${line}\n`);
  return line;
}

describe("E4-B3C-L — local-only developer dry-run", () => {
  it("scenario 1: reports one valid synthetic completion without dispatch", async () => {
    const store = fakeStore();
    const receipt = await runGeminiOfflineJourney(fixture(), store);
    expect(receipt.status).toBe("offline-journey-completed");
    expect(store.claimOnce).toHaveBeenCalledTimes(1);
    expect(receipt.synthetic).toBe(true);
    expect(receipt.dispatchAllowed).toBe(false);
    expect(receipt.providerVerified).toBe(false);
    expect(receipt.realIdentityVerified).toBe(false);
    expect(receipt.durableStorageVerified).toBe(false);
    if (receipt.status !== "offline-journey-completed") return;
    expect(receipt.totalTokens).toBe(49);
    const line = demoLine("valid-synthetic", receipt, 1);
    expect(line).toContain('"totalTokens":49');
  });

  it("scenario 2: reports a same-project replay blocked by the fake store", async () => {
    const store = fakeStore();
    const first = await runGeminiOfflineJourney(fixture(), store);
    const second = await runGeminiOfflineJourney(fixture(), store);
    expect(first.status).toBe("offline-journey-completed");
    expect(second.status).toBe("blocked");
    expect(store.claimOnce).toHaveBeenCalledTimes(2);
    const line = demoLine("project-replay", second, 2);
    expect(line).toContain('"totalTokens":null');
  });

  it("scenario 3: blocks session/request mismatch before consuming a claim", async () => {
    const store = fakeStore();
    const incorrectSession: GeminiAdmissionMockSessionV1 = {
      ...fixture().session, requestDigest: "f".repeat(64),
    };
    const receipt = await runGeminiOfflineJourney(
      fixture({ session: incorrectSession }), store,
    );
    expect(receipt.status).toBe("blocked");
    expect(store.claimOnce).not.toHaveBeenCalled();
    const line = demoLine("crossed-session", receipt, 0);
    expect(line).toContain('"mockClaimCalls":0');
  });

  it("scenario 4: fake rate limit consumes one mock claim with no retry", async () => {
    const store = fakeStore();
    const errorOutcome: GeminiRestrictedTransportSimulatedOutcomeV1 = {
      ...fixture().simulatedOutcome, httpStatus: 429,
    };
    const receipt = await runGeminiOfflineJourney(
      fixture({ simulatedOutcome: errorOutcome }), store,
    );
    expect(receipt.status).toBe("blocked");
    expect(store.claimOnce).toHaveBeenCalledTimes(1);
    const line = demoLine("fake-http-429", receipt, 1);
    expect(line).toContain('"status":"blocked"');
  });

  it("blocks an ambiguous mock store without exposing thrown error details", async () => {
    const uncertain: GeminiAdmissionOneUseStoreV1 = {
      claimOnce: async () => { throw Error("PRIVATE_FAKE_STORAGE_ERROR"); },
    };
    const result = await runGeminiOfflineJourney(fixture(), uncertain);
    expect(result.status).toBe("blocked");
    expect(JSON.stringify(result)).not.toContain("PRIVATE_FAKE_STORAGE_ERROR");
    expect(result.dispatchAllowed).toBe(false);
  });

  it("never touches fetch or a provider during the local dry-run", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    try {
      const receipt = await runGeminiOfflineJourney(fixture(), fakeStore());
      expect(receipt.status).toBe("offline-journey-completed");
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("prints no raw prompts, response text, subject, nonce or session digests", async () => {
    const store = fakeStore();
    const result = await runGeminiOfflineJourney(fixture(), store);
    const line = demoLine("redacted-audit", result, 1);
    for (const secret of [
      INPUT, SYSTEM, OUTPUT, SUBJECT, SESSION, NONCE, PROJECT, REQUEST,
    ]) expect(line).not.toContain(secret);
    expect(line).toContain('"realIdentityVerified":false');
    expect(line).toContain('"durableStorageVerified":false');
  });

  it("keeps the demo isolated from environment keys, routes and persistence", () => {
    const runner = readFileSync(
      resolve(process.cwd(), "scripts/dot-gemini-offline-demo.mjs"), "utf8",
    );
    for (const banned of [
      "process.env", "GEMINI_API_KEY", "fetch(", "globalThis.fetch",
      "new PrismaClient", "new Pool(", "https://generativelanguage.googleapis.com",
      "localStorage",
    ]) expect(runner).not.toContain(banned);
    for (const path of [
      "app/api/ai/explore/route.ts",
      "app/api/ai/plan/route.ts",
      "app/api/ai/infographic/route.ts",
    ]) expect(readFileSync(resolve(process.cwd(), path), "utf8"))
      .not.toContain("e4b3cLDeveloperDryRun");
  });
});
