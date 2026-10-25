import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const nativePath = resolve(
  process.cwd(), "scripts/dot-gemini-ab-windows-once.ps1");
const psSource = () => readFileSync(nativePath, "utf8")
  .replace(/\r\n?/g, "\n");

const safelyRun = (mode) => {
  if (process.platform !== "win32") return null;
  return spawnSync("powershell.exe", [
    "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass",
    "-File", nativePath, "-Mode", mode,
  ], { shell: false, windowsHide: true, encoding: "utf8", timeout: 30000 });
};

describe("E4-B3C-AB — native Windows first-trial guarded execution", () => {
  it("offers only Status, SelfTest and explicit LiveOnce, default Status", () => {
    const s = psSource();
    expect(s).toContain("[ValidateSet('Status', 'SelfTest', 'LiveOnce')]");
    expect(s).toContain("[string] $Mode = 'Status'");
  });
  it("places keyless immediate Status exit before compilation or credential access", () => {
    const s = psSource();
    const gate = s.indexOf("if ($Mode -eq 'Status') {");
    const exit = s.indexOf("\n  exit 0\n", gate);
    const compile = s.indexOf("Add-Type -ErrorAction");
    const reader = s.indexOf("private static extern bool CredRead(");
    expect(gate).toBeGreaterThan(-1);
    expect(exit).toBeGreaterThan(gate);
    expect(exit).toBeLessThan(compile);
    expect(exit).toBeLessThan(reader);
  });
  it("returns a real read-free zero-network status on Windows", () => {
    const r = safelyRun("Status");
    if (r === null) { expect(psSource()).toContain("not-executed"); return; }
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('"status":"not-executed"');
    expect(r.stdout).toContain('"credentialRead":false');
    expect(r.stdout).toContain('"providerRequests":0');
    expect(r.stdout).toContain('"dispatchAllowed":false');
  });
  it("compiles native C# in a keyless networkless Windows SelfTest", () => {
    const r = safelyRun("SelfTest");
    if (r === null) {
      expect(psSource()).toContain("FixedSingleRequest]::SelfTest()");
      return;
    }
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('"status":"native-compile-check-passed"');
    expect(r.stdout).toContain('"credentialRead":false');
    expect(r.stdout).toContain('"providerRequests":0');
    expect(r.stdout).not.toContain("DOT_AB_EDUCATIONAL_TEXT");
  });
  it("requires a nonredirected Windows terminal before live prompt", () => {
    const s = psSource();
    expect(s).toContain("[Console]::IsInputRedirected");
    expect(s).toContain("[Console]::IsOutputRedirected");
    expect(s.indexOf("IsInputRedirected")).toBeLessThan(
      s.indexOf("Add-Type -ErrorAction"));
  });
  it("always prompts with exact one-invocation consent phrase", () => {
    const s = psSource();
    expect(s).toContain("SEND ONE DOT GEMINI REQUEST");
    expect(s).toContain("$approval -cne 'SEND ONE DOT GEMINI REQUEST'");
    expect(s.indexOf("Read-Host -Prompt")).toBeLessThan(
      s.indexOf("Add-Type -ErrorAction"));
  });
  it("warns operator that costs and repeat launches are possible", () => {
    const s = psSource();
    expect(s).toContain("MAY consume quota or incur charges");
    expect(s).toContain("repeating this command may send again");
    expect(s).toContain("No persistent one-use ledger exists");
  });
  it("uses immutable Y Windows Credential Manager target", () => {
    const s = psSource();
    expect(s).toContain(
      '"DOT-AI/Gemini/DOT-AI-Development-AuthKey-v1"');
    expect(s).toContain('CredRead(Target, 1u, 0u, out allocated)');
    expect(s).toContain('CredFree(allocated)');
  });
  it("pins stable model and Google HTTPS endpoint without parameters", () => {
    const s = psSource();
    expect(s).toContain("https://generativelanguage.googleapis.com/v1beta/models/");
    expect(s).toContain("gemini-3.5-flash-lite:generateContent");
    expect(s).not.toContain("param($ApiKey");
    expect(s).not.toContain("param($Endpoint");
    expect(s).not.toContain("process.env");
  });
  it("pins exact low-budget trial prompt and generation limit", () => {
    const s = psSource();
    expect(s).toContain(
      "Explain photosynthesis to a student in exactly three short steps.");
    expect(s).toContain('"maxOutputTokens');
    expect(s).toContain("128");
    expect(s).toContain('\\"temperature\\":0');
  });
  it("keeps native CREDENTIALW pointers and bounds fixed blob length", () => {
    const s = psSource();
    expect(s).toContain("public IntPtr CredentialBlob;");
    expect(s).toContain("saved.CredentialBlobSize < 24u");
    expect(s).toContain("saved.CredentialBlobSize > 512u");
    expect(s).toContain("Marshal.ReadByte(blob, i)");
  });
  it("zeroes mutable credential copies and frees Win32 buffer", () => {
    const s = psSource();
    expect(s).toContain("Array.Clear(keyCharacters, 0, keyCharacters.Length)");
    expect(s).toContain("Marshal.WriteByte(blob, i, (byte)0)");
    expect(s).toContain("CredFree(allocated)");
    expect(s).toContain("finally");
  });
  it("keeps key in native .NET managed memory, not Node or printed output", () => {
    const s = psSource();
    expect(s).toContain("string managedKey = new string(keyCharacters)");
    expect(s).toContain('"x-goog-api-key", managedKey');
    expect(s).not.toContain("Write-Output $managedKey");
    expect(s).not.toContain("Console.WriteLine(managedKey");
  });
  it("disables automatic redirects, proxies, cookies and default credentials", () => {
    const s = psSource();
    for (const literal of [
      "handler.AllowAutoRedirect = false",
      "handler.UseCookies = false",
      "handler.UseProxy = false",
      "handler.UseDefaultCredentials = false",
      "handler.PreAuthenticate = false",
    ]) expect(s).toContain(literal);
  });
  it("uses TLS and a bounded deadline for one async POST", () => {
    const s = psSource();
    expect(s).toContain("SecurityProtocolType.Tls12");
    expect(s).toContain("TimeSpan.FromSeconds(15)");
    expect(s).toContain("HttpMethod.Post");
    expect(s).toContain("HttpCompletionOption.ResponseHeadersRead");
    expect(s).toContain("cancel.Token");
    expect((s.match(/client\.SendAsync\(/g) || []).length).toBe(1);
  });
  it("has per-process one-attempt guard but no false global one-use guarantee", () => {
    const s = psSource();
    expect(s).toContain("Interlocked.CompareExchange(ref attempted, 1, 0)");
    expect(s).toContain("NOT a persistent / global one-use reservation");
    expect(s).toContain("globallyDurableOneUse");
    expect(s).not.toContain("Init-Secure-Ledger");
  });
  it("bounds provider response and refuses error-body disclosure", () => {
    const s = psSource();
    expect(s).toContain("const int MaxResponseBytes = 16384");
    expect(s).toContain('new TrialResult("provider-non-200", status, null)');
    expect(s).toContain("ConvertFrom-Json -ErrorAction Stop");
    expect(s).toContain("if ($answer.Length -gt 900)");
    expect(s).not.toContain("ReadAsStringAsync()");
  });
  it("does not classify an uncertain send as definitely unused", () => {
    const s = psSource();
    expect(s).toContain('"send-outcome-unknown"');
    expect(s).toContain("retryAllowed = $false");
    expect(s).toContain("retryAllowed = $false".replace(" = ", " = "));
  });
  it("is disconnected from all existing Next.js AI routes and AA CLI", () => {
    for (const path of [
      "app/api/ai/explore/route.ts",
      "app/api/ai/infographic/route.ts",
      "app/api/ai/plan/route.ts",
      "scripts/dot-gemini-aa-transport.mjs",
      "scripts/dot-gemini-z-credential.mjs",
    ]) {
      const s = readFileSync(resolve(process.cwd(), path), "utf8");
      expect(s).not.toContain("dot-gemini-ab-windows-once.ps1");
      expect(s).not.toContain("DotAiAbNative.FixedSingleRequest");
    }
  });
  it("never executes LiveOnce mode in this test or its harness", () => {
    const s = readFileSync(resolve(process.cwd(),
      "tests/e4b3cABWindowsNativeOnce.test.mjs"), "utf8");
    expect(s).toContain('safelyRun("Status")');
    expect(s).toContain('safelyRun("SelfTest")');
    expect(s).not.toMatch(/safelyRun\(\s*["']LiveOnce["']\s*\)/);
    expect(psSource()).toContain(
      "Only the manually invoked LiveOnce mode can call the credential reader");
  });
});
