# E4-B3C-AA — Windows native isolated Gemini transport, SOURCE-ONLY.
#
# IMPORTANT: The exit below is an intentional permanent offline barrier for
# this milestone. Ordinary execution will NOT compile C#, read Credential
# Manager, make HTTP, check billing or call Google. Removing the barrier is a
# separate source change requiring review, tests and explicit operator consent.
Write-Output 'DOT_AA_NATIVE_TRANSPORT_LOCKED_OFFLINE_NO_CREDENTIAL_NO_NETWORK'
exit 0

# UNREACHABLE DESIGN SOURCE BELOW: not activated in milestone AA.
# This native-only host may be reviewed for a later explicitly approved trial.
# It is not imported by any Next.js route or called by any AA CLI command.
# It must not be used until a durable one-request guard and final operator
# consent are independently reviewed. No externally configurable arguments.

Add-Type -ErrorAction Stop -TypeDefinition @'
using System;
using System.IO;
using System.Net;
using System.Runtime.InteropServices;
using System.Text;

internal static class DotGeminiAANativeSingleTrial
{
    private const string FixedTarget =
        "DOT-AI/Gemini/DOT-AI-Development-AuthKey-v1";
    private const string FixedEndpoint =
        "https://generativelanguage.googleapis.com/v1beta/models/" +
        "gemini-3.5-flash-lite:generateContent";

    // This fixed, non-user-supplied body matches W's accepted single request.
    private const string FixedBody =
        "{\"contents\":[{\"role\":\"user\",\"parts\":[{\"text\":" +
        "\"Explain photosynthesis to a student in exactly three short steps.\"" +
        "}]}],\"generationConfig\":{\"temperature\":0,\"maxOutputTokens\":128}}";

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
        UInt32 type, UInt32 flags, out IntPtr buffer);
    [DllImport("advapi32.dll", EntryPoint = "CredFree",
        ExactSpelling = true)]
    private static extern void CredFree(IntPtr buffer);

    // SOURCE-ONLY: not callable in AA. Nothing calls this method.
    // This method MUST gain independently reviewed runtime authorization,
    // one-use reservation and an explicit dispatch gate before being reached.
    private static bool SendNativeOneRequestAfterFutureApproval()
    {
        IntPtr credentialPtr = IntPtr.Zero;
        IntPtr blob = IntPtr.Zero;
        int length = 0;
        char[] chars = null;
        try
        {
            if (!CredRead(FixedTarget, 1u, 0u, out credentialPtr) ||
                credentialPtr == IntPtr.Zero) return false;
            var saved = (Credential)Marshal.PtrToStructure(
                credentialPtr, typeof(Credential));
            if (saved.Type != 1u || saved.Persist != 2u ||
                saved.CredentialBlobSize < 24u ||
                saved.CredentialBlobSize > 512u ||
                saved.CredentialBlob == IntPtr.Zero) return false;
            blob = saved.CredentialBlob;
            length = checked((int)saved.CredentialBlobSize);
            chars = new char[length];
            for (int i = 0; i < length; i++)
            {
                int c = Marshal.ReadByte(blob, i);
                if (c < 33 || c > 126) return false;
                chars[i] = (char)c;
            }
            // Header value is managed memory, unavoidable for this .NET
            // HTTP API; it is never logged, output or passed to Node.
            string key = new string(chars);
            var request = (HttpWebRequest)WebRequest.Create(FixedEndpoint);
            request.Method = "POST";
            request.ContentType = "application/json";
            request.Accept = "application/json";
            request.Headers["x-goog-api-key"] = key;
            request.AllowAutoRedirect = false;
            request.MaximumAutomaticRedirections = 0;
            request.Timeout = 15000;
            request.ReadWriteTimeout = 15000;
            request.KeepAlive = false;
            request.UseDefaultCredentials = false;
            request.Proxy = null;  // fail rather than send key via a proxy
            byte[] body = Encoding.UTF8.GetBytes(FixedBody);
            request.ContentLength = body.Length;

            // Only one request; no retry, fallback, streaming or tool calls.
            using (var stream = request.GetRequestStream())
                stream.Write(body, 0, body.Length);
            using (var response = (HttpWebResponse)request.GetResponse())
            {
                // Do not output provider response bodies or HTTP headers.
                // Later approved verification should handle the response
                // with explicit parsing, size bounds and redaction.
                return (int)response.StatusCode == 200;
            }
        }
        catch
        {
            // Never serialize exceptions: they might include request/URL
            // details from .NET or provider failure payloads.
            return false;
        }
        finally
        {
            if (chars != null) Array.Clear(chars, 0, chars.Length);
            if (credentialPtr != IntPtr.Zero)
            {
                try
                {
                    if (blob != IntPtr.Zero &&
                        length >= 24 && length <= 512)
                        for (int i = 0; i < length; i++)
                            Marshal.WriteByte(blob, i, (byte)0);
                }
                catch { /* Do not disclose native diagnostic. */ }
                finally { CredFree(credentialPtr); }
            }
        }
    }
}
'@

# There is deliberately NO call to the private native method.
# Stage AA ends with an offline barrier and can only be exercised with
# synthetic data via the Node --simulate CLI. DO NOT REMOVE IT IN AA.
