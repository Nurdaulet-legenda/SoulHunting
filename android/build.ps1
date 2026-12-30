# Build "dist/Soul Hunting.apk" for Android phones and tablets (Android 8 or newer).
# powershell -ExecutionPolicy Bypass -File android/build.ps1
# Android Studio is not needed. The first run downloads about 340 MB of open-source tools to
# %LOCALAPPDATA%\SoulHuntingAndroidTools: Temurin JDK 17, aapt2, R8, apksig and Robolectric's android-all.
# The signing key is created once in %USERPROFILE%\.soul-hunting. Keep a copy: without it a new
# version cannot be installed over the old one, and players would lose their saves.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = Split-Path $PSScriptRoot
$tools = Join-Path $env:LOCALAPPDATA 'SoulHuntingAndroidTools'
$google = 'https://dl.google.com/android/maven2/com/android/tools'
$files = @(
  @('jdk\jdk.zip', 'eafba0944f777abdc74d5aad16049c9b5a1275b6ce99e2939ba9f7f3e6f08c87', 'https://github.com/adoptium/temurin17-binaries/releases/download/jdk-17.0.21.1%2B2/OpenJDK17U-jdk_x64_windows_hotspot_17.0.21.1_2.zip'),
  @('aapt2\aapt2.jar', '0cca28660dd8f8ac75c28023c14e929392e6d094ddac1564945d6ceca8fc6df8', "$google/build/aapt2/9.5.3-16666295/aapt2-9.5.3-16666295-windows.jar"),
  @('r8\r8.jar', '1b6a1ae2e088c7821256c71e1e5df7b0d0b1e4ed397bede779bfe116754895ac', "$google/r8/9.6.3/r8-9.6.3.jar"),
  @('apksig\apksig.jar', '7ae2e5980c77d853e3513074ee7c822bbdcdcde1668889d17faa7fe8bc8aa821', "$google/build/apksig/9.5.3/apksig-9.5.3.jar"),
  @('android\android.jar', '6be2218c6a53fe3c57bc22ebdc723edcb7270a8a6f187545708aa5c0ed813977', 'https://repo1.maven.org/maven2/org/robolectric/android-all/14-robolectric-10818077/android-all-14-robolectric-10818077.jar')
)
foreach ($f in $files) {
  $path = Join-Path $tools $f[0]
  if (-not (Test-Path $path) -or (Get-FileHash $path).Hash -ne $f[1]) {
    New-Item -ItemType Directory -Force (Split-Path $path) | Out-Null
    Write-Output "Downloading $($f[0])"
    & curl.exe -fsSL --retry 5 --retry-all-errors -o $path $f[2]
    if ($LASTEXITCODE) { throw "Download failed: $($f[2])" }
    if ((Get-FileHash $path).Hash -ne $f[1]) { throw "Checksum mismatch: $path" }
  }
}
$jdk = Join-Path $tools 'jdk\x'
if (-not (Test-Path "$jdk\*\bin\javac.exe")) { Expand-Archive (Join-Path $tools 'jdk\jdk.zip') $jdk -Force }
$bin = (Get-Item "$jdk\*\bin").FullName
$aapt2 = Join-Path $tools 'aapt2\x\aapt2.exe'
if (-not (Test-Path $aapt2)) {
  Copy-Item (Join-Path $tools 'aapt2\aapt2.jar') (Join-Path $tools 'aapt2\aapt2.zip')
  Expand-Archive (Join-Path $tools 'aapt2\aapt2.zip') (Split-Path $aapt2) -Force
}
$platform = Join-Path $tools 'android\android.jar'
function Invoke-Tool([string]$exe, [string[]]$arguments) {
  & $exe @arguments
  if ($LASTEXITCODE) { throw "$(Split-Path $exe -Leaf) failed with code $LASTEXITCODE" }
}

# Game files, the same set as in the Windows build
$build = Join-Path $PSScriptRoot 'build'
if (Test-Path $build) { Remove-Item -Recurse -Force $build }
$assets = Join-Path $build 'assets'
$skip = 'editor.js', 'map-photo.js', 'build-sprites.js'
$game = @(Get-Item "$root\web-prototype\index.html") +
  @(Get-ChildItem "$root\web-prototype\*.js" | Where-Object { $skip -notcontains $_.Name }) +
  @(Get-ChildItem "$root\art\scenes\*.png" | Where-Object { 'hall.png', 'hall-2d-v2.png' -notcontains $_.Name }) +
  @(Get-ChildItem "$root\art\intro\*.mp4") +
  @(Get-Item "$root\art\tiles\tileset.png") +
  @(Get-ChildItem "$root\art\sprites128\*\*.png")
foreach ($f in $game) {
  $to = Join-Path $assets $f.FullName.Substring($root.Length + 1)
  New-Item -ItemType Directory -Force (Split-Path $to) | Out-Null
  Copy-Item $f.FullName $to
}

$out = Join-Path $build 'out'
New-Item -ItemType Directory -Force "$out\classes", "$out\dex" | Out-Null
Invoke-Tool $aapt2 @('compile', '--dir', "$PSScriptRoot\res", '-o', "$out\res.zip")
Invoke-Tool $aapt2 @('link', '-o', "$out\base.apk", '-I', $platform, '--manifest', "$PSScriptRoot\AndroidManifest.xml",
  '--min-sdk-version', '26', '--target-sdk-version', '34',
  '--version-code', '401', '--version-name', '0.4.1', "$out\res.zip")
Invoke-Tool "$bin\javac.exe" @('-nowarn', '-Xlint:-options', '-encoding', 'UTF-8', '--release', '8', '-classpath', $platform,
  '-d', "$out\classes", "$PSScriptRoot\MainActivity.java")
$classes = (Get-ChildItem "$out\classes" -Recurse -Filter *.class).FullName
Invoke-Tool "$bin\java.exe" (@('-cp', "$tools\r8\r8.jar", 'com.android.tools.r8.D8', '--release', '--min-api', '26',
  '--lib', (Split-Path $bin), '--lib', $platform, '--output', "$out\dex") + $classes)
# aapt2 on Windows writes nested asset names with backslashes and Android cannot open them. jar writes them correctly.
$list = @("-C `"$("$out\dex".Replace('\', '/'))`" classes.dex")
foreach ($f in Get-ChildItem $assets -Recurse -File) {
  $list += "-C `"$($build.Replace('\', '/'))`" $($f.FullName.Substring($build.Length + 1).Replace('\', '/'))"
}
[IO.File]::WriteAllLines("$out\files.txt", $list)
Invoke-Tool "$bin\jar.exe" @('--update', '--no-manifest', '--file', "$out\base.apk", "@$out\files.txt")

$keys = Join-Path $env:USERPROFILE '.soul-hunting'
$store = Join-Path $keys 'android.p12'
$secret = Join-Path $keys 'android-password.txt'
if (-not (Test-Path $store)) {
  New-Item -ItemType Directory -Force $keys | Out-Null
  $bytes = New-Object byte[] 24
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  [IO.File]::WriteAllText($secret, [BitConverter]::ToString($bytes).Replace('-', ''))
  Invoke-Tool "$bin\keytool.exe" @('-genkeypair', '-alias', 'soulhunting', '-keyalg', 'RSA', '-keysize', '3072', '-validity', '12000',
    '-dname', 'CN=Soul Hunting', '-storetype', 'PKCS12', '-keystore', $store, '-storepass:file', $secret)
  Write-Output "New signing key: $store"
}
$apk = Join-Path $root 'dist\Soul Hunting.apk'
New-Item -ItemType Directory -Force (Split-Path $apk) | Out-Null
Invoke-Tool "$bin\java.exe" @('-cp', "$tools\apksig\apksig.jar", "$PSScriptRoot\Sign.java", "$out\base.apk", $apk, $store, $secret)
Invoke-Tool $aapt2 @('dump', 'badging', $apk) | Select-String "^package|sdkVersion|targetSdk|application-label:|launchable|uses-permission|native-code"
Write-Output "Ready: $apk ($([math]::Round((Get-Item -LiteralPath $apk).Length / 1MB)) MB)"
