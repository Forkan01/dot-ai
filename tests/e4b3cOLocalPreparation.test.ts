import { createHash } from "node:crypto";
import { userInfo } from "node:os";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { GeminiNativeTrialWireReviewV1 } from "@/lib/exploreGeminiNativeTrialWire";
import { previewRestrictedGeminiSingleTrialOffline } from "@/lib/exploreGeminiSingleTrialAdapter";
import {
  describeGeminiCredentialBoundaryOffline,
  reviewGeminiLocalTrialPreparationOffline,
  type GeminiLocalTrialPreparationInputV1,
} from "@/lib/exploreGeminiLocalTrialSafeguards";

const BODY = JSON.stringify({
  model: "gemini-3.8-flash",
  system_instruction: "Synthetic local circuit review",
  input: "Explain what a switch does in a circuit",
  response_format: [{
    type: "text", mime_type: "application/json",
    schema: {
      type: "object", properties: { summary: { type: "string" } },
      required: ["summary"], additionalProperties: false,
    },
  }],
  generation_config: { max_output_tokens: 128 },
  tools: [], store: false, stream: false, background: false,
});
const REQUEST = createHash("sha256").update(BODY, "utf8").digest("hex");
const PROJECT = "a".repeat(64);
const NOW = 1_790_000_100_000;

function preview() {
  const wire = {
    status: "native-wire-reviewed-offline", reason: null,
    bodyJson: BODY, requestDigest: REQUEST,
    projectAlias: "private-dot-trial-demo", dispatchAllowed: false,
    liveTransportEnabled: false,
  } as GeminiNativeTrialWireReviewV1;
  return previewRestrictedGeminiSingleTrialOffline(wire);
}
function candidate(changes: Record<string, unknown> = {}):
  GeminiLocalTrialPreparationInputV1 {
  return {
    preview: preview(),
    projectBindingDigest: PROJECT,
    expectedOsUsername: userInfo().username,
    requestedAtEpochMs: NOW - 60_000,
    expiresAtEpochMs: NOW + 60_000,
    nowEpochMs: NOW,
    acknowledgement: "offline-preparation-only",
    credentialPolicy: "do-not-load",
    maxRequests: 1,
    ...changes,
  } as GeminiLocalTrialPreparationInputV1;
}
function review(changes: Record<string, unknown> = {}) {
  return reviewGeminiLocalTrialPreparationOffline(candidate(changes));
}

describe("E4-B3C-O — offline local operator and secret boundary", () => {
  it("reports a valid local OS-account consistency check with no live trust", () => {
    const result = review();
    expect(result.status).toBe("local-intent-reviewed-offline");
    if (result.status !== "local-intent-reviewed-offline") return;
    expect(result.projectBindingDigest).toBe(PROJECT);
    expect(result.requestDigest).toBe(REQUEST);
    expect(result.osAccountMatched).toBe(true);
    expect(result.realDeveloperAuthenticated).toBe(false);
    expect(result.liveConsentVerified).toBe(false);
    expect(result.credentialLoaded).toBe(false);
    expect(result.dispatchAllowed).toBe(false);
  });
  it("rejects a different local operating-system username", () => {
    const other = userInfo().username + "-different";
    expect(review({ expectedOsUsername: other }).status).toBe("blocked");
  });
  it("rejects malformed usernames and extra authority arguments", () => {
    for (const patch of [
      { expectedOsUsername: "" }, { expectedOsUsername: "x".repeat(129) },
      { trusted: true }, { apiKey: "DO_NOT_READ_OR_USE" },
      { maxRequests: 2 },
    ]) expect(review(patch).status).toBe("blocked");
  });
  it("rejects even a caller-supplied preview that elevates dispatch", () => {
    expect(review({ preview: {
      ...preview(), dispatchAllowed: true,
    } }).status).toBe("blocked");
  });
  it("rejects an unreviewed N preview or model mismatch", () => {
    expect(review({ preview: { ...preview(), status: "blocked" } }).status)
      .toBe("blocked");
    expect(review({ preview: { ...preview(), model: "other-model" } }).status)
      .toBe("blocked");
  });
  it("rejects expired, future and overly long intent windows", () => {
    for (const patch of [
      { nowEpochMs: NOW + 61_000 },
      { requestedAtEpochMs: NOW + 1 },
      { expiresAtEpochMs: NOW },
      { expiresAtEpochMs: NOW + 700_000 },
      { nowEpochMs: NaN },
      { nowEpochMs: 1.2 },
    ]) expect(review(patch).status).toBe("blocked");
  });
  it("requires a no-key-read policy and an explicit offline-only acknowledgment", () => {
    for (const patch of [
      { credentialPolicy: "read-env-key" },
      { acknowledgement: "approve-live-dispatch" },
      { acknowledgement: null },
    ]) expect(review(patch).status).toBe("blocked");
  });
  it("does not read a credential getter even if attacker smuggles one in", () => {
    const input = candidate() as unknown as Record<string, unknown>;
    const keyGetter = vi.fn(() => { throw Error("SECRET_MUST_NOT_BE_READ"); });
    Object.defineProperty(input, "apiKey", {
      enumerable: true, get: keyGetter,
    });
    expect(reviewGeminiLocalTrialPreparationOffline(
      input as unknown as GeminiLocalTrialPreparationInputV1,
    ).status).toBe("blocked");
    expect(keyGetter).not.toHaveBeenCalled();
  });
  it("reports no real key loading, even though a future credential provider is planned", () => {
    expect(describeGeminiCredentialBoundaryOffline()).toEqual({
      credentialSource: "external-local-host-pending",
      credentialLoaded: false, keyReadAllowed: false,
      dispatchAllowed: false,
    });
  });
  it("never sends fetch, logs secrets, modifies DOT routes or calls N live entrypoint", () => {
    const request = vi.spyOn(globalThis, "fetch");
    try {
      const result = review();
      expect(result.dispatchAllowed).toBe(false);
      expect(request).not.toHaveBeenCalled();
    } finally {
      request.mockRestore();
    }
    const src = readFileSync(
      resolve(process.cwd(), "lib/exploreGeminiLocalTrialSafeguards.ts"),
      "utf8",
    );
    for (const forbidden of [
      "process.env", "GEMINI_API_KEY", "fetch(", "globalThis.fetch",
      "console.log", "localStorage", "attemptRestrictedGeminiSingleTrial(",
    ]) expect(src).not.toContain(forbidden);
    for (const route of [
      "app/api/ai/explore/route.ts", "app/api/ai/plan/route.ts",
      "app/api/ai/infographic/route.ts",
    ]) expect(readFileSync(resolve(process.cwd(), route), "utf8"))
      .not.toContain("exploreGeminiLocalTrialSafeguards");
  });
});
