param(
    [string]$OutputPath = (Join-Path (Split-Path -Parent $PSScriptRoot) 'get-image-skill.zip')
)

$ErrorActionPreference = 'Stop'
$skillRoot = Split-Path -Parent $PSScriptRoot
$outputFullPath = [System.IO.Path]::GetFullPath($OutputPath)
$stageRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("get-image-package-" + [guid]::NewGuid().ToString('N'))
$stageSkill = Join-Path $stageRoot 'get-image'
$stageScripts = Join-Path $stageSkill 'scripts'

try {
    New-Item -ItemType Directory -Path $stageScripts -Force | Out-Null

    Copy-Item (Join-Path $skillRoot 'SKILL.md') $stageSkill
    Copy-Item (Join-Path $PSScriptRoot 'get-image.mjs') $stageScripts
    Copy-Item (Join-Path $PSScriptRoot '.env.example') $stageScripts
    Copy-Item $PSCommandPath $stageScripts

    $outputDirectory = Split-Path -Parent $outputFullPath
    if ($outputDirectory) {
        New-Item -ItemType Directory -Path $outputDirectory -Force | Out-Null
    }
    if (Test-Path $outputFullPath) {
        Remove-Item $outputFullPath -Force
    }

    Compress-Archive -Path $stageSkill -DestinationPath $outputFullPath -CompressionLevel Optimal

    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $archive = [System.IO.Compression.ZipFile]::OpenRead($outputFullPath)
    try {
        $entries = @($archive.Entries | ForEach-Object { $_.FullName.Replace('\', '/') })
        $secretEntries = @($entries | Where-Object { $_ -match '(^|/)\.env$' })
        if ($secretEntries.Count -gt 0) {
            throw "Package contains a private .env file: $($secretEntries -join ', ')"
        }

        $required = @(
            'get-image/SKILL.md',
            'get-image/scripts/.env.example',
            'get-image/scripts/get-image.mjs',
            'get-image/scripts/package-skill.ps1'
        )
        foreach ($entry in $required) {
            if ($entries -notcontains $entry) {
                throw "Package is missing required entry: $entry"
            }
        }
    }
    finally {
        $archive.Dispose()
    }

    Write-Output "Created: $outputFullPath"
    $entries | ForEach-Object { Write-Output "  $_" }
}
finally {
    if (Test-Path $stageRoot) {
        Remove-Item $stageRoot -Recurse -Force
    }
}
