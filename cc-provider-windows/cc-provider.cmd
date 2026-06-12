@echo off
setlocal

set "_self=%~f0"
set "_cc_provider_dir=%~dp0"
set "_ps1=%TEMP%\cc-provider-%RANDOM%-%RANDOM%.ps1"

powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $source = Get-Content -Raw -LiteralPath $env:_self; $marker = '# __CC_PROVIDER_POWERSHELL__'; $index = $source.LastIndexOf($marker); if ($index -lt 0) { throw 'PowerShell payload marker not found.' }; $payload = $source.Substring($index + $marker.Length); Set-Content -LiteralPath $env:_ps1 -Value $payload -Encoding UTF8" || exit /b 1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%_ps1%" %*
set "_exit=%ERRORLEVEL%"
del "%_ps1%" >nul 2>nul
exit /b %_exit%

# __CC_PROVIDER_POWERSHELL__
$ErrorActionPreference = 'Stop'

$BaseDir = if ($env:_cc_provider_dir) {
    $env:_cc_provider_dir.TrimEnd('\')
}
else {
    Join-Path $HOME '.claude\provider-switch'
}
$CommonFile = Join-Path $BaseDir 'common.json'
$ProvidersDir = Join-Path $BaseDir 'providers'
$ClaudeSettings = Join-Path $HOME '.claude\settings.json'

$ProviderEnvKeys = @(
    'ANTHROPIC_BASE_URL',
    'ANTHROPIC_AUTH_TOKEN',
    'ANTHROPIC_DEFAULT_HAIKU_MODEL',
    'ANTHROPIC_DEFAULT_SONNET_MODEL',
    'ANTHROPIC_DEFAULT_OPUS_MODEL',
    'ANTHROPIC_MODEL',
    'ENABLE_TOOL_SEARCH',
    'CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS',
    'DISABLE_AUTOUPDATER'
)

function ConvertTo-PlainObject {
    param([Parameter(ValueFromPipeline = $true)] $Value)

    process {
        if ($null -eq $Value) {
            return $null
        }

        if ($Value -is [System.Collections.IDictionary]) {
            $result = [ordered]@{}
            foreach ($key in $Value.Keys) {
                $result[$key] = ConvertTo-PlainObject $Value[$key]
            }
            return $result
        }

        if ($Value -is [System.Collections.IEnumerable] -and $Value -isnot [string]) {
            $items = @()
            foreach ($item in $Value) {
                $items += ConvertTo-PlainObject $item
            }
            return $items
        }

        if ($Value -is [pscustomobject]) {
            $result = [ordered]@{}
            foreach ($property in $Value.PSObject.Properties) {
                $result[$property.Name] = ConvertTo-PlainObject $property.Value
            }
            return $result
        }

        return $Value
    }
}

function Read-Json {
    param([Parameter(Mandatory = $true)][string] $Path)

    if (-not (Test-Path -LiteralPath $Path)) {
        throw "File not found: $Path"
    }

    $json = Get-Content -Raw -LiteralPath $Path
    return ConvertTo-PlainObject ($json | ConvertFrom-Json)
}

function Merge-Deep {
    param(
        [Parameter(Mandatory = $true)][System.Collections.IDictionary] $Base,
        [Parameter(Mandatory = $true)][System.Collections.IDictionary] $Override
    )

    $result = [ordered]@{}
    foreach ($key in $Base.Keys) {
        $result[$key] = $Base[$key]
    }

    foreach ($key in $Override.Keys) {
        if (
            $result.Contains($key) -and
            $result[$key] -is [System.Collections.IDictionary] -and
            $Override[$key] -is [System.Collections.IDictionary]
        ) {
            $result[$key] = Merge-Deep -Base $result[$key] -Override $Override[$key]
        }
        else {
            $result[$key] = $Override[$key]
        }
    }

    return $result
}

function Backup-Settings {
    if (-not (Test-Path -LiteralPath $ClaudeSettings)) {
        return
    }

    $timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'
    $backup = "$ClaudeSettings.backup-$timestamp"
    Copy-Item -LiteralPath $ClaudeSettings -Destination $backup -Force

    Get-ChildItem -LiteralPath (Split-Path -Parent $ClaudeSettings) -Filter 'settings.json.backup-*' |
        Sort-Object LastWriteTime -Descending |
        Select-Object -Skip 1 |
        Remove-Item -Force

    Write-Host "Backed up: $backup"
}

function Format-Json {
    param([Parameter(Mandatory = $true)][string] $Json)

    $builder = New-Object System.Text.StringBuilder
    $indent = 0
    $inString = $false
    $escaped = $false

    foreach ($char in $Json.ToCharArray()) {
        if ($inString) {
            [void]$builder.Append($char)
            if ($escaped) {
                $escaped = $false
            }
            elseif ($char -eq '\') {
                $escaped = $true
            }
            elseif ($char -eq '"') {
                $inString = $false
            }
            continue
        }

        if ($char -eq '"') {
            $inString = $true
            [void]$builder.Append($char)
        }
        elseif ($char -eq '{' -or $char -eq '[') {
            [void]$builder.Append($char)
            [void]$builder.AppendLine()
            $indent++
            [void]$builder.Append(('  ' * $indent))
        }
        elseif ($char -eq '}' -or $char -eq ']') {
            [void]$builder.AppendLine()
            $indent--
            [void]$builder.Append(('  ' * $indent))
            [void]$builder.Append($char)
        }
        elseif ($char -eq ',') {
            [void]$builder.Append($char)
            [void]$builder.AppendLine()
            [void]$builder.Append(('  ' * $indent))
        }
        elseif ($char -eq ':') {
            [void]$builder.Append(': ')
        }
        elseif (-not [char]::IsWhiteSpace($char)) {
            [void]$builder.Append($char)
        }
    }

    return $builder.ToString()
}

function Write-Settings {
    param([Parameter(Mandatory = $true)][System.Collections.IDictionary] $Data)

    $settingsDir = Split-Path -Parent $ClaudeSettings
    New-Item -ItemType Directory -Path $settingsDir -Force | Out-Null
    $json = $Data | ConvertTo-Json -Depth 20 -Compress
    Format-Json -Json $json | Set-Content -LiteralPath $ClaudeSettings -Encoding UTF8
    Write-Host "Written: $ClaudeSettings"
}

function Get-ProviderFile {
    param([Parameter(Mandatory = $true)][string] $Name)

    $candidates = @(
        (Join-Path $ProvidersDir "$Name.json"),
        (Join-Path $ProvidersDir "$($Name.Replace('-', '_')).json")
    )

    foreach ($candidate in $candidates) {
        if (Test-Path -LiteralPath $candidate) {
            return $candidate
        }
    }

    $providers = @('official')
    if (Test-Path -LiteralPath $ProvidersDir) {
        $providers += Get-ChildItem -LiteralPath $ProvidersDir -Filter '*.json' |
            Sort-Object Name |
            ForEach-Object { [System.IO.Path]::GetFileNameWithoutExtension($_.Name) }
    }

    throw "Provider not found: $Name. Available providers: $($providers -join ', ')"
}

function Show-Providers {
    Write-Host 'official'
    if (Test-Path -LiteralPath $ProvidersDir) {
        Get-ChildItem -LiteralPath $ProvidersDir -Filter '*.json' |
            Sort-Object Name |
            ForEach-Object { Write-Host ([System.IO.Path]::GetFileNameWithoutExtension($_.Name)) }
    }
}

function Show-Help {
    @"
Usage:
  cc-provider --list
  cc-provider --help
  cc-provider <provider-name>

Providers:
  official
  custom providers from: $ProvidersDir

Config files:
  common:   $CommonFile
  provider: $ProvidersDir\<provider-name>.json
  output:   $ClaudeSettings

Examples:
  cc-provider --list
  cc-provider deepseek
  cc-provider official

Notes:
  official uses common.json only and removes third-party provider env keys.
  Other providers are deep-merged over common.json.
"@ | Write-Host
}

function Switch-Provider {
    param([Parameter(Mandatory = $true)][string] $Name)

    $common = Read-Json -Path $CommonFile

    if ($Name -eq 'official') {
        $settings = Merge-Deep -Base ([ordered]@{}) -Override $common
        if (-not $settings.Contains('env') -or $settings['env'] -isnot [System.Collections.IDictionary]) {
            $settings['env'] = [ordered]@{}
        }

        foreach ($key in $ProviderEnvKeys) {
            if ($settings['env'].Contains($key)) {
                $settings['env'].Remove($key)
            }
        }
    }
    else {
        $providerFile = Get-ProviderFile -Name $Name
        $provider = Read-Json -Path $providerFile
        $settings = Merge-Deep -Base $common -Override $provider
    }

    Backup-Settings
    Write-Settings -Data $settings
    Write-Host "Switched provider: $Name"
}

if ($args.Count -lt 1) {
    Write-Host 'Usage: cc-provider <provider-name> | --list | --help'
    exit 1
}

$arg = $args[0]

if ($arg -in @('--help', '-h')) {
    Show-Help
    exit 0
}

if ($arg -eq '--list') {
    Show-Providers
    exit 0
}

Switch-Provider -Name $arg
