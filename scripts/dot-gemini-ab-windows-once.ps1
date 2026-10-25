# E4-B3C-AB — fixed, native Windows Gemini first-trial host.
# Creating this file is NOT permission to read the credential or call Google.
#
# Modes:
#   Status   : constant offline report; never compiles C# or reads vault
#   SelfTest : compile the native host and validate fixed request shape only
#   LiveOnce : REAL credential read and potentially billable network POST;
#              DO NOT RUN without a separately granted, specific approval
#
# No client-controlled endpoint, model, prompt, project, key or request count.
param(
  [ValidateSet('Status', 'SelfTest', 'LiveOnce')]
  [string] $Mode = 'Status'
)

$ErrorActionPreference = 'Stop'

if ($Mode -eq 'Status') {
  Write-Output 'DOT_AB_NATIVE {"stage":"E4-B3C-AB","status":"not-executed","credentialRead":false,"providerRequests":0,"dispatchAllowed":false,"globalOneUseGuaranteed":false}'
  exit 0
}

# PowerShell 5.1 on Windows only; a redirected/noninteractive process must
# not be allowed to turn a prior consent phrase into a Google request.
if ([Environment]::OSVersion.Platform -ne [PlatformID]::Win32NT) {
  Write-Output 'DOT_AB_NATIVE {"stage":"E4-B3C-AB","status":"blocked-unsupported-platform","providerRequests":0}'
  exit 2
}
if ($Mode -eq 'LiveOnce') {
  if ([Console]::IsInputRedirected -or [Console]::IsOutputRedirected) {
    Write-Output 'DOT_AB_NATIVE {"stage":"E4-B3C-AB","status":"blocked-noninteractive","providerRequests":0}'
    exit 2
  }
  Write-Output 'REAL GEMINI REQUEST: fixed photosynthesis prompt, gemini-3.5-flash-lite, max 128 output tokens, one SendAsync invocation, no retries. A request MAY consume quota or incur charges. No persistent one-use ledger exists; repeating this command may send again.'
  $approval = Read-Host -Prompt 'To authorize THIS ONE invocation, type SEND ONE DOT GEMINI REQUEST'
  if ($approval -cne 'SEND ONE DOT GEMINI REQUEST') {
    Write-Output 'DOT_AB_NATIVE {"stage":"E4-B3C-AB","status":"operator-declined","providerRequests":0}'
    exit 2
  }
}

try {
  # System.Net.Http is part of Windows PowerShell 5.1's .NET Framework.
  # Native type compiles on SelfTest, but is never asked to read the vault
  # or construct/send HTTP except in the separately gated LiveOnce mode.
  Add-Type -ErrorAction Stop -ReferencedAssemblies @('System.Net.Http.dll') -TypeDefinition @'
using System;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

namespace DotAiAbNative
{
    public sealed class TrialResult
    {
        public readonly string Outcome;
        public readonly int HttpStatus;
        public readonly string ResponseJson;
        public TrialResult(string outcome, int code, string body)
        {
            Outcome = outcome;
            HttpStatus = code;
            ResponseJson = body;
        }
    }

    public static class FixedSingleRequest
    {
        private const string Target =
            "DOT-AI/Gemini/DOT-AI-Development-AuthKey-v1";
        private const string Endpoint =
            "https://generativelanguage.googleapis.com/v1beta/models/" +
            "gemini-3.5-flash-lite:generateContent";
        private const string Body =
            "{\"contents\":[{\"role\":\"user\",\"parts\":[{\"text\":" +
            "\"Explain photosynthesis to a student in exactly three short steps.\"" +
            "}]}],\"generationConfig\":{\"temperature\":0,\"maxOutputTokens\":128}}";

        private static int attempted = 0;

        [StructLayout(LayoutKind.Sequential)]
        private struct FileTime
        {
            public UInt32 Low;
            public UInt32 High;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct Credential
        {
            public UInt32 Flags;
            public UInt32 Type;
            public IntPtr TargetName;
            public IntPtr Comment;
            public FileTime LastWritten;
            public UInt32 CredentialBlobSize;
            public IntPtr CredentialBlob;
            public UInt32 Persist;
            public UInt32 AttributeCount;
            public IntPtr Attributes;
            public IntPtr TargetAlias;
            public IntPtr UserName;
        }

        [DllImport("advapi32.dll", EntryPoint = "CredReadW",
            ExactSpelling = true, CharSet = CharSet.Unicode,
            SetLastError = true)]
        [return: MarshalAs(UnmanagedType.Bool)]
        private static extern bool CredRead(
            [MarshalAs(UnmanagedType.LPWStr)] string target,
            UInt32 type, UInt32 flags, out IntPtr credentialPtr);

        [DllImport("advapi32.dll", EntryPoint = "CredFree",
            ExactSpelling = true)]
        private static extern void CredFree(IntPtr credentialPtr);

        // Keyless and networkless; useful for real Windows compilation QA.
        public static bool SelfTest()
        {
            return Target == "DOT-AI/Gemini/DOT-AI-Development-AuthKey-v1" &&
                Endpoint.StartsWith("https://generativelanguage.googleapis.com/") &&
                Endpoint.EndsWith("gemini-3.5-flash-lite:generateContent") &&
                Body.Contains("Explain photosynthesis to a student in exactly three short steps.") &&
                Body.Contains("\"maxOutputTokens\":128") &&
                Interlocked.CompareExchange(ref attempted, 0, 0) == 0;
        }

        // A single call is possible ONLY by this method in one process.
        // Re-running the PowerShell script creates a new process. This is
        // NOT a persistent / global one-use reservation.
        public static TrialResult SendOnceAfterNativePrompt()
        {
            if (Interlocked.CompareExchange(ref attempted, 1, 0) != 0)
                return new TrialResult("already-attempted-this-process", 0, null);

            IntPtr allocated = IntPtr.Zero;
            IntPtr blob = IntPtr.Zero;
            char[] keyCharacters = null;
            int size = 0;
            bool sendEntered = false;

            try
            {
                if (!CredRead(Target, 1u, 0u, out allocated) ||
                    allocated == IntPtr.Zero)
                    return new TrialResult("blocked-before-send", 0, null);

                Credential saved = (Credential)Marshal.PtrToStructure(
                    allocated, typeof(Credential));
                if (saved.Type != 1u || saved.Persist != 2u ||
                    saved.CredentialBlobSize < 24u ||
                    saved.CredentialBlobSize > 512u ||
                    saved.CredentialBlob == IntPtr.Zero)
                    return new TrialResult("blocked-before-send", 0, null);

                blob = saved.CredentialBlob;
                size = checked((int)saved.CredentialBlobSize);
                keyCharacters = new char[size];
                for (int i = 0; i < size; i++)
                {
                    int value = Marshal.ReadByte(blob, i);
                    if (value < 33 || value > 126)
                        return new TrialResult("blocked-before-send", 0, null);
                    keyCharacters[i] = (char)value;
                }

                // The .NET header API requires a managed string. Its memory
                // cannot be reliably zeroed; the key NEVER goes into Node,
                // browser JS, shell arguments, stdout, files or Git.
                string managedKey = new string(keyCharacters);
                ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12;

                using (var handler = new HttpClientHandler())
                {
                    handler.AllowAutoRedirect = false;
                    handler.UseCookies = false;
                    handler.UseProxy = false;
                    handler.UseDefaultCredentials = false;
                    handler.PreAuthenticate = false;
                    handler.AutomaticDecompression = DecompressionMethods.None;
                    using (var client = new HttpClient(handler))
                    using (var request = new HttpRequestMessage(
                        HttpMethod.Post, new Uri(Endpoint)))
                    using (var cancel = new CancellationTokenSource(
                        TimeSpan.FromSeconds(15)))
                    {
                        client.Timeout = TimeSpan.FromSeconds(15);
                        request.Headers.ExpectContinue = false;
                        if (!request.Headers.TryAddWithoutValidation(
                            "x-goog-api-key", managedKey))
                            return new TrialResult("blocked-before-send", 0, null);
                        request.Content = new StringContent(
                            Body, Encoding.UTF8, "application/json");

                        // Exactly one explicit application-level POST; no
                        // fallback, tools, redirect, retry or looping.
                        sendEntered = true;
                        using (HttpResponseMessage response =
                            client.SendAsync(request,
                                HttpCompletionOption.ResponseHeadersRead,
                                cancel.Token).GetAwaiter().GetResult())
                        {
                            int status = (int)response.StatusCode;
                            if (status != 200)
                                return new TrialResult(
                                    "provider-non-200", status, null);

                            using (Stream stream = response.Content
                                .ReadAsStreamAsync().GetAwaiter().GetResult())
                            {
                                const int MaxResponseBytes = 16384;
                                byte[] data = new byte[MaxResponseBytes + 1];
                                int total = 0;
                                while (total < data.Length)
                                {
                                    int got = stream.ReadAsync(
                                        data, total, data.Length - total,
                                        cancel.Token).GetAwaiter().GetResult();
                                    if (got == 0) break;
                                    total += got;
                                }
                                if (total == 0 || total > MaxResponseBytes)
                                    return new TrialResult(
                                        "response-size-invalid", status, null);
                                string json = new UTF8Encoding(false, true)
                                    .GetString(data, 0, total);
                                return new TrialResult(
                                    "provider-200", status, json);
                            }
                        }
                    }
                }
            }
            catch
            {
                // Timeouts and network failures may have already reached
                // Google. Never claim zero traffic after entering SendAsync.
                return new TrialResult(sendEntered ?
                    "send-outcome-unknown" : "blocked-before-send", 0, null);
            }
            finally
            {
                if (keyCharacters != null)
                    Array.Clear(keyCharacters, 0, keyCharacters.Length);
                if (allocated != IntPtr.Zero)
                {
                    try
                    {
                        if (blob != IntPtr.Zero && size >= 24 && size <= 512)
                        {
                            for (int i = 0; i < size; i++)
                                Marshal.WriteByte(blob, i, (byte)0);
                        }
                    }
                    catch { /* Redacted; always release the OS allocation. */ }
                    finally { CredFree(allocated); }
                }
            }
        }
    }
}
'@

  if ($Mode -eq 'SelfTest') {
    if (-not [DotAiAbNative.FixedSingleRequest]::SelfTest()) {
      Write-Output 'DOT_AB_NATIVE {"stage":"E4-B3C-AB","status":"self-test-failed","credentialRead":false,"providerRequests":0}'
      exit 2
    }
    Write-Output 'DOT_AB_NATIVE {"stage":"E4-B3C-AB","status":"native-compile-check-passed","credentialRead":false,"providerRequests":0,"dispatchAllowed":false}'
    exit 0
  }

  # Only the manually invoked LiveOnce mode can call the credential reader.
  $outcome = [DotAiAbNative.FixedSingleRequest]::SendOnceAfterNativePrompt()
  if ($outcome.Outcome -ne 'provider-200') {
    $safe = [ordered]@{
      stage = 'E4-B3C-AB'
      status = $outcome.Outcome
      httpStatus = $outcome.HttpStatus
      # Unknown outcomes do NOT assert that zero network calls occurred.
      retryAllowed = $false
      globallyDurableOneUse = $false
    }
    Write-Output ('DOT_AB_NATIVE ' + ($safe | ConvertTo-Json -Compress))
    exit 2
  }

  # Parse only a bounded response to extract public educational text. Never
  # output raw provider headers, API key, request, stack traces or error body.
  $decoded = $outcome.ResponseJson | ConvertFrom-Json -ErrorAction Stop
  $pieces = @()
  if ($decoded.candidates -and $decoded.candidates.Count -ge 1) {
    foreach ($part in @($decoded.candidates[0].content.parts)) {
      if ($part.text -is [string]) { $pieces += $part.text }
    }
  }
  $answer = ($pieces -join ' ').Trim()
  if ([string]::IsNullOrWhiteSpace($answer)) {
    Write-Output 'DOT_AB_NATIVE {"stage":"E4-B3C-AB","status":"provider-200-no-usable-text","httpStatus":200,"retryAllowed":false}'
    exit 2
  }
  $answer = [regex]::Replace($answer, '[\x00-\x1f\x7f]', ' ')
  if ($answer.Length -gt 900) { $answer = $answer.Substring(0, 900) }
  Write-Output 'DOT_AB_NATIVE {"stage":"E4-B3C-AB","status":"provider-200-text","httpStatus":200,"retryAllowed":false,"globallyDurableOneUse":false}'
  Write-Output ('DOT_AB_EDUCATIONAL_TEXT ' + (ConvertTo-Json -Compress -InputObject $answer))
  exit 0
} catch {
  # No full error / exception printout; may have passed SendAsync already.
  Write-Output 'DOT_AB_NATIVE {"stage":"E4-B3C-AB","status":"blocked-or-unconfirmed","retryAllowed":false}'
  exit 2
}
