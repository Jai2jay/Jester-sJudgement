$ErrorActionPreference = 'Stop'

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$rootDir = Split-Path -Parent $scriptDir
$launcherBat = Join-Path $rootDir 'Play-Jokers-Wild.bat'
$iconPath = Join-Path $scriptDir 'logo.ico'

if (-not (Test-Path $launcherBat)) {
  Write-Host "Error: Play-Jokers-Wild.bat not found in $rootDir" -ForegroundColor Red
  exit 1
}

$desktopDir = [Environment]::GetFolderPath('Desktop')
$shortcutPaths = @(
  (Join-Path $desktopDir "Joker's Wild Memory.lnk"),
  (Join-Path $rootDir "Joker's Wild Memory.lnk")
)

$wsh = New-Object -ComObject WScript.Shell
foreach ($lnkPath in $shortcutPaths) {
  $shortcut = $wsh.CreateShortcut($lnkPath)
  $shortcut.TargetPath = $launcherBat
  $shortcut.WorkingDirectory = $rootDir
  $shortcut.Description = "Launch Joker's Wild Memory"
  $shortcut.WindowStyle = 7 # Minimized console behind game window
  if (Test-Path $iconPath) {
    $shortcut.IconLocation = "$iconPath,0"
  }
  $shortcut.Save()
  Write-Host "Created shortcut: $lnkPath" -ForegroundColor Green
}
