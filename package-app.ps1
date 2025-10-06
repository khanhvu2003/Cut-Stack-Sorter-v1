param(
  [switch]$Build
)

# Resolve repo root relative to this script so it's path-agnostic
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$AppDir = Join-Path $Root 'pdf-sorter'
$DistDir = Join-Path $AppDir 'dist'
$UnpackedDir = Join-Path $DistDir 'win-unpacked'

if (!(Test-Path $AppDir)) {
  Write-Error "Cannot find app directory at $AppDir"
  exit 1
}

# Hint: packaging on Windows may require Admin or Developer Mode due to symlink privileges during winCodeSign extraction
Write-Host "If packaging fails with a symlink privilege error, run PowerShell as Administrator or enable Developer Mode (Settings -> For developers)." -ForegroundColor Yellow

# Check admin (not mandatory, but helpful)
try {
  $currentUser = [Security.Principal.WindowsIdentity]::GetCurrent()
  $principal = New-Object Security.Principal.WindowsPrincipal($currentUser)
  $isAdmin = $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
  if (-not $isAdmin) {
    Write-Host "Note: You are not running as Administrator. If you hit 'Access is denied', re-run PowerShell as Admin." -ForegroundColor Yellow
  }
} catch {}

# Kill any running instances to avoid 'Access is denied' while overwriting dist/win-unpacked
Write-Host "Stopping running processes (pdf-sorter/electron) if any..." -ForegroundColor Yellow
Get-Process pdf-sorter -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Get-Process electron -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 1

# Clean previous unpacked output to avoid file lock conflicts
if (Test-Path $UnpackedDir) {
  Write-Host "Removing previous $UnpackedDir ..." -ForegroundColor Yellow
  try {
    Remove-Item -Recurse -Force -LiteralPath $UnpackedDir
  } catch {
    Write-Warning "Could not remove $UnpackedDir automatically. Close any running app and try again. Error: $($_.Exception.Message)"
  }
}

Push-Location $AppDir
try {
  if ($Build) {
    Write-Host "Running npm ci && npm run build" -ForegroundColor Cyan
    npm ci
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    npm run build
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    Write-Host "Running npm run package" -ForegroundColor Cyan
    npm run package
  } else {
    Write-Host "Running npm run package:skip-build (keeps current dist/ edits)" -ForegroundColor Cyan
    npm run package:skip-build
  }
} finally {
  Pop-Location
}

# Surface output path hint
$Dist = Join-Path $AppDir 'dist'
Write-Host "Packaging outputs will be under: $Dist" -ForegroundColor Green
