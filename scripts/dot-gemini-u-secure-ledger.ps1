# E4-B3C-U native Windows PowerShell 5.1 secure ledger-directory creation.
# Called only after a direct, interactive operator CLI confirmation.
# NO key, credential manager API, network, trial reservation or provider call.
# Always fails closed. Prints only one machine-readable status string.
$ErrorActionPreference = 'Stop'
try {
  $identity = [System.Security.Principal.WindowsIdentity]::GetCurrent()
  if ($null -eq $identity -or $null -eq $identity.User) { exit 41 }
  $userSid = $identity.User
  $profileFolder = [Environment]::GetFolderPath('UserProfile')
  if ([string]::IsNullOrWhiteSpace($profileFolder)) { exit 41 }

  $profile = Get-Item -LiteralPath $profileFolder -Force -ErrorAction Stop
  $reparse = [System.IO.FileAttributes]::ReparsePoint
  if ((-not $profile.PSIsContainer) -or
      (($profile.Attributes -band $reparse) -ne 0)) { exit 42 }

  # Fixed home path, no user-supplied path and NO automatic cleanup/reset.
  $target = [System.IO.Path]::Combine($profileFolder, '.dot-ai-gemini-trial-ledger')
  if (Test-Path -LiteralPath $target -ErrorAction Stop) { exit 43 }

  $security = New-Object System.Security.AccessControl.DirectorySecurity
  $security.SetAccessRuleProtection($true, $false)
  $security.SetOwner($userSid)
  $full = [System.Security.AccessControl.FileSystemRights]::FullControl
  $containerInherit = [System.Security.AccessControl.InheritanceFlags]::ContainerInherit
  $objectInherit = [System.Security.AccessControl.InheritanceFlags]::ObjectInherit
  $inherit = $containerInherit -bor $objectInherit
  $propagate = [System.Security.AccessControl.PropagationFlags]::None
  $allow = [System.Security.AccessControl.AccessControlType]::Allow
  $systemSid = [System.Security.Principal.SecurityIdentifier]::new('S-1-5-18')
  $adminSid = [System.Security.Principal.SecurityIdentifier]::new('S-1-5-32-544')

  foreach ($sid in @($userSid, $systemSid, $adminSid)) {
    $rule = [System.Security.AccessControl.FileSystemAccessRule]::new(
      $sid, $full, $inherit, $propagate, $allow)
    $security.AddAccessRule($rule)
  }

  # .NET Framework's secure overload sets ACL at creation, never afterwards.
  # It also returns a pre-existing directory: postcondition validates it.
  $created = [System.IO.Directory]::CreateDirectory($target, $security)
  if ($null -eq $created) { exit 44 }

  $folder = Get-Item -LiteralPath $target -Force -ErrorAction Stop
  if ((-not $folder.PSIsContainer) -or
      (($folder.Attributes -band $reparse) -ne 0)) { exit 44 }

  $observed = Get-Acl -LiteralPath $target -ErrorAction Stop
  if (-not $observed.AreAccessRulesProtected) { exit 44 }
  if ($observed.GetOwner([System.Security.Principal.SecurityIdentifier]).Value -ne
      $userSid.Value) { exit 44 }

  $expectedSids = @($userSid.Value, $systemSid.Value, $adminSid.Value)
  $actualRules = @($observed.GetAccessRules($true, $true,
    [System.Security.Principal.SecurityIdentifier]))
  if ($actualRules.Count -ne 3) { exit 44 }
  $found = @()
  foreach ($entry in $actualRules) {
    if ($entry.IsInherited -or
        $entry.AccessControlType -ne $allow -or
        $expectedSids -notcontains $entry.IdentityReference.Value -or
        $entry.FileSystemRights -ne $full) { exit 44 }
    $found += $entry.IdentityReference.Value
  }
  if (@($found | Select-Object -Unique).Count -ne 3) { exit 44 }

  # Printed once, no path, SID or ACL contents. Still NOT comprehensive
  # Windows effective-access verification and NEVER authentication.
  [Console]::Out.WriteLine('DOT_U_LEDGER_CREATED_WITH_PROTECTED_DACL_SNAPSHOT')
  exit 0
} catch {
  # Do not expose raw Windows exception message containing path or SID.
  exit 45
}
