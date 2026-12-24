# Build "dist/Soul Hunting.exe", then verify it in a separate test profile.
# powershell -ExecutionPolicy Bypass -File windows/build.ps1 [-Shortcut]
# Needs the .NET 10 SDK. Players only need the .exe and Microsoft Edge WebView2 Runtime.
param([switch]$Shortcut)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$dist = Join-Path $root 'dist'
& dotnet publish (Join-Path $PSScriptRoot 'SoulHunting.csproj') -c Release -o $dist --nologo -v minimal
if ($LASTEXITCODE) { throw 'Build failed. Close the running game and try again.' }
$exe = Join-Path $dist 'Soul Hunting.exe'
# The second run must restore what the first one saved, so the order matters.
foreach ($phase in '--check-save', '--check-read') {
  $run = Start-Process -FilePath $exe -ArgumentList $phase -WindowStyle Hidden -PassThru
  if (-not $run.WaitForExit(40000)) { $run.Kill(); throw "Timeout: $phase" }
  $log = Get-Content -Encoding UTF8 -LiteralPath (Join-Path $env:LOCALAPPDATA "Soul Hunting\Diagnostics\$phase.txt")
  if ($run.ExitCode) { throw "$phase failed: $log" }
  Write-Output "$phase $log"
}
if ($Shortcut) {
  $link = (New-Object -ComObject WScript.Shell).CreateShortcut(
    (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Soul Hunting.lnk'))
  $link.TargetPath = $exe
  $link.WorkingDirectory = $dist
  $link.Save()
  Write-Output "Shortcut: $($link.FullName)"
}
Write-Output "Ready: $exe ($([math]::Round((Get-Item -LiteralPath $exe).Length / 1MB)) MB)"
