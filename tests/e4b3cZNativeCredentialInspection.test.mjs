import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const cli = resolve(process.cwd(), "scripts/dot-gemini-z-credential.mjs");
const ps = resolve(process.cwd(),
  "scripts/dot-gemini-z-native-credential-inspect.ps1");
const execute = (...args) => spawnSync(process.execPath, [cli, ...args], {
  encoding: "utf8", shell: false, windowsHide: true, timeout: 10_000,
});
function status() {
  const r = execute("--status");
  expect(r.status).toBe(0);
  expect(r.stdout.startsWith("DOT_Z_CREDENTIAL_INSPECTION ")).toBe(true);
  return JSON.parse(
    r.stdout.slice("DOT_Z_CREDENTIAL_INSPECTION ".length).trim(),
  );
}

describe("E4-B3C-Z — isolated fixed-target native Credential Manager read contract", () => {
  it("reports a read-only not-inspected status without touching OS vault", () => {
    const r = status();
    expect(r.stage).toBe("E4-B3C-Z");
    expect(r.status).toBe("not-inspected");
    expect(r.reason).toBe("Z_STATUS_NEVER_READS_CREDENTIALS");
    expect(r.vaultAccessPerformedDuringStatus).toBe(false);
  });
  it("never claims user authentication or Gemini authority", () => {
    const r = status();
    for (const k of [
      "nativeCredentialFormatObserved", "keyReturnedToNode", "keyPrinted",
      "keyForwardedToApp", "keyValidatedByGoogle",
      "userPresenceAuthenticated", "googleProjectVerifiedByProvider",
      "billingVerifiedByProvider", "requestConsentVerified",
      "oneShotAttemptReserved", "ledgerInitializedByZ", "dispatchAllowed",
    ]) expect(r[k]).toBe(false);
    expect(r.providerRequests).toBe(0);
  });
  it("uses the immutable Y fixed credential target", () => {
    const r = status();
    expect(r.credentialTarget).toBe(
      "DOT-AI/Gemini/DOT-AI-Development-AuthKey-v1",
    );
    expect(r.vaultBackend).toBe("windows-credential-manager");
  });
  it("status never asserts that a credential is actually present", () => {
    const r = status();
    expect(r.nativeCredentialFormatObserved).toBe(false);
    expect(r.status).toBe("not-inspected");
  });
  it("noninteractive live-vault inspection is denied before native execution", () => {
    const r = execute("--inspect-local-vault");
    expect(r.status).toBe(2);
    expect(r.stdout.trim()).toMatch(/^DOT_Z_CREDENTIAL_INSPECTION /);
    const o = JSON.parse(r.stdout.trim()
      .slice("DOT_Z_CREDENTIAL_INSPECTION ".length));
    expect(o.status).toBe("blocked");
    expect(o.reason).toBe("Z_INTERACTIVE_WINDOWS_TERMINAL_REQUIRED");
    expect(o.nativeCredentialFormatObserved).toBe(false);
    expect(o.keyReturnedToNode).toBe(false);
    expect(o.dispatchAllowed).toBe(false);
  });
  it("rejects implicit inspection on missing args or other modes", () => {
    for (const args of [
      [], ["--live"], ["--send"], ["--read"], ["--reveal"],
      ["--export"], ["--delete"], ["--repair"], ["--provision"],
    ]) {
      const r = execute(...args);
      expect(r.status).toBe(2);
      expect(r.stdout).toBe("");
    }
  });
  it("rejects key, project, target and endpoint CLI parameters", () => {
    for (const args of [
      ["--status", "--key=NEVER"],
      ["--inspect-local-vault", "--key=NEVER"],
      ["--inspect-local-vault", "--target=evil"],
      ["--status", "--project=unsafe"],
      ["--inspect-local-vault", "--url=https://example.invalid"],
      ["--status", "key-from-chat"],
    ]) {
      const r = execute(...args);
      expect(r.status).toBe(2);
      expect(r.stdout).toBe("");
    }
  });
  it("keeps status ahead of every native subprocess or local file read", () => {
    const source = readFileSync(cli, "utf8");
    const statusBranch = source.indexOf('if (cmd === "--status")');
    const nativeRead = source.indexOf("readFileSync(sourceFile");
    const childLaunch = source.indexOf('spawnSync("powershell.exe"');
    expect(statusBranch).toBeGreaterThan(0);
    expect(statusBranch).toBeLessThan(nativeRead);
    expect(statusBranch).toBeLessThan(childLaunch);
  });
  it("checks operating system and real TTY before reading PowerShell source", () => {
    const source = readFileSync(cli, "utf8");
    expect(source).toContain('process.platform !== "win32"');
    expect(source).toContain("!process.stdin.isTTY");
    expect(source).toContain("!process.stdout.isTTY");
    expect(source.indexOf("!process.stdin.isTTY"))
      .toBeLessThan(source.indexOf("readFileSync(sourceFile"));
  });
  it("encodes only source code for PowerShell without passing key bytes", () => {
    const source = readFileSync(cli, "utf8");
    expect(source).toContain('Buffer.from(source, "utf16le")');
    expect(source).toContain('"-EncodedCommand"');
    expect(source).toContain('spawnSync("powershell.exe"');
    expect(source).toContain('stdio: "inherit"');
    expect(source).not.toContain("process.env");
    expect(source).not.toContain("process.stdin.on(");
  });
  it("native source reads fixed target as generic type with no injected input", () => {
    const native = readFileSync(ps, "utf8");
    expect(native).toContain('private const string FixedTarget =');
    expect(native).toContain(
      '"DOT-AI/Gemini/DOT-AI-Development-AuthKey-v1"');
    expect(native).toContain("CredRead(FixedTarget, 1u, 0u, out allocated)");
    expect(native).not.toContain("$args[");
  });
  it("models CREDENTIALW with native pointer fields to avoid string secrets", () => {
    const native = readFileSync(ps, "utf8");
    expect(native).toContain("[StructLayout(LayoutKind.Sequential)]");
    expect(native).toContain("private struct Credential");
    expect(native).toContain("public IntPtr CredentialBlob;");
    expect(native).toContain("public UInt32 CredentialBlobSize;");
    expect(native).toContain("Marshal.PtrToStructure(");
  });
  it("bounds the format and checks in native memory without key export", () => {
    const native = readFileSync(ps, "utf8");
    expect(native).toContain("entry.Type != 1u || entry.Persist != 2u");
    expect(native).toContain("entry.CredentialBlobSize < 24u");
    expect(native).toContain("entry.CredentialBlobSize > 512u");
    expect(native).toContain("Marshal.ReadByte(blob, i)");
    expect(native).toContain("value < 33 || value > 126");
    expect(native).not.toContain("PtrToString");
    expect(native).not.toContain("CopyTo(");
  });
  it("clears the OS-returned credential blob and frees it on all paths", () => {
    const native = readFileSync(ps, "utf8");
    expect(native).toContain("finally");
    expect(native).toContain("Marshal.WriteByte(blob, i, (byte)0)");
    expect(native).toContain("CredFree(allocated)");
  });
  it("requires a typed explicit approval for the future local vault read", () => {
    const native = readFileSync(ps, "utf8");
    expect(native).toContain("CHECK DOT STORED KEY");
    expect(native).toContain("-cne 'CHECK DOT STORED KEY'");
    expect(native).toContain("Read-Host -Prompt");
    expect(native).not.toContain("Read-Host -AsSecureString");
  });
  it("does not disclose a secret, its prefix, hash or length in status", () => {
    const r = JSON.stringify(status());
    for (const forbidden of [
      "AQ.", "AIza", "GEMINI_API_KEY", "GOOGLE_API_KEY",
      "tokenDigest", "credentialBlobSize", "credentialHash",
      "secretLength", "lastWritten", "projectNumber",
    ]) expect(r).not.toContain(forbidden);
  });
  it("does not expose any arbitrary file or network interface", () => {
    for (const f of [cli, ps]) {
      const s = readFileSync(f, "utf8");
      for (const forbidden of [
        "fetch(", "https.request(", "http.request(",
        "Invoke-RestMethod", "Invoke-WebRequest",
        "CredentialBlobToString(", "CredWrite(", "CredDelete(",
        "writeFileSync(", "process.env",
        "generativelanguage.googleapis.com",
      ]) expect(s).not.toContain(forbidden);
    }
  });
  it("contains no simulated app-side key forwarding", () => {
    const source = readFileSync(cli, "utf8");
    expect(source).toContain("keyForwardedToApp: false");
    expect(source).toContain("keyReturnedToNode: false");
    expect(source).toContain("keyValidatedByGoogle: false");
    expect(source).toContain("dispatchAllowed: false");
  });
  it("does not affect existing API routes or source-frozen milestones", () => {
    for (const path of [
      "app/api/ai/explore/route.ts",
      "app/api/ai/infographic/route.ts",
      "app/api/ai/plan/route.ts",
      "scripts/dot-gemini-y-credential.mjs",
      "scripts/dot-gemini-y-credential-provision.ps1",
      "scripts/dot-gemini-w-offline-preflight.mjs",
    ]) {
      const source = readFileSync(resolve(process.cwd(), path), "utf8");
      expect(source).not.toContain("dot-gemini-z-credential");
      expect(source).not.toContain("DotGeminiZCredentialReader");
    }
  });
  it("returns a fixed compact redacted status schema", () => {
    const result = status();
    expect(Object.keys(result)).toHaveLength(19);
    expect(result.providerRequests).toBe(0);
    expect(result.dispatchAllowed).toBe(false);
  });
});
