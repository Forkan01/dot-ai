import { createHash } from "node:crypto";
import { userInfo } from "node:os";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { GeminiNativeTrialWireReviewV1 } from "@/lib/exploreGeminiNativeTrialWire";
import {
  runGeminiTrackARehearsalOffline,
  type GeminiTrackARehearsalInputV1,
  type GeminiTrackARehearsalReportV1,
} from "@/lib/exploreGeminiTrackARehearsal";

const BODY = JSON.stringify({
  model: "gemini-3.8-flash",
  system_instruction: "DOT Q synthetic teaching demo",
  input: "Describe the circuit switch in a classroom.",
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

function wire(patch: Record<string, unknown> = {}): GeminiNativeTrialWireReviewV1 {
  return {
    status: "native-wire-reviewed-offline", reason: null,
    bodyJson: BODY, requestDigest: REQUEST,
    projectAlias: "private-dot-trial-demo",
    dispatchAllowed: false, liveTransportEnabled: false, ...patch,
  } as GeminiNativeTrialWireReviewV1;
}
function packet(patch: Record<string, unknown> = {}):
  GeminiTrackARehearsalInputV1 {
  return {
    wire: wire(),
    projectBindingDigest: PROJECT,
    expectedOsUsername: userInfo().username,
    nowEpochMs: NOW,
    ...patch,
  } as GeminiTrackARehearsalInputV1;
}
function report(label: string, value: GeminiTrackARehearsalReportV1): string {
  const entry = {
    label,
    status: value.status,
    initialLocalClaim: value.initialLocalClaim,
    localReplay: value.localReplay,
    scratchLedgerRemoved: value.scratchLedgerRemoved,
    synthetic: value.synthetic,
    networkRequests: value.networkRequests,
    credentialLoaded: value.credentialLoaded,
    dispatchAllowed: value.dispatchAllowed,
    realDeveloperAuthenticated: value.realDeveloperAuthenticated,
    durableGlobalClaimVerified: value.durableGlobalClaimVerified,
    liveConsentVerified: value.liveConsentVerified,
  };
  const line = `DOT_TRACK_A_OFFLINE ${JSON.stringify(entry)}`;
  process.stdout.write(`${line}\n`);
  return line;
}

describe("E4-B3C-Q — private offline Track A runner rehearsal", () => {
  it("completes a safe local reservation plus replay rehearsal", () => {
    const result = runGeminiTrackARehearsalOffline(packet());
    expect(result.status).toBe("track-a-offline-rehearsal-completed");
    if (result.status !== "track-a-offline-rehearsal-completed") return;
    expect(result.initialLocalClaim).toBe("recorded");
    expect(result.localReplay).toBe("blocked");
    expect(result.scratchLedgerRemoved).toBe(true);
    expect(report("local-one-use-rehearsed", result))
      .toContain('"scratchLedgerRemoved":true');
  });

  it("never upgrades mock identity, consent, global durability or dispatch", () => {
    const result = runGeminiTrackARehearsalOffline(packet());
    expect(result.status).toBe("track-a-offline-rehearsal-completed");
    expect(result.synthetic).toBe(true);
    expect(result.realDeveloperAuthenticated).toBe(false);
    expect(result.durableGlobalClaimVerified).toBe(false);
    expect(result.liveConsentVerified).toBe(false);
    expect(result.credentialLoaded).toBe(false);
    expect(result.dispatchAllowed).toBe(false);
    expect(result.networkRequests).toBe(0);
  });

  it("rejects a mismatching OS account label before making a reservation", () => {
    const result = runGeminiTrackARehearsalOffline(packet({
      expectedOsUsername: userInfo().username + "-different",
    }));
    expect(result.status).toBe("blocked");
    expect(result.reason).toBe("Q_REHEARSAL_OPERATOR_OR_POLICY_REJECTED");
    expect(result.scratchLedgerRemoved).toBe(true);
    report("operator-label-mismatch", result);
  });

  it("rejects a forged project-binding digest", () => {
    for (const value of ["not-a-project", "f".repeat(63), "F".repeat(64)]) {
      const result = runGeminiTrackARehearsalOffline(
        packet({ projectBindingDigest: value }),
      );
      expect(result.status).toBe("blocked");
      expect(result.networkRequests).toBe(0);
    }
  });

  it("rejects tampered request digests and dispatch-elevated E-stage wires", () => {
    for (const patch of [
      { requestDigest: "f".repeat(64) },
      { dispatchAllowed: true },
      { liveTransportEnabled: true },
      { status: "blocked" },
      { extra: "unsafe" },
    ]) {
      expect(runGeminiTrackARehearsalOffline(
        packet({ wire: wire(patch) }),
      ).status).toBe("blocked");
    }
  });

  it("rejects invalid timestamp and overflow instead of inventing clock trust", () => {
    for (const time of [
      -1, 0, 1.25, NaN, Number.MAX_SAFE_INTEGER, "now",
    ]) {
      expect(runGeminiTrackARehearsalOffline(
        packet({ nowEpochMs: time }),
      ).status).toBe("blocked");
    }
  });

  it("rejects extra credential, provider transport and consent properties", () => {
    for (const property of [
      { apiKey: "ATTACKER_SENT_VALUE" }, { liveConsent: true },
      { networkEnabled: true }, { claimPath: "." },
      { authToken: "ATTACKER_SENT_VALUE" },
    ]) {
      expect(runGeminiTrackARehearsalOffline(
        packet(property),
      ).status).toBe("blocked");
    }
  });

  it("does not dereference an unapproved apiKey getter", () => {
    const input = packet() as unknown as Record<string, unknown>;
    const getSecret = vi.fn(() => { throw Error("KEY_SHOULD_NOT_BE_READ"); });
    Object.defineProperty(input, "apiKey", {
      enumerable: true, get: getSecret,
    });
    const result = runGeminiTrackARehearsalOffline(
      input as unknown as GeminiTrackARehearsalInputV1,
    );
    expect(result.status).toBe("blocked");
    expect(getSecret).not.toHaveBeenCalled();
  });

  it("never calls fetch even when valid and with a credential-like payload", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      const ok = runGeminiTrackARehearsalOffline(packet());
      const bad = runGeminiTrackARehearsalOffline(packet({
        apiKey: "NEVER_SEND",
      }));
      expect(ok.status).toBe("track-a-offline-rehearsal-completed");
      expect(bad.status).toBe("blocked");
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });

  it("produces an allowlisted redacted report without request text or digests", () => {
    const result = runGeminiTrackARehearsalOffline(packet());
    const line = report("redacted-policy-summary", result);
    for (const privateValue of [
      "DOT Q synthetic teaching demo",
      "Describe the circuit switch",
      PROJECT, REQUEST,
      "private-dot-trial-demo",
    ]) expect(line).not.toContain(privateValue);
    expect(line).not.toContain("apiKey");
    expect(line).toContain('"networkRequests":0');
  });

  it("rehearsal can run repeatedly without reserving a REAL Google project", () => {
    const one = runGeminiTrackARehearsalOffline(packet());
    const two = runGeminiTrackARehearsalOffline(packet());
    expect(one.status).toBe("track-a-offline-rehearsal-completed");
    expect(two.status).toBe("track-a-offline-rehearsal-completed");
    expect(one.scratchLedgerRemoved).toBe(true);
    expect(two.scratchLedgerRemoved).toBe(true);
  });

  it("stays a local CLI with no key loader, provider request, app route or deployment", () => {
    const moduleSource = readFileSync(
      resolve(process.cwd(), "lib/exploreGeminiTrackARehearsal.ts"), "utf8",
    );
    const cli = readFileSync(
      resolve(process.cwd(), "scripts/dot-gemini-track-a-rehearsal.mjs"), "utf8",
    );
    for (const src of [moduleSource, cli]) {
      for (const forbidden of [
        "process.env", "GEMINI_API_KEY", "globalThis.fetch", "fetch(",
        "console.log", "attemptRestrictedGeminiSingleTrial(",
        "generativelanguage.googleapis.com",
      ]) expect(src).not.toContain(forbidden);
    }
    expect(cli).toContain("e4b3cQTrackARehearsal.test.ts");
    expect(cli).toContain("process.argv.length !== 2");
    for (const route of [
      "app/api/ai/explore/route.ts",
      "app/api/ai/plan/route.ts",
      "app/api/ai/infographic/route.ts",
    ]) expect(readFileSync(resolve(process.cwd(), route), "utf8"))
      .not.toContain("exploreGeminiTrackARehearsal");
  });
});
