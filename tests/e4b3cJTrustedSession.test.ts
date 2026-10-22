import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { GeminiRestrictedTransportPlanV1 } from "@/lib/exploreGeminiRestrictedTransport";
import type {
  GeminiTrustedIdentityReviewV1,
  GeminiDurableClaimReviewV1,
} from "@/lib/exploreGeminiTrustedBoundary";
import {
  reviewGeminiTrustedAdmissionEvidenceOffline,
  type GeminiAdmissionMockSessionV1,
  type GeminiAdmissionMockPolicyV1,
  type GeminiTrustedAdmissionEvidenceInputV1,
  type GeminiTrustedAdmissionEvidenceReviewV1,
} from "@/lib/exploreGeminiTrustedAdmission";

const PROJECT = "a".repeat(64);
const REQUEST = "b".repeat(64);
const SUBJECT = "c".repeat(64);
const SESSION = "d".repeat(64);
const NONCE = "e".repeat(64);
const NOW = 1_790_000_100_000;
const EXPECTED_BINDING = createHash("sha256")
  .update([PROJECT, REQUEST, SUBJECT, SESSION, NONCE].join(":"), "utf8")
  .digest("hex");

function plan(patch: Record<string, unknown> = {}): GeminiRestrictedTransportPlanV1 {
  return {
    status: "restricted-transport-plan-reviewed-offline", reason: null,
    requestDigest: REQUEST, projectBindingDigest: PROJECT,
    route: "interactions-v1", timeoutMs: 5000, maxAttempts: 1,
    synthetic: true, dispatchAllowed: false, realIdentityVerified: false,
    durableStorageVerified: false, ...patch,
  } as GeminiRestrictedTransportPlanV1;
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
function session(patch: Record<string, unknown> = {}): GeminiAdmissionMockSessionV1 {
  return {
    verification: "injected-offline-only",
    scope: "one-shot-local-gemini", issuer: "offline-issuer",
    audience: "dot-local-trial", subjectDigest: SUBJECT,
    sessionDigest: SESSION, nonceDigest: NONCE,
    projectBindingDigest: PROJECT, requestDigest: REQUEST,
    issuedAtEpochMs: NOW - 30_000, expiresAtEpochMs: NOW + 30_000,
    ...patch,
  } as GeminiAdmissionMockSessionV1;
}
function policy(patch: Record<string, unknown> = {}): GeminiAdmissionMockPolicyV1 {
  return {
    expectedIssuer: "offline-issuer", expectedAudience: "dot-local-trial",
    authorizedSubjectDigest: SUBJECT, expectedSessionDigest: SESSION,
    expectedNonceDigest: NONCE, nowEpochMs: NOW, maxSessionAgeMs: 60_000,
    developerOnly: true, requireLocalContext: true, maxAttempts: 1,
    ...patch,
  } as GeminiAdmissionMockPolicyV1;
}
function packet(patch: Record<string, unknown> = {}): GeminiTrustedAdmissionEvidenceInputV1 {
  return {
    plan: plan(), identity: identity(), projectClaim: claim(),
    session: session(), policy: policy(), ...patch,
  } as GeminiTrustedAdmissionEvidenceInputV1;
}
function reviewed(result: GeminiTrustedAdmissionEvidenceReviewV1):
  asserts result is Extract<GeminiTrustedAdmissionEvidenceReviewV1, {
    status: "admission-evidence-reviewed-offline"
  }> {
  expect(result.status).toBe("admission-evidence-reviewed-offline");
  if (result.status !== "admission-evidence-reviewed-offline") {
    throw new Error("Intentional E4-B3C-J admission RED: no positive behavior yet");
  }
}

describe("E4-B3C-J RED — synthetic trusted-admission evidence only", () => {
  it("reviews coherent offline I+H evidence without enabling dispatch or real trust", () => {
    const result = reviewGeminiTrustedAdmissionEvidenceOffline(packet());
    reviewed(result);
    expect(result.synthetic).toBe(true);
    expect(result.dispatchAllowed).toBe(false);
    expect(result.realIdentityVerified).toBe(false);
    expect(result.durableStorageVerified).toBe(false);
  });
  it("derives deterministic binding from project, request, subject, session and nonce", () => {
    const result = reviewGeminiTrustedAdmissionEvidenceOffline(packet());
    reviewed(result);
    expect(result.admissionBindingDigest).toBe(EXPECTED_BINDING);
    expect(result.requestDigest).toBe(REQUEST);
    expect(result.projectBindingDigest).toBe(PROJECT);
  });
  it("preserves only the bounded mock session expiry", () => {
    const result = reviewGeminiTrustedAdmissionEvidenceOffline(packet());
    reviewed(result);
    expect(result.expiresAtEpochMs).toBe(NOW + 30_000);
  });
  it("accepts a second safe clock instant inside the same 60-second fixture window", () => {
    const result = reviewGeminiTrustedAdmissionEvidenceOffline(
      packet({ policy: policy({ nowEpochMs: NOW + 20_000 }) }),
    );
    reviewed(result);
    expect(result.expiresAtEpochMs).toBe(NOW + 30_000);
  });
  it("accepts a shorter coherent synthetic session under an explicit shorter policy", () => {
    const result = reviewGeminiTrustedAdmissionEvidenceOffline(packet({
      session: session({
        issuedAtEpochMs: NOW - 5_000, expiresAtEpochMs: NOW + 5_000,
      }),
      policy: policy({ maxSessionAgeMs: 10_000 }),
    }));
    reviewed(result);
    expect(result.synthetic).toBe(true);
  });
  it("keeps raw subject, nonce, session, issuer and account details out of the reviewed packet", () => {
    const result = reviewGeminiTrustedAdmissionEvidenceOffline(packet());
    reviewed(result);
    const sanitized = JSON.stringify(result);
    for (const sensitive of [SUBJECT, SESSION, NONCE, "offline-issuer", "dot-local-trial"]) {
      expect(sanitized).not.toContain(sensitive);
    }
    expect(sanitized).not.toContain("API_KEY");
  });
  it("blocks absent, forged or elevated I-stage plans", () => {
    for (const change of [
      { status: "blocked" }, { requestDigest: "f".repeat(64) },
      { projectBindingDigest: "f".repeat(64) }, { route: "generateContent" },
      { synthetic: false }, { dispatchAllowed: true },
      { realIdentityVerified: true }, { durableStorageVerified: true },
      { maxAttempts: 2 }, { extra: "token" },
    ]) expect(reviewGeminiTrustedAdmissionEvidenceOffline(
      packet({ plan: plan(change) }),
    ).status).toBe("blocked");
  });
  it("blocks swapped H-stage identities or false claims of real verification", () => {
    for (const change of [
      { status: "blocked" }, { subjectDigest: "f".repeat(64) },
      { nonceDigest: "f".repeat(64) }, { requestDigest: "f".repeat(64) },
      { projectBindingDigest: "f".repeat(64) }, { dispatchAllowed: true },
      { realIdentityVerified: true }, { unexpected: "credential" },
    ]) expect(reviewGeminiTrustedAdmissionEvidenceOffline(
      packet({ identity: identity(change) }),
    ).status).toBe("blocked");
  });
  it("blocks unreviewed, forged, or suspiciously durable H-stage project claims", () => {
    for (const change of [
      { status: "blocked" }, { requestDigest: "f".repeat(64) },
      { projectBindingDigest: "f".repeat(64) }, { dispatchAllowed: true },
      { realIdentityVerified: true }, { durableStorageVerified: true },
      { hiddenKey: "unsafe" },
    ]) expect(reviewGeminiTrustedAdmissionEvidenceOffline(
      packet({ projectClaim: claim(change) }),
    ).status).toBe("blocked");
  });
  it("blocks mock assertion mismatch, expiration, replay scope or unapproved elevation", () => {
    for (const change of [
      { verification: "real-authenticated" }, { scope: "multi-shot" },
      { issuer: "wrong" }, { audience: "wrong" },
      { subjectDigest: "f".repeat(64) }, { sessionDigest: "f".repeat(64) },
      { nonceDigest: "f".repeat(64) }, { requestDigest: "f".repeat(64) },
      { projectBindingDigest: "f".repeat(64) },
      { issuedAtEpochMs: NOW + 1 }, { expiresAtEpochMs: NOW },
      { issuedAtEpochMs: NOW - 100_000 }, { expiresAtEpochMs: NOW + 30_001 },
      { credential: "secret" },
    ]) expect(reviewGeminiTrustedAdmissionEvidenceOffline(
      packet({ session: session(change) }),
    ).status).toBe("blocked");
  });
  it("rejects invalid server-policy fixture, malformed integers and widened scope", () => {
    for (const change of [
      { developerOnly: false }, { requireLocalContext: false },
      { maxAttempts: 2 }, { expectedIssuer: "wrong" },
      { expectedAudience: "wrong" }, { authorizedSubjectDigest: "f".repeat(64) },
      { expectedNonceDigest: "f".repeat(64) },
      { expectedSessionDigest: "f".repeat(64) },
      { maxSessionAgeMs: 0 }, { maxSessionAgeMs: 600_001 },
      { nowEpochMs: NaN }, { nowEpochMs: 1.5 },
      { additional: "unsafe" },
    ]) expect(reviewGeminiTrustedAdmissionEvidenceOffline(
      packet({ policy: policy(change) }),
    ).status).toBe("blocked");
  });
  it("contains no HTTP, credentials, account modification or existing-route wiring", () => {
    const network = vi.spyOn(globalThis, "fetch");
    try {
      const outcome = reviewGeminiTrustedAdmissionEvidenceOffline(packet());
      expect(outcome.dispatchAllowed).toBe(false);
      expect(network).not.toHaveBeenCalled();
    } finally {
      network.mockRestore();
    }
    const source = readFileSync(resolve(process.cwd(), "lib/exploreGeminiTrustedAdmission.ts"), "utf8");
    for (const forbidden of [
      "process.env", "GEMINI_API_KEY", "fetch(", "globalThis.fetch",
      "localStorage", "console.log", "new PrismaClient", "new Pool(",
      "generativelanguage.googleapis.com",
    ]) expect(source).not.toContain(forbidden);
    for (const route of [
      "app/api/ai/explore/route.ts", "app/api/ai/plan/route.ts",
    ]) expect(readFileSync(resolve(process.cwd(), route), "utf8"))
      .not.toContain("exploreGeminiTrustedAdmission");
  });
});
