import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const nodeScript = resolve(process.cwd(), "scripts/dot-gemini-u-secure-ledger.mjs");
const psScript = resolve(process.cwd(), "scripts/dot-gemini-u-secure-ledger.ps1");
const cli = readFileSync(nodeScript, "utf8");
const ps = readFileSync(psScript, "utf8");

describe("E4-B3C-U — interactive fixed-location Windows ledger bootstrap", () => {
  it("reports read-only security status without pretending authorization", () => {
    const run = spawnSync(process.execPath, [nodeScript, "--status"], {
      encoding: "utf8", timeout: 35_000, shell: false, windowsHide: true,
    });
    expect(run.status).toBe(0);
    expect(run.stdout.trim()).toMatch(/^DOT_U_SECURE_LEDGER /);
    const out = JSON.parse(run.stdout.trim().slice(
      "DOT_U_SECURE_LEDGER ".length,
    )) as Record<string, unknown>;
    expect(out.stage).toBe("E4-B3C-U");
    expect(["read-only-observed", "blocked"]).toContain(out.status);
    expect(out.windowsAclVerified).toBe(false);
    expect(out.operatorAuthenticated).toBe(false);
    expect(out.freshOperatorChallengeVerified).toBe(false);
    expect(out.googleProjectVerified).toBe(false);
    expect(out.billingVerified).toBe(false);
    expect(out.consentForSpecificRequestVerified).toBe(false);
    expect(out.credentialLoaded).toBe(false);
    expect(out.credentialReadAllowed).toBe(false);
    expect(out.globallyDurableOneUse).toBe(false);
    expect(out.providerRequests).toBe(0);
    expect(out.dispatchAllowed).toBe(false);
    for (const sensitive of [
      "sid", "username", "apiKey", "apiSecret", "projectId",
      "securityDescriptor", "path", "keyValue",
    ]) expect(out).not.toHaveProperty(sensitive);
  }, 40_000);

  it("refuses mutation in non-interactive child processes", () => {
    const run = spawnSync(process.execPath,
      [nodeScript, "--init-secure-ledger"], {
        encoding: "utf8", timeout: 10_000, shell: false,
        stdio: ["pipe", "pipe", "pipe"],
      });
    expect(run.status).toBe(2);
    expect(run.stdout).toContain(
      '"reason":"U_REQUIRES_INTERACTIVE_WINDOWS_TERMINAL"',
    );
    expect(run.stdout).toContain('"dispatchAllowed":false');
  });

  it("rejects undocumented modes and all extra arguments", () => {
    for (const args of [
      [], ["--live"], ["--wipe"], ["--delete"], ["--reset"],
      ["--status", "--key=FORBIDDEN"], ["--status", "C:\\alternate"],
      ["--init-secure-ledger", "--yes"],
      ["--init-secure-ledger", "--project=FORBIDDEN"],
    ]) {
      const run = spawnSync(process.execPath, [nodeScript, ...args], {
        encoding: "utf8", timeout: 10_000, shell: false,
      });
      expect(run.status).toBe(2);
      expect(run.stdout).toBe("");
    }
  });

  it("does not initialize anything on read-only status", () => {
    expect(cli).toContain('cmd === "--status"');
    expect(cli).toContain("auditSnapshot()");
    expect(cli).not.toContain("mkdirSync(");
    expect(cli).not.toContain("writeFileSync(");
    expect(cli).not.toContain("rmdirSync(");
    expect(cli).not.toContain("unlinkSync(");
  });

  it("requires an interactive Windows terminal and a typed phrase", () => {
    expect(cli).toContain('process.platform !== "win32"');
    expect(cli).toContain("!process.stdin.isTTY");
    expect(cli).toContain("!process.stdout.isTTY");
    expect(cli).toContain("CREATE DOT LEDGER");
    expect(cli).toContain('accepted = (await rl.question(');
    expect(cli).toContain("if (!accepted)");
  });

  it("refuses to create if fixed ledger is already present", () => {
    expect(cli).toContain('"T_LEDGER_NOT_INITIALIZED"');
    expect(cli).toContain('"not-initialized"');
    expect(cli).toContain('"U_LEDGER_MUST_BE_UNINITIALIZED"');
    expect(ps).toContain("Test-Path -LiteralPath $target");
    expect(ps).toContain("if (Test-Path -LiteralPath $target -ErrorAction Stop) { exit 43 }");
  });

  it("uses the Windows .NET Framework overload with ACL at creation", () => {
    expect(ps).toContain(
      "[System.IO.Directory]::CreateDirectory($target, $security)",
    );
    expect(ps).toContain("$security.SetAccessRuleProtection($true, $false)");
    expect(ps).toContain("$security.SetOwner($userSid)");
    expect(ps).toContain("FileSystemAccessRule");
    expect(ps).not.toContain("Set-Acl ");
  });

  it("applies intended SID access rules without adding broad user groups", () => {
    expect(ps).toContain(
      "[System.Security.Principal.SecurityIdentifier]::new('S-1-5-18')",
    );
    expect(ps).toContain(
      "[System.Security.Principal.SecurityIdentifier]::new('S-1-5-32-544')",
    );
    expect(ps).toContain("@($userSid, $systemSid, $adminSid)");
    expect(ps).toContain("FileSystemRights]::FullControl");
    expect(ps).not.toContain("'S-1-1-0'");
    expect(ps).not.toContain("'S-1-5-11'");
    expect(ps).not.toContain("'S-1-5-32-545'");
  });

  it("rejects a reparse-point profile directory or target", () => {
    expect(ps).toContain(
      "[System.IO.FileAttributes]::ReparsePoint",
    );
    expect(ps).toContain("$profile.Attributes -band $reparse");
    expect(ps).toContain("$folder.Attributes -band $reparse");
    expect(ps).toContain("Get-Item -LiteralPath $profileFolder");
    expect(ps).toContain("Get-Item -LiteralPath $target");
  });

  it("validates owner, inheritance and a constrained allowlist after creation", () => {
    expect(ps).toContain("Get-Acl -LiteralPath $target");
    expect(ps).toContain("$observed.AreAccessRulesProtected");
    expect(ps).toContain("$observed.GetOwner(");
    expect(ps).toContain("$actualRules.Count -ne 3");
    expect(ps).toContain("$expectedSids -notcontains");
    expect(ps).toContain("$entry.AccessControlType -ne $allow");
    expect(ps).toContain("$entry.FileSystemRights -ne $full");
  });

  it("never deletes or refunds an existing attempt ledger", () => {
    for (const forbidden of [
      "Remove-Item ", "Remove-Item -", "Set-Acl ", "Clear-Content ",
      "Set-Content ", "New-Item -ItemType Directory",
      "reserveGeminiLocalAttemptOffline(",
      "attemptRestrictedGeminiSingleTrial(",
    ]) {
      expect(cli).not.toContain(forbidden);
      expect(ps).not.toContain(forbidden);
    }
  });

  it("never interacts with provider APIs, credentials or caller-key parameters", () => {
    for (const source of [cli, ps]) {
      for (const forbidden of [
        "process.env", "GEMINI_API_KEY",
        "CredRead(", "CredWrite(", "CredentialManager.get(",
        "fetch(", "Invoke-RestMethod", "Invoke-WebRequest",
        "generativelanguage.googleapis.com",
        "UserConsentVerifier.RequestVerificationAsync",
      ]) expect(source).not.toContain(forbidden);
    }
  });

  it("uses a fixed checked-in script with encoded PowerShell arguments", () => {
    expect(cli).toContain('readFileSync(setupScript, "utf8")');
    expect(cli).toContain('Buffer.from(source, "utf16le").toString("base64")');
    expect(cli).toContain('"-NoProfile", "-NonInteractive", "-EncodedCommand"');
    expect(cli).not.toContain("-ExecutionPolicy");
    expect(cli).toContain("shell: false");
    expect(cli).toContain("windowsHide: true");
  });

  it("never leaks the raw Windows subprocess output on failure", () => {
    expect(cli).toContain("run.stdout?.trim() !== marker");
    expect(cli).not.toContain("console.log(run.stdout)");
    expect(cli).not.toContain("console.log(run.stderr)");
    expect(cli).toContain("U_SECURE_DIRECTORY_CREATION_UNVERIFIED");
    expect(ps).toContain("exit 45");
    expect(ps).toContain("DOT_U_LEDGER_CREATED_WITH_PROTECTED_DACL_SNAPSHOT");
  });

  it("does not equate a protected ACL snapshot with authentication", () => {
    expect(cli).toContain("windowsAclVerified: false");
    expect(cli).toContain("operatorAuthenticated: false");
    expect(cli).toContain("globallyDurableOneUse: false");
    expect(cli).toContain('"U_FURTHER_EFFECTIVE_ACCESS_REVIEW_REQUIRED"');
    expect(cli).toContain("consentForSpecificRequestVerified: false");
    expect(cli).toContain("providerRequests: 0");
    expect(cli).toContain("dispatchAllowed: false");
  });

  it("keeps accepted routes, adapters and credential stores disconnected", () => {
    for (const route of [
      "app/api/ai/explore/route.ts", "app/api/ai/plan/route.ts",
      "app/api/ai/infographic/route.ts",
      "lib/exploreGeminiSingleTrialAdapter.ts",
      "lib/exploreGeminiWindowsSecurityAudit.ts",
    ]) {
      const source = readFileSync(resolve(process.cwd(), route), "utf8");
      expect(source).not.toContain("dot-gemini-u-secure-ledger");
      expect(source).not.toContain("dot-gemini-u-secure-ledger.ps1");
    }
  });
});
