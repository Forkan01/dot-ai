#!/usr/bin/env node
/**
 * E4-B3C-T read-only Windows identity + ACL observations.
 *
 * Exactly one supported command: --status. This is NOT a login challenge,
 * credential retrieval, ACL repair, approval, secret access, or live trial.
 * No caller-provided path, prompt, account, key or project data is accepted.
 *
 * Windows PowerShell gets the current process-token SID and reads Get-Acl of
 * a fixed home-folder ledger. It prints ONLY a fixed boolean/status packet.
 * Node discards raw diagnostic output and fails closed on any uncertainty.
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const testRunner = resolve(scriptRoot, "node_modules", "vitest", "vitest.mjs");
const testSuite = resolve(scriptRoot, "tests", "e4b3cTWindowsSecurityAudit.test.ts");

/*
 * Built-in command only, no shell/user interpolation, no -ExecutionPolicy
 * Bypass, no Write-Error text or personal identifier output. The script
 * reads WindowsIdentity and Get-Acl only, never mutates ACL or filesystem.
 * Broad grants are advisory: domain groups/effective-access checks are NOT
 * comprehensive, so the audit always leaves windowsAclVerified=false.
 */
const READ_ONLY_POWERSHELL = String.raw`
$ErrorActionPreference = 'Stop'
try {
  $ident = [System.Security.Principal.WindowsIdentity]::GetCurrent()
  $sidSeen = ($null -ne $ident.User) -and (-not [string]::IsNullOrEmpty($ident.User.Value))
  if (-not $sidSeen) { exit 11 }
  # Do not assign to PowerShell's automatic read-only $HOME variable.
  $profileFolder = [Environment]::GetFolderPath('UserProfile')
  if ([string]::IsNullOrWhiteSpace($profileFolder)) { exit 11 }
  $target = [System.IO.Path]::Combine($profileFolder, '.dot-ai-gemini-trial-ledger')
  $state = 'not-initialized'
  $aclRead = $false
  $ownerMatch = $false
  $inheritanceProtected = $false
  $broadWrite = $false
  if (Test-Path -LiteralPath $target -ErrorAction Stop) {
    $item = Get-Item -LiteralPath $target -Force -ErrorAction Stop
    if ((-not $item.PSIsContainer) -or
        (($item.Attributes -band [System.IO.FileAttributes]::ReparsePoint) -ne 0)) {
      $state = 'unsafe-target'
    } else {
      $state = 'folder-observed'
      $acl = Get-Acl -LiteralPath $target -ErrorAction Stop
      $ownerSid = $acl.GetOwner([System.Security.Principal.SecurityIdentifier]).Value
      $ownerMatch = [string]::Equals($ownerSid, $ident.User.Value,
        [System.StringComparison]::OrdinalIgnoreCase)
      $inheritanceProtected = [bool]$acl.AreAccessRulesProtected
      $broadSids = @('S-1-1-0', 'S-1-5-11', 'S-1-5-32-545')
      $writeMask = [int64][System.Security.AccessControl.FileSystemRights]::Write
      $modifyMask = [int64][System.Security.AccessControl.FileSystemRights]::Modify
      $fullMask = [int64][System.Security.AccessControl.FileSystemRights]::FullControl
      $aclMask = [int64][System.Security.AccessControl.FileSystemRights]::ChangePermissions
      $ownerMask = [int64][System.Security.AccessControl.FileSystemRights]::TakeOwnership
      $mask = $writeMask -bor $modifyMask -bor $fullMask -bor $aclMask -bor $ownerMask
      foreach ($rule in $acl.GetAccessRules($true, $true,
        [System.Security.Principal.SecurityIdentifier])) {
        if ($rule.AccessControlType -eq
          [System.Security.AccessControl.AccessControlType]::Allow -and
          $broadSids -contains $rule.IdentityReference.Value -and
          (([int64]$rule.FileSystemRights -band $mask) -ne 0)) {
          $broadWrite = $true
        }
      }
      $aclRead = $true
    }
  }
  [pscustomobject]@{
    format = 'dot-windows-audit-observation-v1'
    identitySidObserved = [bool]$sidSeen
    ledgerState = $state
    aclReadable = [bool]$aclRead
    ownerMatchesCurrentSid = [bool]$ownerMatch
    aclInheritanceProtected = [bool]$inheritanceProtected
    broadWriteAllowObserved = [bool]$broadWrite
  } | ConvertTo-Json -Compress -Depth 2
} catch {
  exit 12
}
`;

function fallback(reason) {
  return {
    stage: "E4-B3C-T", status: "blocked", reason,
    osTokenSidObserved: false, ledgerState: "not-inspected",
    aclReadable: false, ownerMatchesCurrentSid: false,
    aclInheritanceProtected: false, broadWriteAllowObserved: false,
    windowsAclVerified: false, freshOperatorChallengeVerified: false,
    operatorAuthenticated: false, googleProjectVerified: false,
    billingVerified: false, liveConsentVerified: false,
    credentialProvider: "windows-credential-manager-design-only",
    credentialLoaded: false, keyReadAllowed: false,
    globallyDurableOneUse: false, providerRequests: 0,
    dispatchAllowed: false,
  };
}

function sanitizedEvidence(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  const keys = ["format", "identitySidObserved", "ledgerState",
    "aclReadable", "ownerMatchesCurrentSid", "aclInheritanceProtected",
    "broadWriteAllowObserved"];
  if (Object.keys(value).length !== keys.length ||
    !keys.every(key => Object.hasOwn(value, key))) return null;
  if (value.format !== "dot-windows-audit-observation-v1" ||
    !["not-initialized", "folder-observed", "unsafe-target"]
      .includes(value.ledgerState) ||
    keys.slice(1).filter(key => key !== "ledgerState")
      .some(key => typeof value[key] !== "boolean")) return null;
  return value;
}

function localReport(evidence) {
  if (!evidence) return fallback("T_WINDOWS_PROBE_UNAVAILABLE");
  const result = {
    ...fallback(null),
    status: "observed-offline",
    osTokenSidObserved: evidence.identitySidObserved,
    ledgerState: evidence.ledgerState,
    aclReadable: evidence.aclReadable,
    ownerMatchesCurrentSid: evidence.ownerMatchesCurrentSid,
    aclInheritanceProtected: evidence.aclInheritanceProtected,
    broadWriteAllowObserved: evidence.broadWriteAllowObserved,
  };
  if (!evidence.identitySidObserved) {
    result.status = "blocked";
    result.reason = "T_NO_OS_SID_EVIDENCE";
  } else if (evidence.ledgerState === "not-initialized") {
    if (evidence.aclReadable || evidence.ownerMatchesCurrentSid ||
      evidence.aclInheritanceProtected || evidence.broadWriteAllowObserved) {
      return fallback("T_EVIDENCE_CONTRADICTORY");
    }
    result.reason = "T_LEDGER_NOT_INITIALIZED";
  } else if (evidence.ledgerState === "unsafe-target") {
    result.status = "blocked";
    result.reason = "T_LEDGER_TARGET_UNSAFE";
  } else if (!evidence.aclReadable) {
    result.status = "blocked";
    result.reason = "T_ACL_UNAVAILABLE";
  } else if (!evidence.ownerMatchesCurrentSid) {
    result.status = "blocked";
    result.reason = "T_LEDGER_OWNER_MISMATCH";
  } else if (evidence.broadWriteAllowObserved) {
    result.status = "blocked";
    result.reason = "T_BROAD_WRITE_ALLOW_OBSERVED";
  } else {
    result.reason = evidence.aclInheritanceProtected ?
      "T_ACL_SNAPSHOT_NEEDS_REVIEW" : "T_INHERITED_ACL_UNVERIFIED";
  }
  return result;
}

if (process.argv.length !== 3 ||
  (process.argv[2] !== "--status" && process.argv[2] !== "--rehearsal")) {
  process.stderr.write(
    "Usage: node scripts/dot-gemini-windows-security.mjs --status|--rehearsal\n",
  );
  process.exitCode = 2;
} else if (process.argv[2] === "--rehearsal") {
  if (!existsSync(testRunner) || !existsSync(testSuite)) {
    process.stderr.write("Install the existing Vitest dependency first.\n");
    process.exitCode = 2;
  } else {
    process.stdout.write(
      "DOT AI — WINDOWS SECURITY AUDIT OFFLINE TESTS ONLY\n",
    );
    const run = spawnSync(
      process.execPath, [testRunner, "run", testSuite, "--reporter=verbose"],
      { cwd: scriptRoot, stdio: "inherit", shell: false },
    );
    process.exitCode = run.error ? 1 : run.status === 0 ? 0 : 1;
  }
} else {
  let result = fallback("T_WINDOWS_PROBE_UNAVAILABLE");
  if (process.platform === "win32") {
    // PowerShell 5.1 expects UTF-16LE base64 for -EncodedCommand.
    // This is a fixed, checked-in READ-ONLY script, never caller content.
    // Encoding avoids Windows native-argument newline/quoting truncation.
    const encoded = Buffer.from(READ_ONLY_POWERSHELL, "utf16le")
      .toString("base64");
    const probe = spawnSync("powershell.exe",
      ["-NoProfile", "-NonInteractive", "-EncodedCommand", encoded],
      {
        encoding: "utf8", timeout: 8000, maxBuffer: 8192,
        shell: false, windowsHide: true,
      });
    if (probe.error) {
      result = fallback("T_WINDOWS_LAUNCH_OR_TIMEOUT");
    } else if (probe.status === 11) {
      result = fallback("T_WINDOWS_TOKEN_OR_HOME_UNAVAILABLE");
    } else if (probe.status === 12) {
      result = fallback("T_WINDOWS_READ_ONLY_PROBE_EXCEPTION");
    } else if (probe.status !== 0) {
      result = fallback("T_WINDOWS_POWERSHELL_NONZERO");
    } else if (!probe.stdout || !probe.stdout.trim()) {
      result = fallback("T_WINDOWS_PROBE_OUTPUT_EMPTY");
    } else if (probe.stdout.length > 4096) {
      result = fallback("T_WINDOWS_PROBE_OUTPUT_TOO_LARGE");
    } else {
      try {
        const parsed = JSON.parse(probe.stdout.trim());
        const evidence = sanitizedEvidence(parsed);
        result = localReport(evidence);
      } catch {
        result = fallback("T_WINDOWS_PROBE_OUTPUT_INVALID");
      }
    }
  }
  process.stdout.write(`DOT_WINDOWS_SECURITY_AUDIT ${JSON.stringify(result)}\n`);
  // Blocked observation is informative. No caller can turn it into a send.
  process.exitCode = 0;
}
