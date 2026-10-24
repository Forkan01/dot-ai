# E4-B3C-V fixed, READ-ONLY Windows ledger ACL observation.
# No parameters, no filesystem mutations, no credentials, no network.
# Print a single fixed-schema boolean/enum object, no paths or identifiers.
$ErrorActionPreference = 'Stop'
try {
  $identity = [System.Security.Principal.WindowsIdentity]::GetCurrent()
  if ($null -eq $identity -or $null -eq $identity.User) { exit 51 }
  $currentSid = $identity.User
  $profileFolder = [Environment]::GetFolderPath('UserProfile')
  if ([string]::IsNullOrWhiteSpace($profileFolder)) { exit 51 }
  $reparse = [System.IO.FileAttributes]::ReparsePoint
  $profile = Get-Item -LiteralPath $profileFolder -Force -ErrorAction Stop
  if ((-not $profile.PSIsContainer) -or
      (($profile.Attributes -band $reparse) -ne 0)) { exit 52 }

  $target = [System.IO.Path]::Combine($profileFolder, '.dot-ai-gemini-trial-ledger')
  $state = 'not-initialized'
  $ntfsObserved = $false
  $aclRead = $false
  $ownerMatches = $false
  $inheritanceProtected = $false
  $exactAllowlist = $false
  $broadWrite = $false

  if (Test-Path -LiteralPath $target -ErrorAction Stop) {
    $folder = Get-Item -LiteralPath $target -Force -ErrorAction Stop
    if ((-not $folder.PSIsContainer) -or
        (($folder.Attributes -band $reparse) -ne 0)) {
      $state = 'unsafe-target'
    } else {
      $state = 'folder-observed'
      $root = [System.IO.Path]::GetPathRoot($target)
      $drive = New-Object System.IO.DriveInfo($root)
      $ntfsObserved = [string]::Equals($drive.DriveFormat, 'NTFS',
        [System.StringComparison]::OrdinalIgnoreCase)

      $acl = Get-Acl -LiteralPath $target -ErrorAction Stop
      $aclRead = $true
      $ownerSid = $acl.GetOwner([System.Security.Principal.SecurityIdentifier]).Value
      $ownerMatches = [string]::Equals($ownerSid, $currentSid.Value,
        [System.StringComparison]::OrdinalIgnoreCase)
      $inheritanceProtected = [bool]$acl.AreAccessRulesProtected

      $systemSid = 'S-1-5-18'
      $adminSid = 'S-1-5-32-544'
      $broad = @('S-1-1-0', 'S-1-5-11', 'S-1-5-32-545')
      $expected = @($currentSid.Value, $systemSid, $adminSid)
      $full = [System.Security.AccessControl.FileSystemRights]::FullControl
      $allow = [System.Security.AccessControl.AccessControlType]::Allow
      $container = [System.Security.AccessControl.InheritanceFlags]::ContainerInherit
      $object = [System.Security.AccessControl.InheritanceFlags]::ObjectInherit
      $inheritFlags = $container -bor $object
      $none = [System.Security.AccessControl.PropagationFlags]::None
      $rules = @($acl.GetAccessRules($true, $true,
        [System.Security.Principal.SecurityIdentifier]))
      $seen = @()
      $rulesCorrect = ($rules.Count -eq 3)
      foreach ($rule in $rules) {
        $sid = $rule.IdentityReference.Value
        if ($rule.AccessControlType -eq $allow -and $broad -contains $sid) {
          $broadWrite = $true
        }
        if ($rule.IsInherited -or $rule.AccessControlType -ne $allow -or
            $expected -notcontains $sid -or
            $rule.FileSystemRights -ne $full -or
            $rule.InheritanceFlags -ne $inheritFlags -or
            $rule.PropagationFlags -ne $none) {
          $rulesCorrect = $false
        }
        $seen += $sid
      }
      if (@($seen | Select-Object -Unique).Count -ne 3) {
        $rulesCorrect = $false
      }
      $exactAllowlist = $rulesCorrect
    }
  }

  [pscustomobject]@{
    format = 'dot-v-native-ledger-audit-v1'
    ledgerState = $state
    tokenSidObserved = $true
    ntfsObserved = [bool]$ntfsObserved
    aclReadable = [bool]$aclRead
    ownerMatchesTokenSid = [bool]$ownerMatches
    inheritanceProtected = [bool]$inheritanceProtected
    exactExpectedAllowlist = [bool]$exactAllowlist
    broadAllowObserved = [bool]$broadWrite
  } | ConvertTo-Json -Compress -Depth 2
} catch {
  # Never return exception text (may contain identity or path).
  exit 53
}
