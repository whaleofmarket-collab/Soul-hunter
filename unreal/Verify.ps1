param([string]$EngineRoot = "C:\Program Files\Epic Games\UE_5.6")
$ErrorActionPreference = 'Stop'
$build = Join-Path $EngineRoot 'Engine\Build\BatchFiles\Build.bat'
$editor = Join-Path $EngineRoot 'Engine\Binaries\Win64\UnrealEditor-Cmd.exe'
$project = Join-Path $PSScriptRoot 'Ember.uproject'
$script = Join-Path $PSScriptRoot 'Content\BuildLoam.py'
foreach ($file in @($build,$editor,$project,$script)) {
    if (!(Test-Path -LiteralPath $file)) { throw "Missing $file" }
}
& $build EmberEditor Win64 Development "-Project=$project" -WaitMutex
if ($LASTEXITCODE -ne 0) { throw "EmberEditor build failed ($LASTEXITCODE)" }
& $editor $project '-run=pythonscript' "-script=$script" -unattended -nop4 -stdout
if ($LASTEXITCODE -ne 0) { throw "Editor material import failed ($LASTEXITCODE)" }
foreach ($name in 'M_LoamV2','M_Pine','M_Russet','M_Slate','M_Bark','M_Mantle','M_Iron','M_Copper','ember_loam') {
    if (!(Test-Path -LiteralPath (Join-Path $PSScriptRoot "Content\Generated\$name.uasset"))) {
        throw "Missing generated asset $name"
    }
}
Write-Output 'Build and generated asset checks passed. Verify Play in Editor separately.'
