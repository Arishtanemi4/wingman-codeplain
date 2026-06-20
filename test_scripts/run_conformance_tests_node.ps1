#!/usr/bin/env pwsh

# Conformance-test runner for the Wingman React/Vite frontend (install-inline).
# Stages the generated build folder into .tmp/node_conf_<arg>, installs deps, and
# runs the conformance suite found in the conformance tests folder.
# Conformance tests run against a live frontend and backend; configure
# TEST_FRONTEND_URL and TEST_API_URL in the environment before invoking.

$ErrorActionPreference = 'Stop'

$UNRECOVERABLE_ERROR_EXIT_CODE = 69
$ANSI_ESCAPE_PATTERN = '\x1b\[[0-9;]*[mK]'

function Write-Step($msg) { Write-Host "===== $msg =====" }

if (-not $args[0]) {
    Write-Host "Error: No build folder name provided."
    Write-Host "Usage: $($MyInvocation.MyCommand.Name) <build_folder> <conformance_tests_folder>"
    exit 1
}
if (-not $args[1]) {
    Write-Host "Error: No conformance tests folder provided."
    Write-Host "Usage: $($MyInvocation.MyCommand.Name) <build_folder> <conformance_tests_folder>"
    exit 1
}
$BuildFolder = $args[0]
$ConformanceTestsFolder = $args[1]

Write-Step "[1/6] Toolchain check"
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "Error: Node.js not found. Please install Node.js 18+."
    exit $UNRECOVERABLE_ERROR_EXIT_CODE
}
Write-Host "node: $(node --version)  npm: $(npm --version)"

if (Test-Path ".env") {
    Write-Host "Loading environment from .env"
    Get-Content ".env" | ForEach-Object {
        if ($_ -match '^\s*([^#=]+)=(.*)$') { Set-Item -Path "Env:$($matches[1].Trim())" -Value $matches[2].Trim() }
    }
}

$CurrentDir = Get-Location
$ConformanceAbs = Join-Path $CurrentDir $ConformanceTestsFolder

Write-Step "[2/6] Working directory setup"
$WorkingFolder = ".tmp/node_conf_$BuildFolder"
if (Test-Path $WorkingFolder) {
    Get-ChildItem -Path $WorkingFolder -Force |
        Where-Object { $_.Name -ne "node_modules" -and $_.Name -ne "package-lock.json" } |
        Remove-Item -Recurse -Force
} else {
    New-Item -ItemType Directory -Path $WorkingFolder -Force | Out-Null
}

Write-Step "[3/6] Copy conformance tests into working folder"
Copy-Item -Path "$ConformanceAbs/*" -Destination $WorkingFolder -Recurse -Force

Write-Step "[4/6] Enter working folder"
Push-Location $WorkingFolder
if (-not $?) { Write-Host "Error: could not enter $WorkingFolder"; exit 2 }

try {
    Write-Step "[5/6] Install dependencies"
    if (Test-Path "package-lock.json") { npm ci } else { npm install }
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    Write-Step "[6/6] Run conformance tests"
    $ErrorActionPreference = 'Continue'
    $output = npm test 2>&1 | ForEach-Object { if ($_ -is [System.Management.Automation.ErrorRecord]) { $_.Exception.Message } else { $_ } } | Out-String
    $exit_code = $LASTEXITCODE
    $ErrorActionPreference = 'Stop'

    $output = $output -replace $ANSI_ESCAPE_PATTERN, ''
    Write-Host $output

    if ($output -match "No test files found" -or $output -match "0 passed" -and $output -notmatch "[1-9][0-9]* passed") {
        Write-Host "`nError: No conformance tests discovered."
        exit 1
    }
    exit $exit_code
} finally {
    Pop-Location
}
