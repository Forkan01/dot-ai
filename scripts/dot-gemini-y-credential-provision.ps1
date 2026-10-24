# E4-B3C-Y: OPTIONAL, explicitly operator-triggered Windows Credential Manager
# write-only Gemini secret provisioning (Windows PowerShell 5.1).
#
# The ONLY input containing the credential comes from Read-Host -AsSecureString.
# No key in argv, environment variables, source code, files, PowerShell history,
# text/JSON output, exception messages or Google network calls.
# This script is never run by --status, tests, build, lint or the web app.
#
# Threat boundary: same Windows logon identity and administrators may still be
# able to access the vault. Not Windows Hello or per-request authentication.
$ErrorActionPreference = 'Stop'
try {
  # No dynamic interpolation: source is fixed in the Git checkout.
  Add-Type -ErrorAction Stop -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.Security;

public static class DotGeminiYCredentialWriter
{
    private const string FixedTarget =
        "DOT-AI/Gemini/DOT-AI-Development-AuthKey-v1";
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct Credential
    {
        public UInt32 Flags;
        public UInt32 Type;
        [MarshalAs(UnmanagedType.LPWStr)]
        public string TargetName;
        [MarshalAs(UnmanagedType.LPWStr)]
        public string Comment;
        public System.Runtime.InteropServices.ComTypes.FILETIME LastWritten;
        public UInt32 CredentialBlobSize;
        public IntPtr CredentialBlob;
        public UInt32 Persist;
        public UInt32 AttributeCount;
        public IntPtr Attributes;
        [MarshalAs(UnmanagedType.LPWStr)]
        public string TargetAlias;
        [MarshalAs(UnmanagedType.LPWStr)]
        public string UserName;
    }

    [DllImport("advapi32.dll", EntryPoint = "CredWriteW",
        SetLastError = true, CharSet = CharSet.Unicode, ExactSpelling = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool CredWrite(ref Credential credential, UInt32 flags);

    public static bool Provision(SecureString secret)
    {
        // Any byte is copied only into transient unmanaged memory.
        if (secret == null || secret.Length < 24 || secret.Length > 512)
            return false;
        IntPtr plain = IntPtr.Zero;
        IntPtr blob = IntPtr.Zero;
        try
        {
            plain = Marshal.SecureStringToGlobalAllocUnicode(secret);
            blob = Marshal.AllocHGlobal(secret.Length);
            for (int i = 0; i < secret.Length; i++)
            {
                int code = (int)(ushort)Marshal.ReadInt16(plain, i * 2);
                // Auth-key material is printable ASCII; never trim/alter it.
                if (code < 33 || code > 126) return false;
                Marshal.WriteByte(blob, i, (byte)code);
            }

            Credential entry = new Credential();
            entry.Flags = 0;
            entry.Type = 1;       // CRED_TYPE_GENERIC
            entry.TargetName = FixedTarget;
            entry.Comment = "DOT AI local Gemini development key (not approved for live use)";
            entry.CredentialBlobSize = (UInt32)secret.Length;
            entry.CredentialBlob = blob;
            entry.Persist = 2;    // CRED_PERSIST_LOCAL_MACHINE
            entry.AttributeCount = 0;
            entry.Attributes = IntPtr.Zero;
            entry.TargetAlias = null;
            entry.UserName = null;
            return CredWrite(ref entry, 0);
        }
        finally
        {
            if (blob != IntPtr.Zero)
            {
                for (int i = 0; i < secret.Length; i++)
                    Marshal.WriteByte(blob, i, 0);
                Marshal.FreeHGlobal(blob);
            }
            if (plain != IntPtr.Zero)
                Marshal.ZeroFreeGlobalAllocUnicode(plain);
        }
    }
}
'@

  [Console]::WriteLine(
    "Local Windows Credential Manager: this will store or REPLACE the " +
    "fixed DOT AI credential for this Windows user on this machine. " +
    "No Gemini request will be made."
  )
  $phrase = Read-Host -Prompt "To continue, type STORE OR REPLACE DOT KEY"
  if ($phrase -cne 'STORE OR REPLACE DOT KEY') { exit 71 }

  # Secret stays hidden and is never returned to Node, source code or a file.
  $secret = Read-Host -Prompt 'Paste your Gemini key (hidden input)' -AsSecureString
  if ($null -eq $secret) { exit 72 }
  try {
    if (-not [DotGeminiYCredentialWriter]::Provision($secret)) { exit 73 }
    [Console]::WriteLine('DOT_Y_KEY_SAVED_IN_WINDOWS_CREDENTIAL_MANAGER')
    exit 0
  } finally {
    $secret.Dispose()
  }
} catch {
  # Suppress exceptions, paths, Win32 errors, key details and stack traces.
  exit 74
}
