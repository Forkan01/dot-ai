# E4-B3C-Z — OPTIONAL Windows Credential Manager read-and-discard verifier.
#
# This native helper is not invoked by --status, tests, or the web app.
# A future human may separately authorize one interactive --inspect-local-vault.
# It checks the FIXED current-user generic credential without revealing any
# key bytes, hash, length, prefix, project ID, Win32 error or diagnostic.
#
# No command here sends network traffic or exports a secret to Node/JavaScript.
# The prompt confirms intent; it does NOT authenticate via Windows Hello.
$ErrorActionPreference = 'Stop'
try {
  Add-Type -ErrorAction Stop -TypeDefinition @'
using System;
using System.Runtime.InteropServices;

public static class DotGeminiZCredentialReader
{
    private const string FixedTarget =
        "DOT-AI/Gemini/DOT-AI-Development-AuthKey-v1";

    // Match the native CREDENTIALW layout; avoid marshaling any secret as string.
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
        SetLastError = true, CharSet = CharSet.Unicode, ExactSpelling = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool CredRead(
        [MarshalAs(UnmanagedType.LPWStr)] string target,
        UInt32 type, UInt32 flags, out IntPtr returnedCredential);

    [DllImport("advapi32.dll", EntryPoint = "CredFree",
        ExactSpelling = true)]
    private static extern void CredFree(IntPtr allocatedCredential);

    // Return 0 on OS-reported fixed-target readable + nonsecret format sanity.
    // Every other value is a fail-closed result; no secret is ever returned.
    public static int CheckFixedTargetWithoutExport()
    {
        IntPtr allocated = IntPtr.Zero;
        IntPtr blob = IntPtr.Zero;
        int size = 0;
        try
        {
            if (!CredRead(FixedTarget, 1u, 0u, out allocated) ||
                allocated == IntPtr.Zero) return 1;

            Credential entry = (Credential)Marshal.PtrToStructure(
                allocated, typeof(Credential));
            if (entry.Type != 1u || entry.Persist != 2u ||
                entry.CredentialBlobSize < 24u ||
                entry.CredentialBlobSize > 512u ||
                entry.CredentialBlob == IntPtr.Zero) return 2;

            blob = entry.CredentialBlob;
            size = (int)entry.CredentialBlobSize;

            // Only inspect memory in-place; never construct a managed string,
            // a byte[], a digest, an auth header, or a log of credential bytes.
            for (int i = 0; i < size; i++)
            {
                int value = Marshal.ReadByte(blob, i);
                if (value < 33 || value > 126) return 3;
            }
            return 0;
        }
        catch
        {
            return 4;
        }
        finally
        {
            if (allocated != IntPtr.Zero)
            {
                try
                {
                    // Clear OS-returned, writable credential blob copy prior
                    // to CredFree; if unavailable, always still free it.
                    if (blob != IntPtr.Zero && size >= 24 && size <= 512)
                    {
                        for (int i = 0; i < size; i++)
                            Marshal.WriteByte(blob, i, (byte)0);
                    }
                }
                catch { /* Redacted; release the OS allocation regardless. */ }
                finally { CredFree(allocated); }
            }
        }
    }
}
'@

  [Console]::Out.WriteLine(
    'This reads and discards the fixed Windows DOT AI credential once, ' +
    'then reports only a success/failure marker. It does NOT contact Google.'
  )
  $phrase = Read-Host -Prompt 'To inspect the stored credential, type CHECK DOT STORED KEY'
  if ($phrase -cne 'CHECK DOT STORED KEY') { exit 91 }

  $code = [DotGeminiZCredentialReader]::CheckFixedTargetWithoutExport()
  if ($code -ne 0) { exit 92 }
  [Console]::Out.WriteLine('DOT_Z_FIXED_LOCAL_CREDENTIAL_FORMAT_OBSERVED')
  exit 0
} catch {
  # No paths, native Win32 error values, key snippets or stack traces.
  exit 93
}
