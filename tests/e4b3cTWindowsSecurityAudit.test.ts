import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  assessWindowsSecurityObservationOffline,
  blockedWindowsSecurityAuditOffline,
  describeWindowsCredentialBoundaryOffline,
  type DotWindowsSecurityObservationV1,
} from "@/lib/exploreGeminiWindowsSecurityAudit";

function sample(
  updates: Record<string, unknown> = {},
): DotWindowsSecurityObservationV1 {
  return {
    format: "dot-windows-audit-observation-v1",
    identitySidObserved: true,
    ledgerState: "not-initialized",
    aclReadable: false,
    ownerMatchesCurrentSid: false,
    aclInheritanceProtected: false,
    broadWriteAllowObserved: false,
    ...updates,
  } as DotWindowsSecurityObservationV1;
}

describe("E4-B3C-T — read-only Windows operator and ACL observations", () => {
  it("recognizes a missing ledger without treating OS identity as authentication", () => {
    const result = assessWindowsSecurityObservationOffline(sample());
    expect(result.status).toBe("observed-offline");
    expect(result.reason).toBe("T_LEDGER_NOT_INITIALIZED");
    expect(result.osTokenSidObserved).toBe(true);
    expect(result.ledgerState).toBe("not-initialized");
    expect(result.operatorAuthenticated).toBe(false);
    expect(result.freshOperatorChallengeVerified).toBe(false);
    expect(result.windowsAclVerified).toBe(false);
    expect(result.dispatchAllowed).toBe(false);
  });

  it("blocks a missing Windows token SID", () => {
    const result = assessWindowsSecurityObservationOffline(sample({
      identitySidObserved: false,
    }));
    expect(result.status).toBe("blocked");
    expect(result.reason).toBe("T_NO_OS_SID_EVIDENCE");
  });

  it("blocks an unsafe target or reparse point observation", () => {
    const result = assessWindowsSecurityObservationOffline(sample({
      ledgerState: "unsafe-target",
    }));
    expect(result.status).toBe("blocked");
    expect(result.reason).toBe("T_LEDGER_TARGET_UNSAFE");
  });

  it("rejects inconsistent missing-ledger data", () => {
    for (const extra of [
      { aclReadable: true }, { ownerMatchesCurrentSid: true },
      { aclInheritanceProtected: true }, { broadWriteAllowObserved: true },
    ]) {
      const result = assessWindowsSecurityObservationOffline(sample(extra));
      expect(result.status).toBe("blocked");
      expect(result.reason).toBe("T_EVIDENCE_CONTRADICTORY");
    }
  });

  it("blocks a ledger folder when its DACL is unreadable", () => {
    const result = assessWindowsSecurityObservationOffline(sample({
      ledgerState: "folder-observed",
    }));
    expect(result.status).toBe("blocked");
    expect(result.reason).toBe("T_ACL_UNAVAILABLE");
  });

  it("blocks another Windows SID being observed as folder owner", () => {
    const result = assessWindowsSecurityObservationOffline(sample({
      ledgerState: "folder-observed", aclReadable: true,
    }));
    expect(result.status).toBe("blocked");
    expect(result.reason).toBe("T_LEDGER_OWNER_MISMATCH");
  });

  it("blocks a broad allow-write ACE even if current SID owns the folder", () => {
    const result = assessWindowsSecurityObservationOffline(sample({
      ledgerState: "folder-observed", aclReadable: true,
      ownerMatchesCurrentSid: true, broadWriteAllowObserved: true,
    }));
    expect(result.status).toBe("blocked");
    expect(result.reason).toBe("T_BROAD_WRITE_ALLOW_OBSERVED");
  });

  it("reports inherited ACLs as unverified, not permission to load keys", () => {
    const result = assessWindowsSecurityObservationOffline(sample({
      ledgerState: "folder-observed", aclReadable: true,
      ownerMatchesCurrentSid: true,
    }));
    expect(result.status).toBe("observed-offline");
    expect(result.reason).toBe("T_INHERITED_ACL_UNVERIFIED");
    expect(result.windowsAclVerified).toBe(false);
    expect(result.keyReadAllowed).toBe(false);
  });

  it("still requires review with a protected ACL and owner match", () => {
    const result = assessWindowsSecurityObservationOffline(sample({
      ledgerState: "folder-observed", aclReadable: true,
      ownerMatchesCurrentSid: true, aclInheritanceProtected: true,
    }));
    expect(result.status).toBe("observed-offline");
    expect(result.reason).toBe("T_ACL_SNAPSHOT_NEEDS_REVIEW");
    expect(result.windowsAclVerified).toBe(false);
    expect(result.globallyDurableOneUse).toBe(false);
    expect(result.liveConsentVerified).toBe(false);
    expect(result.dispatchAllowed).toBe(false);
  });

  it("rejects malformed enums, unknown fields and permission assertions", () => {
    for (const input of [
      null, [], "insecure", { ...sample(), status: "authorized" },
      sample({ ledgerState: "live-ready" }),
      sample({ format: "changed" }),
      sample({ broadWriteAllowObserved: "no" }),
      sample({ identitySidObserved: 1 }),
      sample({ credentialLoaded: true }),
      sample({ apiKey: "DO_NOT_READ" }),
    ]) expect(assessWindowsSecurityObservationOffline(
      input,
    ).status).toBe("blocked");
  });

  it("does not invoke a user-controlled secret getter", () => {
    const fake = sample() as unknown as Record<string, unknown>;
    const getter = vi.fn(() => { throw Error("SHOULD_NOT_READ_KEY"); });
    Object.defineProperty(fake, "identitySidObserved", {
      enumerable: true, get: getter,
    });
    expect(assessWindowsSecurityObservationOffline(fake).status)
      .toBe("blocked");
    expect(getter).not.toHaveBeenCalled();
  });

  it("treats non-plain objects as untrusted OS evidence", () => {
    const clone = Object.create({ inherited: true }) as Record<string, unknown>;
    Object.assign(clone, sample());
    expect(assessWindowsSecurityObservationOffline(clone).status)
      .toBe("blocked");
  });

  it("keeps fallback errors redacted and all security gates closed", () => {
    const fallback = blockedWindowsSecurityAuditOffline();
    expect(fallback.reason).toBe("T_WINDOWS_PROBE_UNAVAILABLE");
    expect(fallback.credentialLoaded).toBe(false);
    expect(fallback.keyReadAllowed).toBe(false);
    expect(fallback.operatorAuthenticated).toBe(false);
    expect(fallback.providerRequests).toBe(0);
    expect(fallback.dispatchAllowed).toBe(false);
  });

  it("defines future Windows Credential Manager as DESIGN ONLY", () => {
    const plan = describeWindowsCredentialBoundaryOffline();
    expect(plan.proposedStore).toBe("windows-credential-manager");
    expect(plan.implementation).toBe("design-only");
    expect(plan.realOperatorChallengeImplemented).toBe(false);
    expect(plan.keyReadAllowed).toBe(false);
    expect(plan.credentialLoaded).toBe(false);
    expect(plan.dispatchAllowed).toBe(false);
  });

  it("runs Windows status CLI without a key, user prompt or mutation", () => {
    const path = resolve(process.cwd(), "scripts/dot-gemini-windows-security.mjs");
    const run = spawnSync(process.execPath, [path, "--status"], {
      encoding: "utf8", timeout: 15_000, shell: false,
    });
    expect(run.status).toBe(0);
    expect(run.stdout).toContain("DOT_WINDOWS_SECURITY_AUDIT");
    const line = run.stdout.trim();
    const parsed = JSON.parse(line.slice("DOT_WINDOWS_SECURITY_AUDIT ".length)) as
      Record<string, unknown>;
    expect(parsed.stage).toBe("E4-B3C-T");
    expect(parsed.windowsAclVerified).toBe(false);
    expect(parsed.operatorAuthenticated).toBe(false);
    expect(parsed.keyReadAllowed).toBe(false);
    expect(parsed.credentialLoaded).toBe(false);
    expect(parsed.providerRequests).toBe(0);
    expect(parsed.dispatchAllowed).toBe(false);
    for (const sensitiveField of [
      "userSid", "ownerSid", "username", "path",
      "apiKey", "accessToken", "securityDescriptor",
    ]) expect(parsed).not.toHaveProperty(sensitiveField);
  }, 25_000); // Windows PowerShell startup can be slow under full-suite contention.

  it("never offers a live mode or accepts a credential argument", () => {
    const path = resolve(process.cwd(), "scripts/dot-gemini-windows-security.mjs");
    for (const args of [
      ["--live"], ["--status", "--key=SHOULD_NOT_EXIST"],
      ["--init"], ["--repair-acl"], ["--claim"], [],
    ]) {
      const run = spawnSync(process.execPath, [path, ...args], {
        encoding: "utf8", timeout: 10_000, shell: false,
      });
      expect(run.status).toBe(2);
      expect(run.stdout).toBe("");
    }
  });

  it("uses only a fixed PowerShell read-only probe and no credential APIs", () => {
    const auditSource = readFileSync(resolve(
      process.cwd(), "scripts/dot-gemini-windows-security.mjs",
    ), "utf8");
    const assessmentSource = readFileSync(resolve(
      process.cwd(), "lib/exploreGeminiWindowsSecurityAudit.ts",
    ), "utf8");
    for (const source of [assessmentSource, auditSource]) {
      for (const forbidden of [
        "process.env", "GEMINI_API_KEY", "fetch(",
        "WriteAllBytes(", "Set-Acl ", "Set-Item ",
        "CredRead(", "CredWrite(", "CredentialManager.get(",
        "attemptRestrictedGeminiSingleTrial(",
        "reserveGeminiLocalAttemptOffline(",
      ]) expect(source).not.toContain(forbidden);
    }
    expect(auditSource).toContain("WindowsIdentity");
    expect(auditSource).toContain("Get-Acl -LiteralPath");
    expect(auditSource).toContain('"-NoProfile", "-NonInteractive"');
    expect(auditSource).toContain("ConvertTo-Json -Compress");
    expect(auditSource).not.toContain('"--live" &&');
    for (const route of [
      "app/api/ai/explore/route.ts",
      "app/api/ai/plan/route.ts",
      "app/api/ai/infographic/route.ts",
    ]) expect(readFileSync(resolve(process.cwd(), route), "utf8"))
      .not.toContain("exploreGeminiWindowsSecurityAudit");
  });
  it("passes the fixed multiline read-only probe as UTF-16LE encoded PowerShell", () => {
    const source = readFileSync(resolve(
      process.cwd(), "scripts/dot-gemini-windows-security.mjs",
    ), "utf8");
    expect(source).toContain('Buffer.from(READ_ONLY_POWERSHELL, "utf16le")');
    expect(source).toContain('"-EncodedCommand"');
    expect(source).not.toContain('"-Command", READ_ONLY_POWERSHELL');
    expect(source).not.toContain('"-ExecutionPolicy"');
    expect(source).toContain("T_WINDOWS_LAUNCH_OR_TIMEOUT");
    expect(source).toContain("T_WINDOWS_TOKEN_OR_HOME_UNAVAILABLE");
    expect(source).toContain("T_WINDOWS_READ_ONLY_PROBE_EXCEPTION");
    expect(source).toContain("T_WINDOWS_PROBE_OUTPUT_INVALID");
  });

  it("never overwrites PowerShell HOME automatic variable in the audit script", () => {
    const source = readFileSync(resolve(
      process.cwd(), "scripts/dot-gemini-windows-security.mjs",
    ), "utf8");
    const script = source.match(
      /const READ_ONLY_POWERSHELL = String\.raw`([\s\S]*?)`;/,
    );
    expect(script).not.toBeNull();
    const powershell = script?.[1] ?? "";
    // PowerShell variable identifiers are case-insensitive. $home collides
    // with the built-in, read-only $HOME and causes exit code 12.
    expect(powershell).not.toMatch(/\$home\s*=/i);
    expect(powershell).toContain(
      "$profileFolder = [Environment]::GetFolderPath('UserProfile')",
    );
    expect(powershell).toContain(
      "[System.IO.Path]::Combine($profileFolder, '.dot-ai-gemini-trial-ledger')",
    );
  });

});
