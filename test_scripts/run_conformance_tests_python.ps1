#!/usr/bin/env pwsh

# Conformance-test runner for the Wingman Python backend (install-inline variant).
# Stages the generated build folder into .tmp/python_conf_<arg>, installs deps in
# an isolated venv, and runs pytest against the conformance tests folder.
# Conformance tests run against a live backend; configure TEST_API_URL and
# TEST_IMAGE_BASE64 in the environment (or a .env file) before invoking.

$ErrorActionPreference = 'Stop'

$UNRECOVERABLE_ERROR_EXIT_CODE = 69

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
if (Get-Command python3 -ErrorAction SilentlyContinue) {
    $PYTHON_CMD = "python3"
} elseif (Get-Command python -ErrorAction SilentlyContinue) {
    $PYTHON_CMD = "python"
} else {
    Write-Host "Error: Python interpreter not found. Please install Python 3.11+."
    exit $UNRECOVERABLE_ERROR_EXIT_CODE
}
& $PYTHON_CMD --version

# Optionally load a .env file from the current directory for live-backend secrets.
if (Test-Path ".env") {
    Write-Host "Loading environment from .env"
    Get-Content ".env" | ForEach-Object {
        if ($_ -match '^\s*([^#=]+)=(.*)$') { Set-Item -Path "Env:$($matches[1].Trim())" -Value $matches[2].Trim() }
    }
}

$CurrentDir = Get-Location
$ConformanceAbs = Join-Path $CurrentDir $ConformanceTestsFolder

Write-Step "[2/6] Working directory setup"
$WorkingFolder = ".tmp/python_conf_$BuildFolder"
if (Test-Path $WorkingFolder) {
    Get-ChildItem -Path $WorkingFolder -Force | Remove-Item -Recurse -Force
} else {
    New-Item -ItemType Directory -Path $WorkingFolder -Force | Out-Null
}

Write-Step "[3/6] Copy build into working folder"
Copy-Item -Path "$BuildFolder/*" -Destination $WorkingFolder -Recurse -Force

Write-Step "[4/6] Enter working folder"
Push-Location $WorkingFolder
if (-not $?) { Write-Host "Error: could not enter $WorkingFolder"; exit 2 }

try {
    Write-Step "[5/6] Create venv and install dependencies"
    & $PYTHON_CMD -m venv .venv
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    $VenvPython = Join-Path (Get-Location) ".venv/Scripts/python.exe"
    if (-not (Test-Path $VenvPython)) { $VenvPython = Join-Path (Get-Location) ".venv/bin/python" }

    & $VenvPython -m pip install --upgrade pip
    if (Test-Path "requirements.txt") {
        & $VenvPython -m pip install -r requirements.txt
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    }
    & $VenvPython -m pip install pytest
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    Write-Step "[6/6] Run conformance pytest against $ConformanceAbs"
    $ErrorActionPreference = 'Continue'
    $output = & $VenvPython -m pytest "$ConformanceAbs" 2>&1 | ForEach-Object { if ($_ -is [System.Management.Automation.ErrorRecord]) { $_.Exception.Message } else { $_ } } | Out-String
    $exit_code = $LASTEXITCODE
    $ErrorActionPreference = 'Stop'

    Write-Host $output

    if ($output -match "no tests ran" -or $output -match "collected 0 items") {
        Write-Host "`nError: No conformance tests discovered."
        exit 1
    }
    exit $exit_code
} finally {
    Pop-Location
}
