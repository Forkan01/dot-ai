import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const cli = resolve(process.cwd(), "scripts/dot-gemini-y-credential.mjs");
const native = resolve(process.cwd(),
  "scripts/dot-gemini-y-credential-provision.ps1");

const run = (...args) => spawnSync(process.execPath, [cli, ...args], {
  encoding: "utf8", shell: false, timeout: 10_000, windowsHide: true,
});
const status = () => {
  const r = run("--status");
  expect(r.status).toBe(0);
  expect(r.stdout.startsWith("DOT_Y_CREDENTIAL_PROVISION ")).toBe(true);
  return JSON.parse(
    r.stdout.slice("DOT_Y_CREDENTIAL_PROVISION ".length).trim(),
  );
};

describe("E4-B3C-Y — OS vault opt-in provisioning, no key reads", () => {
  it("supports a read-only status mode with fixed schema", () => {
    const report = status();
    expect(report.stage).toBe("E4-B3C-Y");
    expect(report.status).toBe("not-inspected");
    expect(report.reason).toBe("Y_STATUS_NEVER_READS_CREDENTIAL_STORE");
  });
  it("does not pretend to know whether a key has been saved", () => {
    const r = status();
    expect(r.credentialPresenceVerifiedByStatus).toBe(false);
    expect(r.credentialProvisionedDuringThisInvocation).toBe(false);
  });
  it("does not claim live Google authority after offline status", () => {
    const r = status();
    for (const k of [
      "credentialRead", "keyLoadedIntoNode", "keyPrinted",
      "googleProjectVerified", "billingVerified",
      "modelVerifiedByProvider", "windowsOperatorAuthenticated",
      "specificLiveConsentVerified", "ledgerInitializedByY",
      "globallyDurableOneUse", "dispatchAllowed",
    ]) expect(r[k]).toBe(false);
    expect(r.providerRequests).toBe(0);
  });
  it("uses a single fixed non-secret Windows vault target", () => {
    const r = status();
    expect(r.localOSVault).toBe("windows-credential-manager");
    expect(r.credentialTarget)
      .toBe("DOT-AI/Gemini/DOT-AI-Development-AuthKey-v1");
  });
  it("contains no Google key, project identifier or raw key output", () => {
    const r = JSON.stringify(status());
    expect(r).not.toContain("AQ.");
    expect(r).not.toContain("x-goog-api-key");
    expect(r).not.toContain("AIza");
    expect(r).not.toContain("billingAccount");
    expect(r).not.toContain("projectNumber");
    expect(r).not.toContain("gen-lang-client-");
  });
  it("refuses noninteractive provisioning without reading any secret", () => {
    const r = run("--provision");
    expect(r.status).toBe(2);
    expect(r.stdout.trim()).toMatch(/^DOT_Y_CREDENTIAL_PROVISION /);
    const report = JSON.parse(
      r.stdout.trim().slice("DOT_Y_CREDENTIAL_PROVISION ".length),
    );
    expect(report.status).toBe("blocked");
    expect(report.reason).toBe("Y_INTERACTIVE_WINDOWS_TERMINAL_REQUIRED");
    expect(report.credentialRead).toBe(false);
    expect(report.dispatchAllowed).toBe(false);
  });
  it("rejects a request to send live Gemini content", () => {
    const r = run("--send");
    expect(r.status).toBe(2);
    expect(r.stdout).toBe("");
  });
  it("rejects credential read, show and deletion modes", () => {
    for (const mode of ["--read", "--reveal", "--show", "--delete", "--export"]) {
      const r = run(mode);
      expect(r.status).toBe(2);
      expect(r.stdout).toBe("");
    }
  });
  it("rejects caller-supplied key arguments", () => {
    for (const args of [
      ["--status", "--key=never"],
      ["--provision", "--key=never"],
      ["--provision", "--stdin"],
      ["--status", "GOOGLE_API_KEY=never"],
    ]) {
      const r = run(...args);
      expect(r.status).toBe(2);
      expect(r.stdout).toBe("");
    }
  });
  it("rejects caller-selected project, endpoint and target names", () => {
    for (const args of [
      ["--status", "--project=unsafe"],
      ["--provision", "--target=unsafe"],
      ["--provision", "--model=gemini-3.8"],
      ["--status", "--endpoint=localhost"],
    ]) {
      const r = run(...args);
      expect(r.status).toBe(2);
    }
  });
  it("rejects missing mode or extra positional arguments", () => {
    for (const args of [[], ["--status", "extra"], ["--provision", "extra"]]) {
      const r = run(...args);
      expect(r.status).toBe(2);
      expect(r.stdout).toBe("");
    }
  });
  it("does not prompt, compile or spawn PowerShell in status mode", () => {
    const s = readFileSync(cli, "utf8");
    expect(s.indexOf('if (cmd === "--status")'))
      .toBeLessThan(s.indexOf('spawnSync("powershell.exe"'));
    expect(s).toContain('emit(report("not-inspected"');
    expect(s).toContain("return;");
  });
  it("requires real interactive Windows console before native provisioning", () => {
    const s = readFileSync(cli, "utf8");
    expect(s).toContain('process.platform !== "win32"');
    expect(s).toContain("!process.stdin.isTTY");
    expect(s).toContain("!process.stdout.isTTY");
    expect(s).toContain('["--status", "--provision"]');
  });
  it("never handles secret content inside Node", () => {
    const s = readFileSync(cli, "utf8");
    expect(s).toContain('"utf16le"');
    expect(s).toContain('"inherit"');
    expect(s).not.toContain("GEMINI_API_KEY");
    expect(s).not.toContain("GOOGLE_API_KEY");
    expect(s).not.toContain("process.env");
    expect(s).not.toContain("process.stdin.on(");
    expect(s).not.toContain('spawnSync("cmd.exe"');
  });
  it("requires a deliberately typed action warning about replace", () => {
    const s = readFileSync(native, "utf8");
    expect(s).toContain("STORE OR REPLACE DOT KEY");
    expect(s).toContain("will store or REPLACE");
    expect(s).toContain("Read-Host -Prompt");
    expect(s).toContain("-cne 'STORE OR REPLACE DOT KEY'");
  });
  it("collects secret as hidden SecureString in native PowerShell only", () => {
    const s = readFileSync(native, "utf8");
    expect(s).toContain("Read-Host -Prompt 'Paste your Gemini key (hidden input)' -AsSecureString");
    expect(s).toContain("SecureStringToGlobalAllocUnicode(secret)");
    expect(s).toContain("Marshal.ZeroFreeGlobalAllocUnicode(plain)");
    expect(s).toContain("$secret.Dispose()");
  });
  it("uses CredWriteW CRED_TYPE_GENERIC and local-machine persistence", () => {
    const s = readFileSync(native, "utf8");
    expect(s).toContain('EntryPoint = "CredWriteW"');
    expect(s).toContain("entry.Type = 1;");
    expect(s).toContain("entry.Persist = 2;");
    expect(s).toContain("return CredWrite(ref entry, 0);");
    expect(s).toContain('private const string FixedTarget =');
  });
  it("limits secret bytes to printable ASCII and zeros allocated blob memory", () => {
    const s = readFileSync(native, "utf8");
    expect(s).toContain("secret.Length < 24 || secret.Length > 512");
    expect(s).toContain("code < 33 || code > 126");
    expect(s).toContain("Marshal.WriteByte(blob, i, 0)");
    expect(s).toContain("Marshal.FreeHGlobal(blob)");
  });
  it("has no native provider dispatch or key reader", () => {
    for (const f of [cli, native]) {
      const s = readFileSync(f, "utf8");
      for (const forbidden of [
        "CredRead(", "CredReadW(", "Invoke-RestMethod",
        "https.request(", "fetch(", "GEMINI_API_KEY=",
        "GOOGLE_API_KEY=", "generativelanguage.googleapis.com",
        "reserveGeminiLocalAttemptOffline(",
        "attemptRestrictedGeminiSingleTrial(",
      ]) expect(s).not.toContain(forbidden);
    }
  });
  it("does not connect new credential CLI to accepted API endpoints", () => {
    for (const f of [
      "app/api/ai/explore/route.ts",
      "app/api/ai/infographic/route.ts",
      "app/api/ai/plan/route.ts",
      "scripts/dot-gemini-w-offline-preflight.mjs",
      "scripts/dot-gemini-x-project-review.mjs",
    ]) {
      const s = readFileSync(resolve(process.cwd(), f), "utf8");
      expect(s).not.toContain("dot-gemini-y-credential");
    }
  });
});
