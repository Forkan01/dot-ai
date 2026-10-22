import { createHash } from "node:crypto";
import {
  lstatSync, mkdtempSync, readFileSync, readdirSync,
  rmSync, writeFileSync,
} from "node:fs";
import { tmpdir, userInfo } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GeminiNativeTrialWireReviewV1 } from "@/lib/exploreGeminiNativeTrialWire";
import { previewRestrictedGeminiSingleTrialOffline } from "@/lib/exploreGeminiSingleTrialAdapter";
import {
  reserveGeminiLocalTrialOnceOffline,
  reviewGeminiLocalTrialPreparationOffline,
  type GeminiLocalTrialPreparationReviewV1,
} from "@/lib/exploreGeminiLocalTrialSafeguards";

const BODY = JSON.stringify({
  model: "gemini-3.8-flash",
  system_instruction: "Synthetic local trial only",
  input: "Explain a switch in an electric circuit",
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

function review(project = PROJECT, requestDigest = REQUEST):
  GeminiLocalTrialPreparationReviewV1 {
  const wire = {
    status: "native-wire-reviewed-offline",
    reason: null, bodyJson: BODY, requestDigest: REQUEST,
    projectAlias: "private-dot-trial-demo",
    dispatchAllowed: false, liveTransportEnabled: false,
  } as GeminiNativeTrialWireReviewV1;
  const preview = previewRestrictedGeminiSingleTrialOffline(wire);
  return reviewGeminiLocalTrialPreparationOffline({
    preview: { ...preview, requestDigest } as typeof preview,
    projectBindingDigest: project,
    expectedOsUsername: userInfo().username,
    requestedAtEpochMs: NOW - 60_000,
    expiresAtEpochMs: NOW + 60_000,
    nowEpochMs: NOW,
    acknowledgement: "offline-preparation-only",
    credentialPolicy: "do-not-load",
    maxRequests: 1,
  });
}

describe("E4-B3C-O — local-only atomic one-use reservation", () => {
  let stateDir: string;
  beforeEach(() => { stateDir = mkdtempSync(join(tmpdir(), "dot-e4-o-")); });
  afterEach(() => { rmSync(stateDir, { recursive: true, force: true }); });

  it("creates one durable local tombstone without any credential", () => {
    const result = reserveGeminiLocalTrialOnceOffline(review(), stateDir);
    expect(result.status).toBe("local-reservation-recorded-offline");
    if (result.status !== "local-reservation-recorded-offline") return;
    expect(result.localReservationRecorded).toBe(true);
    expect(result.durableGlobalClaimVerified).toBe(false);
    expect(result.realDeveloperAuthenticated).toBe(false);
    expect(result.credentialLoaded).toBe(false);
    expect(result.dispatchAllowed).toBe(false);
    const files = readdirSync(stateDir);
    expect(files).toEqual([`${PROJECT}.trial-reserved`]);
    const text = readFileSync(join(stateDir, files[0]), "utf8");
    expect(text).toContain('"status":"reserved-offline-never-dispatched"');
    expect(text).not.toContain("API_KEY");
  });

  it("blocks repeat reservation for the same project with no automatic cleanup", () => {
    expect(reserveGeminiLocalTrialOnceOffline(review(), stateDir).status)
      .toBe("local-reservation-recorded-offline");
    const repeated = reserveGeminiLocalTrialOnceOffline(review(), stateDir);
    expect(repeated.status).toBe("blocked");
    expect(repeated.reason).toBe("O_LOCAL_PROJECT_ALREADY_RESERVED");
    expect(readdirSync(stateDir)).toHaveLength(1);
  });

  it("permits a different local project digest in the same directory", () => {
    expect(reserveGeminiLocalTrialOnceOffline(review(), stateDir).status)
      .toBe("local-reservation-recorded-offline");
    const otherProject = "b".repeat(64);
    expect(reserveGeminiLocalTrialOnceOffline(
      review(otherProject), stateDir,
    ).status).toBe("local-reservation-recorded-offline");
    expect(readdirSync(stateDir)).toHaveLength(2);
  });

  it("blocks a different request for the same project once tombstone exists", () => {
    expect(reserveGeminiLocalTrialOnceOffline(review(), stateDir).status)
      .toBe("local-reservation-recorded-offline");
    const changed = review(PROJECT, "f".repeat(64));
    expect(changed.status).toBe("local-intent-reviewed-offline");
    expect(reserveGeminiLocalTrialOnceOffline(
      changed, stateDir,
    ).status).toBe("blocked");
  });

  it("treats a preexisting partial or corrupted record as consumed", () => {
    const sentinel = join(stateDir, `${PROJECT}.trial-reserved`);
    writeFileSync(sentinel, "{partial write");
    const attempt = reserveGeminiLocalTrialOnceOffline(review(), stateDir);
    expect(attempt.status).toBe("blocked");
    expect(attempt.reason).toBe("O_LOCAL_PROJECT_ALREADY_RESERVED");
    expect(readFileSync(sentinel, "utf8")).toBe("{partial write");
  });

  it("serializes competing local attempts with only one exclusive create", async () => {
    const [first, second] = await Promise.all([
      Promise.resolve().then(() => reserveGeminiLocalTrialOnceOffline(review(), stateDir)),
      Promise.resolve().then(() => reserveGeminiLocalTrialOnceOffline(review(), stateDir)),
    ]);
    expect([first.status, second.status].sort()).toEqual([
      "blocked", "local-reservation-recorded-offline",
    ]);
    expect(readdirSync(stateDir)).toHaveLength(1);
  });

  it("rejects relative or nonexistent state locations without making any files", () => {
    expect(reserveGeminiLocalTrialOnceOffline(review(), "relative/state").status)
      .toBe("blocked");
    expect(reserveGeminiLocalTrialOnceOffline(
      review(), join(stateDir, "not-created"),
    ).status).toBe("blocked");
    expect(readdirSync(stateDir)).toHaveLength(0);
  });

  it("rejects using a regular file as the state directory", () => {
    const file = join(stateDir, "some-file");
    writeFileSync(file, "not a directory");
    expect(reserveGeminiLocalTrialOnceOffline(review(), file).status)
      .toBe("blocked");
    expect(readFileSync(file, "utf8")).toBe("not a directory");
  });

  it("rejects forged preparation approvals and never writes to disk", () => {
    const valid = review();
    expect(valid.status).toBe("local-intent-reviewed-offline");
    if (valid.status !== "local-intent-reviewed-offline") return;
    for (const patch of [
      { dispatchAllowed: true }, { realDeveloperAuthenticated: true },
      { liveConsentVerified: true }, { credentialLoaded: true },
      { requestDigest: "not-a-digest" }, { extraPermission: true },
    ]) {
      const forged = { ...valid, ...patch } as GeminiLocalTrialPreparationReviewV1;
      expect(reserveGeminiLocalTrialOnceOffline(forged, stateDir).status)
        .toBe("blocked");
    }
    expect(readdirSync(stateDir)).toHaveLength(0);
  });

  it("persists local tombstones without invoking fetch or storing secrets", () => {
    const request = vi.spyOn(globalThis, "fetch");
    try {
      const result = reserveGeminiLocalTrialOnceOffline(review(), stateDir);
      expect(result.status).toBe("local-reservation-recorded-offline");
      expect(request).not.toHaveBeenCalled();
    } finally { request.mockRestore(); }
    const path = join(stateDir, `${PROJECT}.trial-reserved`);
    expect(lstatSync(path).isFile()).toBe(true);
    const serialized = readFileSync(path, "utf8");
    expect(serialized).not.toContain("x-goog-api-key");
    expect(serialized).not.toContain("gemini-api-key");
  });
});
