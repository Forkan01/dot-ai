import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { GeminiTrialAuthorityReviewV1 } from "@/lib/exploreGeminiTrialAuthority";
import {
  reviewGeminiTrustedIdentityBoundaryOffline,
  type GeminiIdentityTrustPolicyV1,
  type GeminiVerifiedIdentityClaimsV1,
  type GeminiTrustedIdentityReviewV1,
} from "@/lib/exploreGeminiTrustedBoundary";

const PROJECT = "a".repeat(64);
const REQUEST = "b".repeat(64);
const SUBJECT = "c".repeat(64);
const SESSION = "d".repeat(64);
const NONCE = "e".repeat(64);
const ASSERTION = { opaque: "synthetic-unverified-assertion" };

function authority(patch: Record<string, unknown> = {}): GeminiTrialAuthorityReviewV1 {
  return {
    status: "authority-reviewed-offline", reason: null,
    requestDigest: REQUEST, providerProjectBindingDigest: PROJECT,
    reviewerSessionDigest: SESSION, dispatchAllowed: false,
    realIdentityVerified: false, ...patch,
  } as GeminiTrialAuthorityReviewV1;
}
function policy(patch: Record<string, unknown> = {}): GeminiIdentityTrustPolicyV1 {
  return {
    expectedIssuer: "https://accounts.google.com",
    expectedAudience: "dot-private-developer-test-audience",
    authorizedSubjectDigest: SUBJECT, expectedNonceDigest: NONCE,
    nowEpochMs: 102_000, ...patch,
  } as GeminiIdentityTrustPolicyV1;
}
function claims(patch: Record<string, unknown> = {}): GeminiVerifiedIdentityClaimsV1 {
  return {
    issuer: "https://accounts.google.com",
    audience: "dot-private-developer-test-audience",
    subjectDigest: SUBJECT, sessionDigest: SESSION,
    nonceDigest: NONCE, projectBindingDigest: PROJECT,
    requestDigest: REQUEST, issuedAtEpochMs: 100_000,
    expiresAtEpochMs: 130_000, ...patch,
  } as GeminiVerifiedIdentityClaimsV1;
}
function verifier(result: GeminiVerifiedIdentityClaimsV1 | null = claims()) {
  return { verifyAssertion: vi.fn(async (_raw: unknown) => { void _raw; return result; }) };
}
function positive(result: GeminiTrustedIdentityReviewV1):
  asserts result is Extract<GeminiTrustedIdentityReviewV1, { status: "identity-adapter-reviewed-offline" }> {
  expect(result.status).toBe("identity-adapter-reviewed-offline");
  if (result.status !== "identity-adapter-reviewed-offline") {
    throw Error("E4-B3C-H intentional identity-boundary RED");
  }
}

describe("E4-B3C-H RED — injected identity verifier, never genuine authentication", () => {
  it("accepts matching injected verifier output without permitting real dispatch", async () => {
    const result = await reviewGeminiTrustedIdentityBoundaryOffline(
      authority(), ASSERTION, verifier(), policy(),
    );
    positive(result);
    expect(result.dispatchAllowed).toBe(false);
    expect(result.realIdentityVerified).toBe(false);
  });
  it("binds the identity subject, nonce, project and request from exact verified mock output", async () => {
    const result = await reviewGeminiTrustedIdentityBoundaryOffline(
      authority(), ASSERTION, verifier(), policy(),
    );
    positive(result);
    expect(result.subjectDigest).toBe(SUBJECT);
    expect(result.nonceDigest).toBe(NONCE);
    expect(result.projectBindingDigest).toBe(PROJECT);
    expect(result.requestDigest).toBe(REQUEST);
  });
  it("calls the injected verifier exactly once for a structurally valid F-stage review", async () => {
    const fake = verifier();
    const result = await reviewGeminiTrustedIdentityBoundaryOffline(
      authority(), ASSERTION, fake, policy(),
    );
    positive(result);
    expect(fake.verifyAssertion).toHaveBeenCalledExactlyOnceWith(ASSERTION);
  });
  it("returns only opaque identities and omits the synthetic raw assertion", async () => {
    const result = await reviewGeminiTrustedIdentityBoundaryOffline(
      authority(), ASSERTION, verifier(), policy(),
    );
    positive(result);
    expect(JSON.stringify(result)).not.toContain("synthetic-unverified-assertion");
    expect(JSON.stringify(result)).not.toContain("accounts.google.com");
  });
  it("blocks missing, rejected or forged F-stage authority before invoking verifier", async () => {
    for (const bad of [
      authority({ status: "blocked" }), authority({ reason: "unauthorized" }),
      authority({ dispatchAllowed: true }), authority({ realIdentityVerified: true }),
      authority({ requestDigest: "bad" }), authority({ providerProjectBindingDigest: "bad" }),
      null,
    ]) {
      const fake = verifier();
      const r = await reviewGeminiTrustedIdentityBoundaryOffline(
        bad as GeminiTrialAuthorityReviewV1, ASSERTION, fake, policy(),
      );
      expect(r.status).toBe("blocked");
      expect(fake.verifyAssertion).not.toHaveBeenCalled();
    }
  });
  it("requires nonempty assertion and one callable injected verifier", async () => {
    for (const assertion of [null, undefined, "", 0]) {
      expect((await reviewGeminiTrustedIdentityBoundaryOffline(
        authority(), assertion, verifier(), policy(),
      )).status).toBe("blocked");
    }
    for (const invalid of [null, {}, { verifyAssertion: false }]) {
      expect((await reviewGeminiTrustedIdentityBoundaryOffline(
        authority(), ASSERTION,
        invalid as unknown as ReturnType<typeof verifier>, policy(),
      )).status).toBe("blocked");
    }
  });
  it("rejects wrong issuer, audience, subject, nonce, project, request or F session", async () => {
    for (const patch of [
      { issuer: "https://attacker.example" },
      { audience: "malicious-client" },
      { subjectDigest: "f".repeat(64) },
      { nonceDigest: "f".repeat(64) },
      { projectBindingDigest: "f".repeat(64) },
      { requestDigest: "f".repeat(64) },
      { sessionDigest: "f".repeat(64) },
    ]) expect((await reviewGeminiTrustedIdentityBoundaryOffline(
      authority(), ASSERTION, verifier(claims(patch)), policy(),
    )).status).toBe("blocked");
  });
  it("rejects invalid expiry, future issue, overlong lifetime and non-integer clock", async () => {
    for (const patch of [
      { expiresAtEpochMs: 102_000 }, { issuedAtEpochMs: 102_001 },
      { expiresAtEpochMs: 100_000 + 600_001 },
      { issuedAtEpochMs: -1 }, { expiresAtEpochMs: Infinity },
      { issuedAtEpochMs: 100_000.25 },
    ]) expect((await reviewGeminiTrustedIdentityBoundaryOffline(
      authority(), ASSERTION, verifier(claims(patch)), policy(),
    )).status).toBe("blocked");
    for (const patch of [{ nowEpochMs: NaN }, { nowEpochMs: -1 }, { nowEpochMs: 102_000.5 }]) {
      expect((await reviewGeminiTrustedIdentityBoundaryOffline(
        authority(), ASSERTION, verifier(), policy(patch),
      )).status).toBe("blocked");
    }
  });
  it("rejects policy broadening, unexpected fields and prototype tricks", async () => {
    for (const patch of [
      { expectedAudience: "other" }, { expectedIssuer: "other" },
      { authorizedSubjectDigest: "other" }, { expectedNonceDigest: "other" },
      { apiKey: "private" },
    ]) expect((await reviewGeminiTrustedIdentityBoundaryOffline(
      authority(), ASSERTION, verifier(), policy(patch),
    )).status).toBe("blocked");
    expect((await reviewGeminiTrustedIdentityBoundaryOffline(
      authority(), ASSERTION, verifier(claims({ extra: "secret" })), policy(),
    )).status).toBe("blocked");
    const inherited = Object.assign(Object.create({ authority: true }), claims());
    expect((await reviewGeminiTrustedIdentityBoundaryOffline(
      authority(), ASSERTION, verifier(inherited), policy(),
    )).status).toBe("blocked");
  });
  it("blocks a verifier returning null, throwing, or reporting malformed digests", async () => {
    const deny = verifier(null);
    expect((await reviewGeminiTrustedIdentityBoundaryOffline(
      authority(), ASSERTION, deny, policy(),
    )).status).toBe("blocked");
    expect(deny.verifyAssertion).toHaveBeenCalledTimes(1);
    const throws = { verifyAssertion: vi.fn(async () => { throw Error("private-verifier-detail"); }) };
    const result = await reviewGeminiTrustedIdentityBoundaryOffline(
      authority(), ASSERTION, throws, policy(),
    );
    expect(result.status).toBe("blocked");
    expect(throws.verifyAssertion).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(result)).not.toContain("private-verifier-detail");
    expect((await reviewGeminiTrustedIdentityBoundaryOffline(
      authority(), ASSERTION, verifier(claims({ subjectDigest: "bad" })), policy(),
    )).status).toBe("blocked");
  });
  it("does not accept self-declared token claims without a verifier result", async () => {
    const fake = verifier(null);
    expect((await reviewGeminiTrustedIdentityBoundaryOffline(
      authority(), claims(), fake, policy(),
    )).status).toBe("blocked");
    expect(fake.verifyAssertion).toHaveBeenCalledTimes(1);
  });
  it("never reads real credentials or sends network requests", async () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      await reviewGeminiTrustedIdentityBoundaryOffline(
        authority(), ASSERTION, verifier(), policy(),
      );
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
    const source = readFileSync(resolve(process.cwd(), "lib/exploreGeminiTrustedBoundary.ts"), "utf8");
    for (const forbidden of [
      "process.env", "GEMINI_API_KEY", "globalThis.fetch",
      "fetch(", "localStorage", "https://www.googleapis.com",
    ]) expect(source).not.toContain(forbidden);
  });
});
