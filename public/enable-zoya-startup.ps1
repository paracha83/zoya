$ErrorActionPreference = 'Stop'
$appUrl = 'https://fix-cloudflare-api-providers.zoya-f0f.pages.dev/'
$edgeCandidates = @(
  "$env:ProgramFiles(x86)\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
  "$env:LOCALAPPDATA\Microsoft\Edge\Application\msedge.exe"
)
$edge = $edgeCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $edge) {
  Write-Host 'Microsoft Edge was not found. Install Edge, then run this file again.' -ForegroundColor Yellow
  Read-Host 'Press Enter to close'
  exit 1
}
$startup = [Environment]::GetFolderPath('Startup')
$desktop = [Environment]::GetFolderPath('Desktop')
$shell = New-Object -ComObject WScript.Shell
foreach ($folder in @($startup, $desktop)) {
  $shortcut = $shell.CreateShortcut((Join-Path $folder 'Zoya.lnk'))
  $shortcut.TargetPath = $edge
  $shortcut.Arguments = "--app=$appUrl --no-first-run"
  $shortcut.WorkingDirectory = Split-Path $edge
  $shortcut.Description = 'Open Zoya personal AI assistant'
  $shortcut.IconLocation = "$edge,0"
  $shortcut.Save()
}
Write-Host 'Zoya shortcut created on your Desktop and in Windows Startup.' -ForegroundColor Green
Write-Host 'Zoya will open automatically the next time you sign in to Windows.'
Read-Host 'Press Enter to close'
