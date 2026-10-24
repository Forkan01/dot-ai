import { describe, expect, it, vi } from "vitest";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  decodeNativeLedgerEvidence,
  assessNativeLedgerEvidence,
  blockedVLedgerAudit,
} from "../lib/exploreGeminiVLedgerAssessment.mjs";

const base = {
  format: "dot-v-native-ledger-audit-v1",
  ledgerState: "not-initialized",
  tokenSidObserved: true,
  ntfsObserved: false,
  aclReadable: false,
  ownerMatchesTokenSid: false,
  inheritanceProtected: false,
  exactExpectedAllowlist: false,
  broadAllowObserved: false,
};
const evidence = (patch = {}) => ({ ...base, ...patch });
const present = (patch = {}) => evidence({
  ledgerState: "folder-observed",
  ntfsObserved: true, aclReadable: true,
  ownerMatchesTokenSid: true, inheritanceProtected: true,
  exactExpectedAllowlist: true, ...patch,
});
const cli = resolve(process.cwd(), "scripts/dot-gemini-v-ledger-audit.mjs");
const ps = resolve(process.cwd(), "scripts/dot-gemini-v-ledger-audit.ps1");

describe("E4-B3C-V — Windows ledger read-only ACL snapshot", () => {
  it("accepts precisely a missing-ledger observation without falsely certifying it", () => {
    const o = assessNativeLedgerEvidence(evidence());
    expect(o.status).toBe("not-initialized");
    expect(o.reason).toBe("V_LEDGER_NOT_INITIALIZED");
    expect(o.tokenSidObserved).toBe(true);
    expect(o.aclReadable).toBe(false);
    expect(o.dispatchAllowed).toBe(false);
  });
  it("accepts exact observed U-like ACL only as a snapshot, never authorization", () => {
    const o = assessNativeLedgerEvidence(present());
    expect(o.status).toBe("policy-snapshot-matched");
    expect(o.reason).toBe("V_READ_ONLY_SNAPSHOT_NOT_AUTHORIZATION");
    expect(o.exactExpectedAllowlist).toBe(true);
    expect(o.windowsAclFullyVerified).toBe(false);
    expect(o.operatorAuthenticated).toBe(false);
    expect(o.providerRequests).toBe(0);
    expect(o.dispatchAllowed).toBe(false);
  });
  it("rejects untrusted synthetic 'ready' and secret fields", () => {
    for (const input of [
      { ...present(), authorized: true },
      { ...present(), apiKey: "INVALID" },
      { ...present(), credentialLoaded: true },
      { ...present(), status: "allowed" },
      evidence({ ledgerState: "ready" }),
      evidence({ format: "unknown" }),
    ]) expect(assessNativeLedgerEvidence(input).status).toBe("blocked");
  });
  it("refuses invalid scalar or inherited prototype evidence", () => {
    for (const input of [null, undefined, 2, [], {}, "ok",
      Object.assign(Object.create({ inherited: true }), present())]) {
      expect(decodeNativeLedgerEvidence(input)).toBeNull();
    }
  });
  it("rejects an accessor without executing its getter", () => {
    const src = present();
    const getter = vi.fn(() => { throw new Error("secret read"); });
    Object.defineProperty(src, "ntfsObserved", { enumerable: true, get: getter });
    expect(decodeNativeLedgerEvidence(src)).toBeNull();
    expect(getter).not.toHaveBeenCalled();
  });
  it("rejects impossible boolean and contradictory absent-ledger evidence", () => {
    for (const patch of [
      { tokenSidObserved: "true" }, { aclReadable: 1 },
      { ntfsObserved: true }, { ownerMatchesTokenSid: true },
      { inheritanceProtected: true }, { exactExpectedAllowlist: true },
      { broadAllowObserved: true },
    ]) {
      expect(assessNativeLedgerEvidence(evidence(patch)).status)
        .toBe("blocked");
    }
  });
  it("blocks a missing identity SID", () => {
    expect(assessNativeLedgerEvidence(present({
      tokenSidObserved: false,
    })).reason).toBe("V_IDENTITY_UNAVAILABLE");
  });
  it("blocks an unsafe file or reparse target", () => {
    expect(assessNativeLedgerEvidence(evidence({
      ledgerState: "unsafe-target",
    })).reason).toBe("V_LEDGER_UNSAFE_TARGET");
  });
  it("blocks non-NTFS filesystem observations", () => {
    expect(assessNativeLedgerEvidence(present({
      ntfsObserved: false,
    })).reason).toBe("V_NTFS_NOT_OBSERVED");
  });
  it("blocks ACL read errors", () => {
    expect(assessNativeLedgerEvidence(present({
      aclReadable: false,
    })).reason).toBe("V_ACL_UNREADABLE");
  });
  it("blocks ownership mismatches", () => {
    expect(assessNativeLedgerEvidence(present({
      ownerMatchesTokenSid: false,
    })).reason).toBe("V_OWNER_MISMATCH");
  });
  it("blocks unprotected ACL inheritance", () => {
    expect(assessNativeLedgerEvidence(present({
      inheritanceProtected: false,
    })).reason).toBe("V_ACL_INHERITANCE_UNPROTECTED");
  });
  it("blocks observed broad allow entries", () => {
    expect(assessNativeLedgerEvidence(present({
      broadAllowObserved: true,
    })).reason).toBe("V_BROAD_ALLOW_ACE");
  });
  it("blocks an unexpected ACL rule set", () => {
    expect(assessNativeLedgerEvidence(present({
      exactExpectedAllowlist: false,
    })).reason).toBe("V_EXPECTED_ACL_RULES_MISMATCH");
  });
  it("allows only enumerated, redacted probe failure categories", () => {
    const o = blockedVLedgerAudit("PRIVATE\\server\\should-not-print");
    expect(o.reason).toBe("V_PROBE_OUTPUT_INVALID");
    expect(o.credentialLoaded).toBe(false);
    expect(o.googleProjectVerified).toBe(false);
    expect(o.dispatchAllowed).toBe(false);
  });
  it("runs a real read-only Windows status inspection without mutation", () => {
    const run = spawnSync(process.execPath, [cli, "--status"], {
      encoding: "utf8", timeout: 25_000, shell: false,
      windowsHide: true,
    });
    expect(run.status).toBe(0);
    expect(run.stdout.trim()).toMatch(/^DOT_V_LEDGER_AUDIT /);
    const o = JSON.parse(run.stdout.trim().slice("DOT_V_LEDGER_AUDIT ".length));
    expect(o.stage).toBe("E4-B3C-V");
    expect(["blocked", "not-initialized", "policy-snapshot-matched"])
      .toContain(o.status);
    for (const key of [
      "windowsAclFullyVerified", "operatorAuthenticated",
      "freshOperatorChallengeVerified", "credentialStoreConfigured",
      "credentialLoaded", "credentialReadAllowed",
      "googleProjectVerified", "billingVerified",
      "consentForSpecificRequestVerified", "globallyDurableOneUse",
      "dispatchAllowed",
    ]) expect(o[key]).toBe(false);
    expect(o.providerRequests).toBe(0);
    for (const key of [
      "sid", "username", "path", "projectId", "secret", "apiKey",
      "securityDescriptor", "rawError",
    ]) expect(o).not.toHaveProperty(key);
  }, 45_000);
  it("refuses extra CLI arguments, live requests and mutation modes", () => {
    for (const args of [
      [], ["--live"], ["--init"], ["--repair"], ["--delete"],
      ["--status", "--api-key=NEVER"], ["--status", "--path=NEVER"],
    ]) {
      const r = spawnSync(process.execPath, [cli, ...args], {
        encoding: "utf8", timeout: 10_000, shell: false,
      });
      expect(r.status).toBe(2);
      expect(r.stdout).toBe("");
    }
  });
  it("uses fixed Windows PowerShell source with UTF-16LE no user input", () => {
    const node = readFileSync(cli, "utf8");
    expect(node).toContain('Buffer.from(ps, "utf16le")');
    expect(node).toContain('"-EncodedCommand"');
    expect(node).toContain("spawnSync(\"powershell.exe\"");
    expect(node).toContain('process.argv[2] !== "--status"');
    expect(node).not.toContain('"--init-secure-ledger"');
    expect(node).not.toContain("process.env");
    expect(node).toContain("windowsHide: true");
  });
  it("inspects only fixed ledger target, tokens, and ACLs", () => {
    const source = readFileSync(ps, "utf8");
    expect(source).toContain("'.dot-ai-gemini-trial-ledger'");
    expect(source).toContain("WindowsIdentity");
    expect(source).toContain("Get-Acl -LiteralPath $target");
    expect(source).toContain("[System.IO.DriveInfo]::new($root)");
    expect(source).toContain("$acl.AreAccessRulesProtected");
    expect(source).toContain("$expected -notcontains $sid");
    expect(source).toContain("$rules.Count -eq 3");
    expect(source).toContain("GetAccessRules(");
  });
  it("neither mutates the filesystem nor invokes credentials or provider APIs", () => {
    for (const file of [cli, ps,
      resolve(process.cwd(), "lib/exploreGeminiVLedgerAssessment.mjs")]) {
      const source = readFileSync(file, "utf8");
      for (const forbidden of [
        "fetch(", "GEMINI_API_KEY", "process.env", "Invoke-RestMethod",
        "Set-Acl ", "Remove-Item ", "CreateDirectory(",
        "WriteAllBytes(", "WriteFileSync(", "CredRead(", "CredWrite(",
        "reserveGeminiLocalAttemptOffline(",
        "attemptRestrictedGeminiSingleTrial(",
      ]) expect(source).not.toContain(forbidden);
    }
  });
  it("does not connect into frozen server routes or provider adapters", () => {
    for (const path of [
      "app/api/ai/explore/route.ts",
      "app/api/ai/plan/route.ts",
      "app/api/ai/infographic/route.ts",
    ]) {
      expect(readFileSync(resolve(process.cwd(), path), "utf8"))
        .not.toContain("exploreGeminiVLedgerAssessment");
    }
  });
});
