import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  mkdtempSync, readFileSync, readdirSync, rmSync,
} from "node:fs";
import { tmpdir, userInfo } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GeminiNativeTrialWireReviewV1 } from "@/lib/exploreGeminiNativeTrialWire";
import { reserveGeminiLocalAttemptOffline } from "@/lib/exploreGeminiPersistentLocalLedger";
import {
  reviewGeminiPrivateHostPreflightOffline,
  type GeminiPrivateHostPreflightInputV1,
} from "@/lib/exploreGeminiPrivateHostPreflight";

const BODY = {
  model: "gemini-3.8-flash",
  system_instruction: "DOT synthetic electrical lesson",
  input: "Describe how an electric circuit switch works.",
  response_format: [{
    type: "text", mime_type: "application/json",
    schema: {
      type: "object", properties: { summary: { type: "string" } },
      required: ["summary"], additionalProperties: false,
    },
  }],
  generation_config: { max_output_tokens: 128 },
  tools: [], store: false, stream: false, background: false,
};
const JSON_BODY = JSON.stringify(BODY);
const DIGEST = createHash("sha256").update(JSON_BODY, "utf8").digest("hex");
const PROJECT = "a".repeat(64);
const NOW = 1_790_000_100_000;

function wire(patch: Record<string, unknown> = {}):
  GeminiNativeTrialWireReviewV1 {
  return {
    status: "native-wire-reviewed-offline", reason: null,
    bodyJson: JSON_BODY, requestDigest: DIGEST,
    projectAlias: "private-dot-trial-demo",
    dispatchAllowed: false, liveTransportEnabled: false,
    ...patch,
  } as GeminiNativeTrialWireReviewV1;
}
function input(stateDirectory: string, patch: Record<string, unknown> = {}):
  GeminiPrivateHostPreflightInputV1 {
  return {
    wire: wire(), projectBindingDigest: PROJECT,
    expectedOsUsername: userInfo().username,
    nowEpochMs: NOW, stateDirectory, ...patch,
  } as GeminiPrivateHostPreflightInputV1;
}

describe("E4-B3C-S — isolated offline-only private host preflight", () => {
  let scratch: string;
  beforeEach(() => { scratch = mkdtempSync(join(tmpdir(), "dot-e4-s-")); });
  afterEach(() => { rmSync(scratch, { recursive: true, force: true }); });

  it("reviews N, O and read-only R without declaring real identity or dispatch", () => {
    const result = reviewGeminiPrivateHostPreflightOffline(input(scratch));
    expect(result.status).toBe("offline-preflight-reviewed");
    expect(result.reason).toBeNull();
    expect(result.requestReviewedOffline).toBe(true);
    expect(result.localAccountLabelMatched).toBe(true);
    expect(result.localLedgerStatus).toBe("available-offline");
    expect(result.realDeveloperAuthenticated).toBe(false);
    expect(result.verifiedGoogleProject).toBe(false);
    expect(result.windowsAclVerified).toBe(false);
    expect(result.globalOneUseVerified).toBe(false);
    expect(result.credentialLoaded).toBe(false);
    expect(result.keyReadAllowed).toBe(false);
    expect(result.networkRequests).toBe(0);
    expect(result.dispatchAllowed).toBe(false);
  });

  it("keeps ledger inspection strictly read-only across multiple invocations", () => {
    for (let i = 0; i < 3; i++) {
      expect(reviewGeminiPrivateHostPreflightOffline(input(scratch)).status)
        .toBe("offline-preflight-reviewed");
    }
    expect(readdirSync(scratch)).toEqual([]);
  });

  it("rejects mismatched local account label, without calling it authentication", () => {
    const result = reviewGeminiPrivateHostPreflightOffline(input(scratch, {
      expectedOsUsername: userInfo().username + "-wrong",
    }));
    expect(result.status).toBe("offline-preflight-blocked");
    expect(result.reason).toBe("S_O_OPERATOR_OR_POLICY_DENIED");
    expect(result.realDeveloperAuthenticated).toBe(false);
  });

  it("rejects tampered and elevated E-stage wires", () => {
    for (const patch of [
      { requestDigest: "f".repeat(64) },
      { dispatchAllowed: true },
      { liveTransportEnabled: true },
      { extraPermission: true },
      { status: "blocked" },
    ]) {
      const result = reviewGeminiPrivateHostPreflightOffline(input(scratch, {
        wire: wire(patch),
      }));
      expect(result.status).toBe("offline-preflight-blocked");
      expect(result.dispatchAllowed).toBe(false);
    }
  });

  it("rejects unsafe live-shaped body flags from N", () => {
    const unsafeBody = JSON.stringify({ ...BODY, tools: [{ code_execution: {} }] });
    const result = reviewGeminiPrivateHostPreflightOffline(input(scratch, {
      wire: wire({
        bodyJson: unsafeBody,
        requestDigest: createHash("sha256")
          .update(unsafeBody, "utf8").digest("hex"),
      }),
    }));
    expect(result.status).toBe("offline-preflight-blocked");
    expect(result.reason).toBe("S_N_PREVIEW_DENIED");
  });

  it("rejects malformed synthetic project bindings and unknown state paths", () => {
    for (const patch of [
      { projectBindingDigest: "not-a-project" },
      { projectBindingDigest: "A".repeat(64) },
      { stateDirectory: "relative-path" },
      { stateDirectory: join(scratch, "missing") },
    ]) {
      const result = reviewGeminiPrivateHostPreflightOffline(input(scratch, patch));
      expect(result.status).toBe("offline-preflight-blocked");
      expect(result.dispatchAllowed).toBe(false);
    }
  });

  it("rejects untrusted credential, consent and transport fields outright", () => {
    for (const patch of [
      { apiKey: "NEVER_USE_ME" },
      { userApprovedLive: true },
      { forceDispatch: true },
      { projectId: "caller-controlled" },
      { budget: 20 },
    ]) {
      expect(reviewGeminiPrivateHostPreflightOffline(
        input(scratch, patch),
      ).status).toBe("offline-preflight-blocked");
    }
    expect(readdirSync(scratch)).toHaveLength(0);
  });

  it("rejects accessor-based secret injection without reading its getter", () => {
    const payload = input(scratch) as unknown as Record<string, unknown>;
    const getter = vi.fn(() => { throw Error("SHOULD_NOT_READ_SECRET"); });
    Object.defineProperty(payload, "apiKey", {
      enumerable: true, get: getter,
    });
    expect(reviewGeminiPrivateHostPreflightOffline(
      payload as unknown as GeminiPrivateHostPreflightInputV1,
    ).status).toBe("offline-preflight-blocked");
    expect(getter).not.toHaveBeenCalled();
  });

  it("rejects missing, invalid, or overflowing clocks", () => {
    for (const nowEpochMs of [
      1, -1, NaN, 1.5, Number.MAX_SAFE_INTEGER, "NOW",
    ]) expect(reviewGeminiPrivateHostPreflightOffline(input(scratch, {
      nowEpochMs,
    })).status).toBe("offline-preflight-blocked");
  });

  it("read-only R inspection detects previously spent local attempt", () => {
    const reserve = reserveGeminiLocalAttemptOffline({
      projectBindingDigest: PROJECT, requestDigest: DIGEST,
    }, scratch);
    expect(reserve.status).toBe("attempt-reserved-offline");
    const result = reviewGeminiPrivateHostPreflightOffline(input(scratch));
    expect(result.status).toBe("offline-preflight-blocked");
    expect(result.localLedgerStatus).toBe("consumed-offline");
    expect(result.reason).toBe("S_LOCAL_ATTEMPT_ALREADY_SPENT");
    expect(readdirSync(scratch)).toHaveLength(1);
  });

  it("has no way to upgrade missing project, billing, consent or ACL checks", () => {
    const result = reviewGeminiPrivateHostPreflightOffline(input(scratch));
    expect(result.verifiedGoogleProject).toBe(false);
    expect(result.verifiedBillingCeiling).toBe(false);
    expect(result.liveConsentVerified).toBe(false);
    expect(result.windowsAclVerified).toBe(false);
    expect(result.providerVerified).toBe(false);
    expect(result.credentialPolicy).toBe("do-not-load");
  });

  it("host CLI status is read-only, redacted and never allows live arguments", () => {
    const cli = resolve(process.cwd(), "scripts/dot-gemini-private-host.mjs");
    const result = spawnSync(process.execPath, [cli, "--status"], {
      encoding: "utf8", timeout: 10_000, shell: false,
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("DOT_PRIVATE_HOST_OFFLINE");
    expect(result.stdout).toContain('"networkRequests":0');
    expect(result.stdout).toContain('"dispatchAllowed":false');
    expect(result.stdout).not.toContain(PROJECT);
    expect(result.stdout).not.toContain(DIGEST);
    const invalid = spawnSync(process.execPath,
      [cli, "--live"], {
        encoding: "utf8", timeout: 10_000, shell: false,
      });
    expect(invalid.status).toBe(2);
    const extra = spawnSync(process.execPath,
      [cli, "--status", "--api-key=SHOULD_NOT_READ"], {
        encoding: "utf8", timeout: 10_000, shell: false,
      });
    expect(extra.status).toBe(2);
    expect(extra.stdout).toBe("");
  });

  it("cannot send any network request even for a positive offline preview", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    try {
      expect(reviewGeminiPrivateHostPreflightOffline(
        input(scratch),
      ).status).toBe("offline-preflight-reviewed");
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("remains isolated from API routes, key loaders and permanent reservations", () => {
    const moduleSource = readFileSync(resolve(
      process.cwd(), "lib/exploreGeminiPrivateHostPreflight.ts",
    ), "utf8");
    const cliSource = readFileSync(resolve(
      process.cwd(), "scripts/dot-gemini-private-host.mjs",
    ), "utf8");
    for (const source of [moduleSource, cliSource]) {
      for (const forbidden of [
        "process.env", "GEMINI_API_KEY", "fetch(",
        "globalThis.fetch", "attemptRestrictedGeminiSingleTrial(",
        "reserveGeminiLocalAttemptOffline(",
        "generativelanguage.googleapis.com",
        "createServer(",
      ]) expect(source).not.toContain(forbidden);
    }
    for (const route of [
      "app/api/ai/explore/route.ts", "app/api/ai/plan/route.ts",
      "app/api/ai/infographic/route.ts",
    ]) expect(readFileSync(resolve(process.cwd(), route), "utf8"))
      .not.toContain("exploreGeminiPrivateHostPreflight");
  });
});
