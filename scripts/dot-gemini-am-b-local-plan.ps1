# E4-B3C-AM-B — Local Windows-only, human-triggered Gemini visual proposal.
# Status and SelfTest NEVER read Windows Credential Manager or contact Google.
# LiveOnce can consume Gemini quota/billing; NO persistent one-use ledger.
# Output is UNTRUSTED JSON in an OS temp file, never an accepted DOT scene.
param(
  [ValidateSet('Status','SelfTest','LiveOnce')]
  [string] $Mode = 'Status',
  [string] $Topic = ''
)
$ErrorActionPreference = 'Stop'

if ($Mode -eq 'Status') {
  if ($Topic.Length -ne 0) { exit 2 }
  Write-Output 'DOT_AM_B {"stage":"E4-B3C-AM-B","status":"offline-not-executed","credentialRead":false,"providerRequests":0,"dispatchAllowed":false,"automaticRetry":false,"durableOneUse":false}'
  exit 0
}

if ([Environment]::OSVersion.Platform -ne [PlatformID]::Win32NT) {
  Write-Output 'DOT_AM_B {"stage":"E4-B3C-AM-B","status":"blocked-not-windows","providerRequests":0}'
  exit 2
}
if ($Mode -eq 'SelfTest' -and $Topic.Length -ne 0) {
  Write-Output 'DOT_AM_B {"stage":"E4-B3C-AM-B","status":"unexpected-selftest-topic","providerRequests":0}'
  exit 2
}
if ($Mode -eq 'LiveOnce') {
  if ([Console]::IsInputRedirected -or [Console]::IsOutputRedirected) {
    Write-Output 'DOT_AM_B {"stage":"E4-B3C-AM-B","status":"blocked-noninteractive","providerRequests":0}'
    exit 2
  }
  if ($Topic.Length -lt 4 -or $Topic.Length -gt 120 -or
      $Topic -cne $Topic.Trim() -or
      $Topic -match '[<>{}\x00-\x1F\x7F]') {
    Write-Output 'DOT_AM_B {"stage":"E4-B3C-AM-B","status":"invalid-topic","providerRequests":0}'
    exit 2
  }
  Write-Output ('REAL GEMINI REQUEST for a proposed DOT visual lesson about: ' + $Topic)
  Write-Output 'Model: gemini-3.5-flash-lite, JSON output, at most 6144 output tokens, one POST, no retry. This MAY consume quota or incur charges. Running LiveOnce again MAY send another billable request. Provider output is untrusted, and saved only to a temporary JSON file for manual DOT validation.'
  $consent = Read-Host -Prompt 'Authorize this one Gemini generation: type SEND ONE DOT AM-B GEMINI PLAN'
  if ($consent -cne 'SEND ONE DOT AM-B GEMINI PLAN') {
    Write-Output 'DOT_AM_B {"stage":"E4-B3C-AM-B","status":"operator-declined","providerRequests":0}'
    exit 2
  }
}

# Shared generation contract intentionally matches AM-A JSON input.
# A provider response is NOT trusted just because Gemini said application/json.
$instruction = @'
You author a schematic, educational 2D DOT illustration in exactly ONE JSON object.
No markdown, explanations outside JSON, script, URLs, SVG, HTML, images or executable content.
Use ONLY this exact top-level format and fields:
{"format":"dot-ai-semantic-visual-plan","version":1,"topic":"...","summary":"...",
 "recipe":{"format":"dot-semantic-visual-recipe","version":1,"id":"safe-id","label":"...","category":"other",
 "description":"...","viewport":{"width":480,"height":360},"parts":[
 {"id":"part-id","label":"...","meaning":"...","color":"#55aaff","paths":[
 {"id":"path-id","role":"contour","geometry":{"kind":"ellipse","cx":100,"cy":100,"rx":20,"ry":20},"fillHint":false}
 ]}]},"steps":[{"partId":"part-id","title":"...","explanation":"...","question":"..."}]}
The above is STRUCTURE ONLY: make a fully valid, specific original proposal.
Use 2-4 semantic parts, each with 1-4 independent paths; no more than 16 paths total.
Safe lowercase hyphen IDs 1-48 chars, beginning with a letter. Categories: biology, computing, space, other.
Viewport EXACTLY 480x360. Coordinates finite, between x=0..480 and y=0..360.
Closed polygon: {"kind":"polyline","points":[{"x":20,"y":20},{"x":70,"y":20},{"x":50,"y":80}],"closed":true}.
Open polyline: same shape, "closed":false and >=2 points.
Ellipse: {"kind":"ellipse","cx":100,"cy":100,"rx":20,"ry":20}, must fit entirely within viewport.
Cubic Bezier: {"kind":"bezier","from":{"x":30,"y":30},"control1":{"x":70,"y":30},"control2":{"x":90,"y":100},"to":{"x":120,"y":100}}.
Paths have id, role (contour, structure, detail), geometry and optional fillHint boolean ONLY.
Use fillHint true only on closed polyline/ellipse. Separate unrelated geometry into separate paths.
Each semantic part has id, label, meaning, color, paths. Color ALWAYS 6-digit hexadecimal #RRGGBB.
Exactly one step for each part with matching partId, title, explanation and a thoughtful question.
Keep each string short, readable and scientifically defensible. Do not claim verified science.
Do not invent complex hidden details; prefer an obviously simplified diagram.
Return a SINGLE JSON object, with NO extra fields.
'@

try {
  Add-Type -ErrorAction Stop -ReferencedAssemblies @('System.Net.Http.dll') -TypeDefinition @'
using System;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

namespace DotAiAmB
{
  public sealed class Result
  {
    public readonly string Status;
    public readonly int HttpCode;
    public readonly string ResponseBody;
    public Result(string status, int code, string body) {
      Status=status; HttpCode=code; ResponseBody=body;
    }
  }
  public static class NativeRequest
  {
    private const string Target="DOT-AI/Gemini/DOT-AI-Development-AuthKey-v1";
    private const string Endpoint="https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";
    private static int attempts=0;

    [StructLayout(LayoutKind.Sequential)]
    private struct FileTime { public UInt32 Low; public UInt32 High; }
    [StructLayout(LayoutKind.Sequential)]
    private struct Credential {
      public UInt32 Flags; public UInt32 Type;
      public IntPtr TargetName; public IntPtr Comment;
      public FileTime LastWritten;
      public UInt32 CredentialBlobSize; public IntPtr CredentialBlob;
      public UInt32 Persist; public UInt32 AttributeCount;
      public IntPtr Attributes; public IntPtr TargetAlias; public IntPtr UserName;
    }
    [DllImport("advapi32.dll",EntryPoint="CredReadW",SetLastError=true,CharSet=CharSet.Unicode,ExactSpelling=true)]
    [return:MarshalAs(UnmanagedType.Bool)]
    private static extern bool CredRead([MarshalAs(UnmanagedType.LPWStr)] string target,
      UInt32 type,UInt32 flags,out IntPtr credential);
    [DllImport("advapi32.dll",EntryPoint="CredFree",ExactSpelling=true)]
    private static extern void CredFree(IntPtr allocated);

    // No credential or outbound traffic during this compile/self-test.
    public static bool SelfTest() {
      return Target=="DOT-AI/Gemini/DOT-AI-Development-AuthKey-v1" &&
        Endpoint.StartsWith("https://generativelanguage.googleapis.com/") &&
        Endpoint.EndsWith("gemini-3.5-flash-lite:generateContent") &&
        Interlocked.CompareExchange(ref attempts,0,0)==0;
    }

    public static Result SendOnce(string jsonBody) {
      if(Interlocked.CompareExchange(ref attempts,1,0)!=0)
        return new Result("already-attempted-this-process",0,null);
      if(String.IsNullOrEmpty(jsonBody)||jsonBody.Length>20000)
        return new Result("blocked-invalid-request",0,null);
      IntPtr allocated=IntPtr.Zero,blob=IntPtr.Zero;
      char[] keyChars=null; int keyLen=0;
      bool sendEntered=false;
      try {
        if(!CredRead(Target,1u,0u,out allocated)||allocated==IntPtr.Zero)
          return new Result("blocked-before-send",0,null);
        Credential saved=(Credential)Marshal.PtrToStructure(allocated,typeof(Credential));
        if(saved.Type!=1u || saved.Persist!=2u || saved.CredentialBlobSize<24u ||
           saved.CredentialBlobSize>512u || saved.CredentialBlob==IntPtr.Zero)
          return new Result("blocked-before-send",0,null);
        blob=saved.CredentialBlob;
        keyLen=checked((int)saved.CredentialBlobSize);
        keyChars=new char[keyLen];
        for(int i=0;i<keyLen;i++){
          int b=Marshal.ReadByte(blob,i);
          if(b<33||b>126)return new Result("blocked-before-send",0,null);
          keyChars[i]=(char)b;
        }
        // HttpClient requires a managed string; this string cannot be reliably wiped.
        // Secret never reaches Node, browser JS, stdout, disk, shell args or Git.
        string managedKey=new string(keyChars);
        ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
        using(var handler=new HttpClientHandler()){
          handler.AllowAutoRedirect=false;
          handler.UseCookies=false; handler.UseProxy=false;
          handler.UseDefaultCredentials=false; handler.PreAuthenticate=false;
          handler.AutomaticDecompression=DecompressionMethods.None;
          using(var client=new HttpClient(handler))
          using(var request=new HttpRequestMessage(HttpMethod.Post,new Uri(Endpoint)))
          using(var cancellation=new CancellationTokenSource(TimeSpan.FromSeconds(45))){
            client.Timeout=TimeSpan.FromSeconds(45);
            request.Headers.ExpectContinue=false;
            if(!request.Headers.TryAddWithoutValidation("x-goog-api-key",managedKey))
              return new Result("blocked-before-send",0,null);
            request.Content=new StringContent(jsonBody,Encoding.UTF8,"application/json");
            sendEntered=true;
            using(HttpResponseMessage response=client.SendAsync(request,
                HttpCompletionOption.ResponseHeadersRead,cancellation.Token)
                .GetAwaiter().GetResult()){
              int status=(int)response.StatusCode;
              if(status!=200)return new Result("provider-non-200",status,null);
              using(Stream stream=response.Content.ReadAsStreamAsync()
                  .GetAwaiter().GetResult()){
                const int MaxBytes=65536;
                byte[] bytes=new byte[MaxBytes+1];
                int count=0;
                while(count<bytes.Length) {
                  int got=stream.ReadAsync(bytes,count,bytes.Length-count,
                    cancellation.Token).GetAwaiter().GetResult();
                  if(got==0)break;
                  count+=got;
                }
                if(count==0||count>MaxBytes)
                  return new Result("response-invalid-size",status,null);
                string body=new UTF8Encoding(false,true).GetString(bytes,0,count);
                return new Result("provider-200",status,body);
              }
            }
          }
        }
      } catch {
        return new Result(sendEntered?"send-outcome-unknown":"blocked-before-send",0,null);
      } finally {
        if(keyChars!=null)Array.Clear(keyChars,0,keyChars.Length);
        if(allocated!=IntPtr.Zero){
          try{
            if(blob!=IntPtr.Zero && keyLen>=24 && keyLen<=512)
              for(int i=0;i<keyLen;i++)Marshal.WriteByte(blob,i,(byte)0);
          }catch{}finally{CredFree(allocated);}
        }
      }
    }
  }
}
'@

  if ($Mode -eq 'SelfTest') {
    if (-not [DotAiAmB.NativeRequest]::SelfTest()) {
      Write-Output 'DOT_AM_B {"stage":"E4-B3C-AM-B","status":"selftest-failed","providerRequests":0}'
      exit 2
    }
    Write-Output 'DOT_AM_B {"stage":"E4-B3C-AM-B","status":"native-compile-check-passed","credentialRead":false,"providerRequests":0,"dispatchAllowed":false}'
    exit 0
  }

  $payload = @{
    systemInstruction = @{ parts = @(@{ text = $instruction }) }
    contents = @(@{ role = 'user'; parts = @(@{
      text = ('Produce one safe structured DOT infographic proposal about: ' + $Topic)
    }) })
    generationConfig = @{
      temperature = 0.2; maxOutputTokens = 6144
      candidateCount = 1; responseMimeType = 'application/json'
    }
  }
  $jsonBody = ConvertTo-Json -InputObject $payload -Depth 12 -Compress
  $outcome = [DotAiAmB.NativeRequest]::SendOnce($jsonBody)
  if ($outcome.Status -ne 'provider-200') {
    $receipt = [ordered]@{
      stage='E4-B3C-AM-B'; status=$outcome.Status; httpStatus=$outcome.HttpCode
      retryAllowed=$false; durableOneUse=$false
    }
    Write-Output ('DOT_AM_B ' + (ConvertTo-Json -InputObject $receipt -Compress))
    exit 2
  }

  # Google model output is UNTRUSTED even after successful HTTP/JSON.
  $envelope = ConvertFrom-Json -InputObject $outcome.ResponseBody -ErrorAction Stop
  $candidates = @($envelope.candidates)
  if ($candidates.Count -ne 1 -or $candidates[0].finishReason -ne 'STOP' -or
      @($candidates[0].content.parts).Count -ne 1 -or
      $candidates[0].content.parts[0].text -isnot [string]) {
    Write-Output 'DOT_AM_B {"stage":"E4-B3C-AM-B","status":"provider-200-no-complete-json","httpStatus":200,"retryAllowed":false}'
    exit 2
  }
  $text = $candidates[0].content.parts[0].text
  if ($text.Length -lt 20 -or $text.Length -gt 24000 -or
      -not $text.TrimStart().StartsWith('{') -or
      -not $text.TrimEnd().EndsWith('}')) {
    Write-Output 'DOT_AM_B {"stage":"E4-B3C-AM-B","status":"provider-json-size-or-shape-invalid","httpStatus":200,"retryAllowed":false}'
    exit 2
  }
  $parsed = ConvertFrom-Json -InputObject $text -ErrorAction Stop
  if ($parsed.format -cne 'dot-ai-semantic-visual-plan' -or $parsed.version -ne 1 -or
      $null -eq $parsed.recipe -or $null -eq $parsed.steps) {
    Write-Output 'DOT_AM_B {"stage":"E4-B3C-AM-B","status":"provider-json-contract-unconfirmed","httpStatus":200,"retryAllowed":false}'
    exit 2
  }

  # Store ONLY model-generated untrusted data, never keys or HTTP headers.
  # Unique OS-temp file; never write into repository or DOT saved projects.
  $outputPath = Join-Path ([IO.Path]::GetTempPath()) ('dot-am-b-untrusted-' + [guid]::NewGuid().ToString('N') + '.json')
  [IO.File]::WriteAllText($outputPath,$text,(New-Object System.Text.UTF8Encoding($false)))
  $usage = $envelope.usageMetadata
  $promptTokens = $null
  $outputTokens = $null
  $totalTokens = $null
  if ($null -ne $usage) {
    $promptTokens = $usage.promptTokenCount
    $outputTokens = $usage.candidatesTokenCount
    $totalTokens = $usage.totalTokenCount
  }
  $receipt = [ordered]@{
    stage='E4-B3C-AM-B'; status='provider-200-json-untrusted'
    httpStatus=200; model='gemini-3.5-flash-lite'
    promptTokens=$promptTokens
    outputTokens=$outputTokens
    totalTokens=$totalTokens
    savedUntrustedJsonPath=$outputPath
    fullAmValidationPerformed=$false; sceneSaved=$false
    retryAllowed=$false; durableOneUse=$false
  }
  Write-Output ('DOT_AM_B ' + (ConvertTo-Json -InputObject $receipt -Compress))
  Write-Output 'Open the untrusted JSON temp file locally and paste its entire contents into /am-preview → Advanced JSON → Validate proposal. Only then consider Approve temporary preview. Never paste your API key.'
  exit 0
} catch {
  # A transport attempt may have already reached Google. Never reissue automatically.
  Write-Output 'DOT_AM_B {"stage":"E4-B3C-AM-B","status":"post-send-unconfirmed-or-validation-failed","retryAllowed":false,"durableOneUse":false}'
  exit 2
}
