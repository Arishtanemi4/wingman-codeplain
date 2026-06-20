#!/usr/bin/env pwsh

# Unit-test runner for the Wingman React/Vite frontend.
# Stages the generated build folder into .tmp/node_<arg>, installs dependencies
# into the local node_modules, and runs the project's test script (Vitest).
# The source build folder is read-only — every write lands inside .tmp/node_<arg>.

$ErrorActionPreference = 'Stop'

$UNRECOVERABLE_ERROR_EXIT_CODE = 69
$ANSI_ESCAPE_PATTERN = '\x1b\[[0-9;]*[mK]'

function Write-Step($msg) { Write-Host "===== $msg =====" }

if (-not $args[0]) {
    Write-Host "Error: No build folder name provided."
    Write-Host "Usage: $($MyInvocation.MyCommand.Name) <build_folder>"
    exit 1
}
$BuildFolder = $args[0]

Write-Step "[1/6] Toolchain check"
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "Error: Node.js not found. Please install Node.js 18+."
    exit $UNRECOVERABLE_ERROR_EXIT_CODE
}
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    Write-Host "Error: npm not found. Please install npm."
    exit $UNRECOVERABLE_ERROR_EXIT_CODE
}
Write-Host "node: $(node --version)  npm: $(npm --version)"

Write-Step "[2/6] Working directory setup"
$WorkingFolder = ".tmp/node_$BuildFolder"
if (Test-Path $WorkingFolder) {
    Get-ChildItem -Path $WorkingFolder -Force |
        Where-Object { $_.Name -ne "node_modules" -and $_.Name -ne "package-lock.json" } |
        Remove-Item -Recurse -Force
} else {
    New-Item -ItemType Directory -Path $WorkingFolder -Force | Out-Null
}
Write-Host "Working folder: $((Resolve-Path $WorkingFolder).Path)"

Write-Step "[3/6] Copy build into working folder"
Copy-Item -Path "$BuildFolder/*" -Destination $WorkingFolder -Recurse -Force

Write-Step "[4/6] Enter working folder"
Push-Location $WorkingFolder
if (-not $?) { Write-Host "Error: could not enter $WorkingFolder"; exit 2 }

try {
    Write-Step "[5/6] Install dependencies"
    if (Test-Path "package-lock.json") { npm ci } else { npm install }
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    Write-Step "[6/6] Run unit tests (Vitest via npm test)"
    $ErrorActionPreference = 'Continue'
    $output = npm test 2>&1 | ForEach-Object { if ($_ -is [System.Management.Automation.ErrorRecord]) { $_.Exception.Message } else { $_ } } | Out-String
    $exit_code = $LASTEXITCODE
    $ErrorActionPreference = 'Stop'

    $output = $output -replace $ANSI_ESCAPE_PATTERN, ''
    Write-Host $output
    exit $exit_code
} finally {
    Pop-Location
}
