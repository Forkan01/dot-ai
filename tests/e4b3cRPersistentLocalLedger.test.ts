import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  chmodSync, lstatSync, mkdtempSync, readFileSync, readdirSync,
  rmSync, symlinkSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getDotGeminiTrialStateDirectory,
  inspectGeminiLocalAttemptOffline,
  reserveGeminiLocalAttemptOffline,
  type GeminiLocalLedgerBindingV1,
} from "@/lib/exploreGeminiPersistentLocalLedger";

const PROJECT = createHash("sha256").update("SYNTHETIC-FAKE-PROJECT")
  .digest("hex");
const REQUEST = createHash("sha256").update("FAKE-REQUEST-BODY")
  .digest("hex");
function binding(patch: Record<string, unknown> = {}):
  GeminiLocalLedgerBindingV1 {
  return { projectBindingDigest: PROJECT, requestDigest: REQUEST, ...patch }
    as GeminiLocalLedgerBindingV1;
}

describe("E4-B3C-R — real local persistent attempt ledger (no Gemini access)", () => {
  let scratch: string;
  beforeEach(() => { scratch = mkdtempSync(join(tmpdir(), "dot-r-ledger-")); });
  afterEach(() => {
    // Only throwaway directories made by THIS test suite are ever removed.
    if (process.platform !== "win32") chmodSync(scratch, 0o700);
    rmSync(scratch, { recursive: true, force: true });
  });

  it("inspects a fresh private directory as locally available, never authorized", () => {
    const status = inspectGeminiLocalAttemptOffline(binding(), scratch);
    expect(status.status).toBe("available-offline");
    expect(status.stateDirectorySafe).toBe(true);
    expect(status.filesystemExclusiveCreate).toBe(true);
    expect(status.windowsAclVerified).toBe(false);
    expect(status.operatorAuthenticated).toBe(false);
    expect(status.globalOneUseVerified).toBe(false);
    expect(status.credentialLoaded).toBe(false);
    expect(status.dispatchAllowed).toBe(false);
  });

  it("writes a real persistent spent-before-send file and keeps it present", () => {
    const result = reserveGeminiLocalAttemptOffline(binding(), scratch);
    expect(result.status).toBe("attempt-reserved-offline");
    expect(result.localAttemptConsumed).toBe(true);
    expect(result.dispatchAllowed).toBe(false);
    const files = readdirSync(scratch);
    expect(files).toEqual([`${PROJECT}.attempt-spent`]);
    const saved = readFileSync(join(scratch, files[0]), "utf8");
    expect(saved).toContain('"outcome":"spent-before-any-send"');
    expect(saved).toContain(PROJECT);
    expect(saved).not.toContain("FAKE-REQUEST-BODY");
    expect(saved).not.toContain("x-goog-api-key");
    expect(inspectGeminiLocalAttemptOffline(binding(), scratch).status)
      .toBe("consumed-offline");
  });

  it("never refunds the same local project on a second reservation", () => {
    expect(reserveGeminiLocalAttemptOffline(binding(), scratch).status)
      .toBe("attempt-reserved-offline");
    const repeated = reserveGeminiLocalAttemptOffline(binding(), scratch);
    expect(repeated.status).toBe("blocked");
    expect(repeated.reason).toBe("R_LOCAL_ATTEMPT_ALREADY_SPENT");
    expect(repeated.localAttemptConsumed).toBe(true);
    expect(readdirSync(scratch)).toHaveLength(1);
  });

  it("blocks changing the request while retaining the same project binding", () => {
    expect(reserveGeminiLocalAttemptOffline(binding(), scratch).status)
      .toBe("attempt-reserved-offline");
    const updated = binding({ requestDigest: "b".repeat(64) });
    expect(reserveGeminiLocalAttemptOffline(updated, scratch).reason)
      .toBe("R_LOCAL_ATTEMPT_ALREADY_SPENT");
  });

  it("does not conflate two synthetic project binding digests", () => {
    expect(reserveGeminiLocalAttemptOffline(binding(), scratch).status)
      .toBe("attempt-reserved-offline");
    expect(reserveGeminiLocalAttemptOffline(binding({
      projectBindingDigest: "c".repeat(64),
    }), scratch).status).toBe("attempt-reserved-offline");
    expect(readdirSync(scratch)).toHaveLength(2);
  });

  it("treats an existing empty or corrupted attempt file as spent", () => {
    const marker = join(scratch, `${PROJECT}.attempt-spent`);
    writeFileSync(marker, "{partial-file");
    expect(inspectGeminiLocalAttemptOffline(binding(), scratch).status)
      .toBe("consumed-offline");
    expect(reserveGeminiLocalAttemptOffline(binding(), scratch).status)
      .toBe("blocked");
    expect(readFileSync(marker, "utf8")).toBe("{partial-file");
  });

  it("shows a separate Node process sees the same irreversible file", () => {
    expect(reserveGeminiLocalAttemptOffline(binding(), scratch).status)
      .toBe("attempt-reserved-offline");
    const file = join(scratch, `${PROJECT}.attempt-spent`);
    const js = [
      'const fs = require("node:fs");',
      "try {",
      '  fs.openSync(process.argv[1], fs.constants.O_EXCL | fs.constants.O_CREAT | fs.constants.O_WRONLY);',
      '  process.exit(9);',
      "} catch (error) {",
      '  process.exit(error.code === "EEXIST" ? 0 : 8);',
      "}",
    ].join("\n");
    const child = spawnSync(process.execPath, ["-e", js, file], {
      stdio: "ignore", timeout: 10_000, shell: false,
    });
    expect(child.status).toBe(0);
    expect(readdirSync(scratch)).toHaveLength(1);
  });

  it("blocks nonexistent and relative roots without creating new folders", () => {
    expect(inspectGeminiLocalAttemptOffline(
      binding(), "relative-folder",
    ).status).toBe("blocked");
    expect(reserveGeminiLocalAttemptOffline(
      binding(), join(scratch, "absent"),
    ).status).toBe("blocked");
    expect(readdirSync(scratch)).toHaveLength(0);
  });

  it("rejects any state folder inside the Git checkout", () => {
    expect(inspectGeminiLocalAttemptOffline(
      binding(), resolve(process.cwd()),
    ).status).toBe("blocked");
  });

  it("rejects malformed digests, permission extras and credential-looking fields", () => {
    for (const patch of [
      { projectBindingDigest: "not-a-digest" },
      { projectBindingDigest: "D".repeat(64) },
      { requestDigest: "short" },
      { authorization: true },
      { apiKey: "NEVER-READ" },
    ]) expect(reserveGeminiLocalAttemptOffline(
      binding(patch), scratch,
    ).status).toBe("blocked");
    expect(readdirSync(scratch)).toHaveLength(0);
  });

  it("rejects accessor getters without evaluating any credential-looking secret", () => {
    const value = binding() as unknown as Record<string, unknown>;
    const forbidden = vi.fn(() => { throw new Error("DON'T READ"); });
    Object.defineProperty(value, "requestDigest", {
      enumerable: true, get: forbidden,
    });
    expect(reserveGeminiLocalAttemptOffline(
      value as unknown as GeminiLocalLedgerBindingV1, scratch,
    ).status).toBe("blocked");
    expect(forbidden).not.toHaveBeenCalled();
  });

  it("rejects an existing regular file in place of the ledger directory", () => {
    const other = join(scratch, "file");
    writeFileSync(other, "not a directory");
    expect(inspectGeminiLocalAttemptOffline(
      binding(), other,
    ).status).toBe("blocked");
  });

  it.skipIf(process.platform === "win32")(
    "rejects a POSIX ledger directory accessible to other users", () => {
      chmodSync(scratch, 0o755);
      expect(inspectGeminiLocalAttemptOffline(
        binding(), scratch,
      ).status).toBe("blocked");
    },
  );

  it.skipIf(process.platform === "win32")(
    "rejects a symlink masquerading as the ledger directory", () => {
      const link = join(tmpdir(), `dot-r-link-${process.pid}-${Date.now()}`);
      try {
        symlinkSync(scratch, link, "dir");
        expect(inspectGeminiLocalAttemptOffline(
          binding(), link,
        ).status).toBe("blocked");
      } finally {
        rmSync(link, { force: true });
      }
    },
  );

  it("keeps a fixed home-folder ledger path outside the Git checkout", () => {
    const path = getDotGeminiTrialStateDirectory();
    expect(path).toBeTruthy();
    expect(path).toContain(".dot-ai-gemini-trial-ledger");
    expect(path).not.toBe(resolve(process.cwd()));
    expect(path).not.toContain("node_modules");
  });

  it("never calls a provider, accesses a real key or turns on dispatch", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      reserveGeminiLocalAttemptOffline(binding(), scratch);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
    const report = inspectGeminiLocalAttemptOffline(binding(), scratch);
    expect(report.dispatchAllowed).toBe(false);
    expect(report.credentialLoaded).toBe(false);
    expect(report.globalOneUseVerified).toBe(false);
  });

  it("has a non-dispatching local status command and blocks invalid CLI args", () => {
    const runner = resolve(process.cwd(), "scripts/dot-gemini-ledger-status.mjs");
    const status = spawnSync(process.execPath, [runner, "--status"], {
      encoding: "utf8", timeout: 10_000, shell: false,
    });
    expect(status.status).toBe(0);
    expect(status.stdout).toContain("DOT_LEDGER_STATUS");
    expect(status.stdout).toContain('"providerRequests":0');
    expect(status.stdout).toContain('"dispatchAllowed":false');
    const extra = spawnSync(process.execPath,
      [runner, "--init", "--status"], {
        encoding: "utf8", timeout: 10_000, shell: false,
      });
    expect(extra.status).toBe(2);
    expect(extra.stdout).not.toContain("DOT_LEDGER_STATUS");
  });
});
