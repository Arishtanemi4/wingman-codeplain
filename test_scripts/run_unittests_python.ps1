#!/usr/bin/env pwsh

# Unit-test runner for the Wingman Python backend.
# Stages the generated build folder into .tmp/python_<arg>, creates an isolated
# venv, installs requirements, and runs pytest. The source build folder is
# read-only — every write lands inside .tmp/python_<arg>.

$ErrorActionPreference = 'Stop'

$UNRECOVERABLE_ERROR_EXIT_CODE = 69

function Write-Step($msg) { Write-Host "===== $msg =====" }

# [1/7] Argument validation
if (-not $args[0]) {
    Write-Host "Error: No build folder name provided."
    Write-Host "Usage: $($MyInvocation.MyCommand.Name) <build_folder>"
    exit 1
}
$BuildFolder = $args[0]

# [2/7] Toolchain check
Write-Step "[1/7] Toolchain check"
if (Get-Command python3 -ErrorAction SilentlyContinue) {
    $PYTHON_CMD = "python3"
} elseif (Get-Command python -ErrorAction SilentlyContinue) {
    $PYTHON_CMD = "python"
} else {
    Write-Host "Error: Python interpreter not found. Please install Python 3.11+."
    exit $UNRECOVERABLE_ERROR_EXIT_CODE
}
& $PYTHON_CMD --version
Write-Host "Python resolved from: $((Get-Command $PYTHON_CMD).Source)"

# [3/7] Working directory setup
Write-Step "[2/7] Working directory setup"
$WorkingFolder = ".tmp/python_$BuildFolder"
if (Test-Path $WorkingFolder) {
    Get-ChildItem -Path $WorkingFolder -Force | Remove-Item -Recurse -Force
} else {
    New-Item -ItemType Directory -Path $WorkingFolder -Force | Out-Null
}
Write-Host "Working folder: $((Resolve-Path $WorkingFolder).Path)"

# [4/7] Copy the build (source folder is read-only after this point)
Write-Step "[3/7] Copy build into working folder"
Copy-Item -Path "$BuildFolder/*" -Destination $WorkingFolder -Recurse -Force

# [5/7] Enter the working directory
Write-Step "[4/7] Enter working folder"
Push-Location $WorkingFolder
if (-not $?) { Write-Host "Error: could not enter $WorkingFolder"; exit 2 }

try {
    # [6/7] Install dependencies into an isolated venv
    Write-Step "[5/7] Create venv and install dependencies"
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

    # [7/7] Run the tests
    Write-Step "[6/7] Run pytest"
    $ErrorActionPreference = 'Continue'
    $output = & $VenvPython -m pytest 2>&1 | ForEach-Object { if ($_ -is [System.Management.Automation.ErrorRecord]) { $_.Exception.Message } else { $_ } } | Out-String
    $exit_code = $LASTEXITCODE
    $ErrorActionPreference = 'Stop'

    Write-Host $output
    Write-Step "[7/7] Done: pytest exit=$exit_code in $WorkingFolder"
    exit $exit_code
} finally {
    Pop-Location
}
