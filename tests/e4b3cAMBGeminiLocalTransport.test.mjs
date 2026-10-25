import {spawnSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {describe,expect,it} from "vitest";

const file="scripts/dot-gemini-am-b-local-plan.ps1";
const src=()=>readFileSync(resolve(process.cwd(),file),"utf8").replace(/\r\n?/g,"\n");
const runOffline=(mode)=>{
  if(process.platform!=="win32")return null;
  return spawnSync("powershell.exe",[
    "-NoProfile","-NonInteractive","-ExecutionPolicy","Bypass",
    "-File",resolve(process.cwd(),file),"-Mode",mode,
  ],{shell:false,windowsHide:true,encoding:"utf8",timeout:30000});
};

describe("E4-B3C-AM-B — local one-shot Gemini-to-untrusted-DOT proposal",()=>{
  it("only has Status, SelfTest and explicitly opted-in LiveOnce",()=>{
    expect(src()).toContain("[ValidateSet('Status','SelfTest','LiveOnce')]");
    expect(src()).toContain("[string] $Mode = 'Status'");
  });

  it("makes Status an early exit before C# compilation and vault access",()=>{
    const s=src(),status=s.indexOf("if ($Mode -eq 'Status')"),
      exit=s.indexOf("\n  exit 0\n",status),
      compile=s.indexOf("Add-Type -ErrorAction");
    expect(status).toBeGreaterThan(-1);
    expect(exit).toBeGreaterThan(status);
    expect(exit).toBeLessThan(compile);
  });

  it("runs a real Windows Status check without a key or network",()=>{
    const r=runOffline("Status");
    if(!r){expect(src()).toContain('"offline-not-executed"');return;}
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('"status":"offline-not-executed"');
    expect(r.stdout).toContain('"credentialRead":false');
    expect(r.stdout).toContain('"providerRequests":0');
    expect(r.stdout).toContain('"dispatchAllowed":false');
  });

  it("runs a native Windows C# compilation SelfTest without network or credentials",()=>{
    const r=runOffline("SelfTest");
    if(!r){expect(src()).toContain("NativeRequest]::SelfTest()");return;}
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('"status":"native-compile-check-passed"');
    expect(r.stdout).toContain('"credentialRead":false');
    expect(r.stdout).toContain('"providerRequests":0');
  });

  it("refuses noninteractive LiveOnce before compiling any C#",()=>{
    const s=src();
    expect(s).toContain("[Console]::IsInputRedirected");
    expect(s).toContain("[Console]::IsOutputRedirected");
    expect(s.indexOf("IsInputRedirected")).toBeLessThan(
      s.indexOf("Add-Type -ErrorAction")
    );
  });

  it("pins a deliberate operator phrase to one request and warns about cost",()=>{
    const s=src();
    expect(s).toContain("SEND ONE DOT AM-B GEMINI PLAN");
    expect(s).toContain("$consent -cne 'SEND ONE DOT AM-B GEMINI PLAN'");
    expect(s).toContain("MAY consume quota or incur charges");
    expect(s).toContain("Running LiveOnce again MAY send another billable request");
    expect(s.indexOf("Read-Host -Prompt")).toBeLessThan(
      s.indexOf("Add-Type -ErrorAction")
    );
  });

  it("requires a bounded plain user topic before reading the key",()=>{
    const s=src();
    expect(s).toContain("$Topic.Length -lt 4");
    expect(s).toContain("$Topic.Length -gt 120");
    expect(s).toContain("$Topic -cne $Topic.Trim()");
    expect(s).toContain("invalid-topic");
  });

  it("uses the existing saved Windows key target exactly",()=>{
    const s=src();
    expect(s).toContain('DOT-AI/Gemini/DOT-AI-Development-AuthKey-v1');
    expect(s).toContain('CredRead(Target,1u,0u,out allocated)');
    expect(s).toContain('CredFree(allocated)');
  });

  it("never takes model, endpoint, key or provider URL from user input",()=>{
    const s=src();
    expect(s).toContain("gemini-3.5-flash-lite:generateContent");
    expect(s).toContain("https://generativelanguage.googleapis.com/v1beta/models/");
    expect(s).not.toContain("param($ApiKey");
    expect(s).not.toContain("$env:GEMINI");
    expect(s).not.toContain("Invoke-RestMethod");
  });

  it("sets Gemini JSON output and a bounded 6144-token limit",()=>{
    const s=src();
    expect(s).toContain("responseMimeType = 'application/json'");
    expect(s).toContain("maxOutputTokens = 6144");
    expect(s).toContain("temperature = 0.2");
    expect(s).toContain("candidateCount = 1");
    expect(s).toContain("systemInstruction =");
  });

  it("prompt requires correct AM-A AH geometry and a complete teaching tour",()=>{
    const s=src();
    for(const term of [
      "dot-ai-semantic-visual-plan","dot-semantic-visual-recipe",
      "viewport","polyline","ellipse","bezier","fillHint",
      "partId","meaning","Exactly one step for each part","480x360",
      "contour, structure, detail",
    ])expect(s).toContain(term);
  });

  it("blocks arbitrary remote tool execution, external diagrams and markup",()=>{
    const s=src();
    expect(s).toContain("No markdown");
    expect(s).toContain("SVG, HTML");
    expect(s).toContain("Do not invent complex hidden details");
    expect(s).not.toContain("functionDeclarations");
  });

  it("keeps key material only inside native .NET credential reader",()=>{
    const s=src();
    expect(s).toContain("public UInt32 CredentialBlobSize;");
    expect(s).toContain("saved.CredentialBlobSize<24u");
    expect(s).toContain("saved.CredentialBlobSize>512u");
    expect(s).toContain("Marshal.ReadByte(blob,i)");
    expect(s).toContain("new string(keyChars)");
    expect(s).toContain('"x-goog-api-key",managedKey');
    expect(s).not.toContain("Write-Output $managedKey");
    expect(s).not.toContain("Set-Clipboard");
  });

  it("cleans temporary credential copies even after failure",()=>{
    const s=src();
    expect(s).toContain("Array.Clear(keyChars,0,keyChars.Length)");
    expect(s).toContain("Marshal.WriteByte(blob,i,(byte)0)");
    expect(s).toContain("CredFree(allocated)");
    expect(s).toContain("finally");
  });

  it("enforces HTTPS, TLS and no redirects, proxy, cookies or ambient credentials",()=>{
    const s=src();
    expect(s).toContain("SecurityProtocolType.Tls12");
    for(const rule of [
      "handler.AllowAutoRedirect=false",
      "handler.UseCookies=false","handler.UseProxy=false",
      "handler.UseDefaultCredentials=false","handler.PreAuthenticate=false",
      "handler.AutomaticDecompression=DecompressionMethods.None",
    ])expect(s).toContain(rule);
  });

  it("performs exactly one explicit POST with bounded timeout and response",()=>{
    const s=src();
    expect((s.match(/client\.SendAsync\(/g)||[])).toHaveLength(1);
    expect(s).toContain("TimeSpan.FromSeconds(45)");
    expect(s).toContain("HttpCompletionOption.ResponseHeadersRead");
    expect(s).toContain("const int MaxBytes=65536");
    expect(s).toContain("HttpMethod.Post");
  });

  it("has only per-process attempt guard and never promises durable one-use",()=>{
    const s=src();
    expect(s).toContain("Interlocked.CompareExchange(ref attempts,1,0)");
    expect(s).toContain("durableOneUse=$false");
    expect(s).toContain("retryAllowed=$false");
    expect(s).toContain("send-outcome-unknown");
  });

  it("will not disclose provider error response body or key via logs",()=>{
    const s=src();
    expect(s).toContain('new Result("provider-non-200",status,null)');
    expect(s).not.toContain("Console.WriteLine(managedKey)");
    expect(s).not.toContain("Write-Output $outcome.ResponseBody");
    expect(s).toContain('"post-send-unconfirmed-or-validation-failed"');
  });

  it("accepts only STOP-finished single-candidate JSON model text",()=>{
    const s=src();
    expect(s).toContain("$candidates.Count -ne 1");
    expect(s).toContain("$candidates[0].finishReason -ne 'STOP'");
    expect(s).toContain("$text.Length -gt 24000");
    expect(s).toContain("ConvertFrom-Json -InputObject $text");
    expect(s).toContain("dot-ai-semantic-visual-plan");
  });

  it("marks model JSON UNTRUSTED and full AM validation false",()=>{
    const s=src();
    expect(s).toContain("dot-am-b-untrusted-");
    expect(s).toContain("[IO.Path]::GetTempPath()");
    expect(s).toContain("fullAmValidationPerformed=$false");
    expect(s).toContain("sceneSaved=$false");
    expect(s).toContain("parse"); // native response parsing (not full DOT schema)
  });

  it("never writes model bytes into repository or automatic scene persistence",()=>{
    const s=src();
    expect(s).toContain("WriteAllText($outputPath,$text");
    expect(s).toContain("Join-Path ([IO.Path]::GetTempPath())");
    expect(s).not.toContain("localStorage");
    expect(s).not.toContain("git add");
    expect(s).not.toContain("saveScene");
  });

  it("supports truthful provider token metadata without fabricating usage",()=>{
    const s=src();
    expect(s).toContain("$usage.promptTokenCount");
    expect(s).toContain("$usage.candidatesTokenCount");
    expect(s).toContain("$usage.totalTokenCount");
    expect(s).toContain("httpStatus=200");
  });

  it("cannot be triggered from existing web UI/Next API routes",()=>{
    for(const p of [
      "app/am-preview/page.tsx","components/AmVisualPlanningLab.tsx",
      "app/api/ai/plan/route.ts","app/api/ai/explore/route.ts",
      "app/api/ai/infographic/route.ts",
      "scripts/dot-gemini-ab-windows-once.ps1",
    ])expect(readFileSync(resolve(process.cwd(),p),"utf8"))
      .not.toContain("dot-gemini-am-b-local-plan");
  });

  it("test source runs only offline Status and SelfTest, never LiveOnce",()=>{
    const s=readFileSync(resolve(process.cwd(),
      "tests/e4b3cAMBGeminiLocalTransport.test.mjs"),"utf8");
    expect(s).toContain('runOffline("Status")');
    expect(s).toContain('runOffline("SelfTest")');
    expect(s).not.toMatch(/runOffline\(\s*["']LiveOnce["']/);
  });
});
