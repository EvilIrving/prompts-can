#Requires -Version 5.1
<#
================================================================
  groks.ps1  —  公司 Grok Build 网关切换（shu）
================================================================

【本文件即完整说明书】可单独拷走使用，不必回仓库或上网搜文档。
  - 可以用记事本 / VS Code / 右键「编辑」打开本文件查看。
  - 不要双击「运行」本文件：双击多半用记事本打开，或窗口一闪就关，且无法传 install 等参数。
  - 不需要管理员权限。请用「平时登录 Windows、并运行 Grok Build」的同一个用户操作。

意图:
  把 Grok Build 在「官方 SpaceXAI」与「公司中转 api.shu.cool」之间切换；
  改 %USERPROFILE%\.grok\config.toml，Key 为 SHU_API_KEY（与 gpts 共用）。

----------------------------------------------------------------
一、怎么打开终端（在脚本所在文件夹里，任选一种）
----------------------------------------------------------------
  1) 资源管理器打开本文件所在文件夹
     → 点击上方地址栏 → 输入 powershell → 回车
  2) 或在地址栏输入 cmd → 回车
  3) 或在文件夹空白处 Shift+右键 →「在此处打开 PowerShell / 终端」

  不要：开始菜单乱开一个 PowerShell 却不知道当前目录在哪（除非你会 cd 进来）。

----------------------------------------------------------------
二、首次安装（微信 / 网盘 / 浏览器下载后）——可选
----------------------------------------------------------------
  下载后若文件名变成 groks.ps1.txt，先改回 groks.ps1。

  在「本文件所在文件夹」的 PowerShell 里执行（整行复制）：

    powershell -ExecutionPolicy Bypass -File .\groks.ps1 install

  若提示被阻止，可先解除下载标记再装：

    Unblock-File .\groks.ps1
    powershell -ExecutionPolicy Bypass -File .\groks.ps1 install

  install 会：
    - 复制到  %USERPROFILE%\.grok\groks.ps1
    - 生成     %USERPROFILE%\.grok\groks.cmd
    - 把 .grok 加入当前用户 PATH（并尽量解除下载封锁）
    - 当前窗口一般可直接用 groks；其它已打开的终端请关掉重开

  也可以不 install，始终在仓库/解压目录直接运行本脚本。

----------------------------------------------------------------
三、推荐流程
----------------------------------------------------------------
    groks env              输入公司 SHU API Key（隐藏输入，推荐）
    groks test             测网关和 Key 是否可用
    groks use company      切到公司网关 https://api.shu.cool/v1

  然后：彻底退出 Grok Build，再重新打开。
  只关窗口不够；正在运行的进程不会自动热加载配置。

  切回官方：
    groks use official

----------------------------------------------------------------
四、常用命令
----------------------------------------------------------------
    groks status           看当前 default model / Key / 是否在跑
    groks diagnose         路径、下载封锁、写权限、进程等排查
    groks help             打印本说明（命令行版）
    groks env clear        删除本机用户环境变量里的 SHU_API_KEY
    groks backup list|restore|clear

  未 install 时，在脚本目录也可直接：
    powershell -ExecutionPolicy Bypass -File .\groks.ps1 status
    powershell -ExecutionPolicy Bypass -File .\groks.ps1 use company

----------------------------------------------------------------
五、改完「没生效」时先查这几条
----------------------------------------------------------------
  1) Grok 是否还在跑 → 必须全退再开
  2) groks status 里 Default model 是否已是 shu、API key 是否 set
  3) groks test 是否通过（网络 / Key）
  4) groks diagnose 看 Mark of the Web、config 路径、进程列表
  5) 记事本打开：  %USERPROFILE%\.grok\config.toml
     应有 [models] default = "shu" 和 [model.shu]

----------------------------------------------------------------
六、安全说明（简要）
----------------------------------------------------------------
  - 从微信/网盘下载的文件可能带「Mark of the Web」；install 会尝试自动解除。
  - -ExecutionPolicy Bypass 只绕过 PowerShell 执行策略，不是关闭杀毒/AMSI。
  - SHU_API_KEY 写在「当前 Windows 用户」环境变量中，本用户下其它程序也能读到。
  - 与 gpts（Codex 切换脚本）共用同一个 SHU_API_KEY。
  - 不要用管理员身份乱跑，以免写到错误用户目录。

----------------------------------------------------------------
七、意图（一句话）
----------------------------------------------------------------
  本脚本只改本机 Grok 配置与 SHU_API_KEY，在「官方模型」和「公司 shu 中转」
  之间切换。可单独拷走使用，不依赖本仓库其它文件。

----------------------------------------------------------------
八、常见故障（拷走后也能对照）
----------------------------------------------------------------
  · 双击没反应 / 窗口一闪
      → 不要双击。在脚本目录开 PowerShell，用 -File 运行。
  · 无法加载，因为在此系统上禁止运行脚本
      → powershell -ExecutionPolicy Bypass -File .\groks.ps1 help
      → 或: Unblock-File .\groks.ps1
  · 文件名变成 groks.ps1.txt
      → 改回 .ps1 扩展名
  · SHU_API_KEY is not set
      → .\groks.ps1 env ；新开终端再试
  · HTTP 401/403
      → Key 错误或过期；不要用官方 XAI_API_KEY 顶替公司 key
  · 连不上网关
      → 公司 VPN / 网络；浏览器或 curl 测 https://api.shu.cool/v1/models
  · 改完 Grok 还是官方
      → 全退 Grok 再开；groks status 看 default 是否 shu；打开
        %USERPROFILE%\.grok\config.toml 人工确认
  · 没有 Grok / 命令找不到 grok
      → 先装 Grok Build: irm https://x.ai/cli/install.ps1 | iex
      → 本脚本不负责安装 Grok，只负责切中转配置
  · 想回滚 config
      → groks backup list / restore

.SYNOPSIS
  Switch Grok Build between official SpaceXAI and company shu gateway.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\groks.ps1 install
  groks env
  groks test
  groks use company
#>

[CmdletBinding()]
param(
    [Parameter(Position = 0)]
    [ValidateSet('env', 'use', 'test', 'backup', 'status', 'help', 'install', 'diagnose')]
    [string]$Command = 'status',

    [Parameter(Position = 1)]
    [AllowEmptyString()]
    [string]$Value,

    [string]$GrokHome = $(
        if ([string]::IsNullOrWhiteSpace($env:GROK_HOME)) {
            Join-Path $env:USERPROFILE '.grok'
        }
        else {
            $env:GROK_HOME
        }
    ),

    [ValidateRange(1, 100)]
    [int]$BackupLimit = 3,

    [ValidateRange(3, 60)]
    [int]$TimeoutSec = 15,

    [switch]$Force
)

$ErrorActionPreference = 'Stop'
$script:ConfigPath = Join-Path $GrokHome 'config.toml'
$script:BackupDir = Join-Path $GrokHome 'provider-switch-backups'
$script:LockPath = Join-Path $GrokHome '.groks.lock'
$script:KeyName = 'SHU_API_KEY'
$script:CompanyModelKey = 'shu'
$script:CompanyModelId = 'grok-4.5'
$script:OfficialModel = 'grok-4.5'
$script:CompanyBaseUrl = 'https://api.shu.cool/v1'
$script:ToolVersion = '1.0.0'
$script:Utf8NoBom = New-Object System.Text.UTF8Encoding($false)

# Managed keys written under [model.shu]
$script:CompanySettings = @(
    [pscustomobject]@{ Key = 'model'; Line = "model = `"$($script:CompanyModelId)`"" },
    [pscustomobject]@{ Key = 'base_url'; Line = "base_url = `"$($script:CompanyBaseUrl)`"" },
    [pscustomobject]@{ Key = 'name'; Line = 'name = "shu company"' },
    [pscustomobject]@{ Key = 'env_key'; Line = "env_key = `"$($script:KeyName)`"" },
    [pscustomobject]@{ Key = 'api_backend'; Line = 'api_backend = "responses"' }
)

function Write-Ok([string]$Message) { Write-Host $Message -ForegroundColor Green }
function Write-Info([string]$Message) { Write-Host $Message -ForegroundColor Cyan }
function Write-Warn([string]$Message) { Write-Host $Message -ForegroundColor Yellow }

function Get-ScriptSourcePath {
    if (-not [string]::IsNullOrWhiteSpace($PSCommandPath)) { return $PSCommandPath }
    if (-not [string]::IsNullOrWhiteSpace($MyInvocation.PSCommandPath)) { return $MyInvocation.PSCommandPath }
    return $null
}

function Test-MarkOfTheWeb([string]$Path) {
    if ([string]::IsNullOrWhiteSpace($Path) -or -not (Test-Path -LiteralPath $Path -PathType Leaf)) {
        return $false
    }
    return [bool](Get-Item -LiteralPath $Path -Stream Zone.Identifier -ErrorAction SilentlyContinue)
}

function Clear-MarkOfTheWeb([string]$Path) {
    if ([string]::IsNullOrWhiteSpace($Path) -or -not (Test-Path -LiteralPath $Path -PathType Leaf)) {
        return $false
    }
    try {
        if (Test-MarkOfTheWeb $Path) {
            Unblock-File -LiteralPath $Path -ErrorAction Stop
            return $true
        }
    }
    catch {
        Write-Warn "Could not unblock file (Mark of the Web): $Path"
        Write-Warn "  $($_.Exception.Message)"
    }
    return $false
}

function Test-PathListContains([string]$PathList, [string]$TargetDir) {
    if ([string]::IsNullOrWhiteSpace($PathList) -or [string]::IsNullOrWhiteSpace($TargetDir)) {
        return $false
    }
    $target = [System.IO.Path]::GetFullPath($TargetDir).TrimEnd('\')
    foreach ($part in @($PathList -split ';')) {
        if ([string]::IsNullOrWhiteSpace($part)) { continue }
        try {
            if ([System.IO.Path]::GetFullPath($part.Trim()).TrimEnd('\') -eq $target) {
                return $true
            }
        }
        catch { }
    }
    return $false
}

function Send-EnvironmentChange {
    try {
        if (-not ('Groks.NativeMethods' -as [type])) {
            Add-Type -Namespace Groks -Name NativeMethods -MemberDefinition @'
[System.Runtime.InteropServices.DllImport("user32.dll", SetLastError = true, CharSet = System.Runtime.InteropServices.CharSet.Auto)]
public static extern IntPtr SendMessageTimeout(
    IntPtr hWnd, uint Msg, UIntPtr wParam, string lParam,
    uint fuFlags, uint uTimeout, out UIntPtr lpdwResult);
'@
        }
        $result = [UIntPtr]::Zero
        [void][Groks.NativeMethods]::SendMessageTimeout(
            [IntPtr]0xffff, [uint32]0x1a, [UIntPtr]::Zero, 'Environment',
            [uint32]2, [uint32]5000, [ref]$result
        )
    }
    catch { }
}

function Ensure-GrokHome {
    if ([string]::IsNullOrWhiteSpace($GrokHome)) { throw 'Grok home path is empty.' }
    if (-not (Test-Path -LiteralPath $GrokHome)) {
        New-Item -ItemType Directory -Path $GrokHome | Out-Null
    }
    if (-not (Test-Path -LiteralPath $GrokHome -PathType Container)) {
        throw "Grok home is not a directory: $GrokHome"
    }
}

function Invoke-WithConfigLock([scriptblock]$Action) {
    Ensure-GrokHome
    $lock = $null
    $deadline = [DateTime]::UtcNow.AddSeconds(10)
    while ($null -eq $lock -and [DateTime]::UtcNow -lt $deadline) {
        try {
            $lock = [System.IO.File]::Open(
                $script:LockPath,
                [System.IO.FileMode]::OpenOrCreate,
                [System.IO.FileAccess]::ReadWrite,
                [System.IO.FileShare]::None
            )
        }
        catch [System.IO.IOException] {
            Start-Sleep -Milliseconds 200
        }
    }
    if ($null -eq $lock) { throw 'Another groks process is modifying the configuration. Try again later.' }
    try { & $Action }
    finally { $lock.Dispose() }
}

function Get-ConfigText {
    Ensure-GrokHome
    if (-not (Test-Path -LiteralPath $script:ConfigPath)) { return '' }
    return [System.IO.File]::ReadAllText($script:ConfigPath)
}

function Get-BackupFiles {
    if (-not (Test-Path -LiteralPath $script:BackupDir -PathType Container)) { return @() }
    return @(Get-ChildItem -LiteralPath $script:BackupDir -File -Filter 'config.*.toml' |
        Sort-Object @{ Expression = 'LastWriteTimeUtc'; Descending = $true },
                    @{ Expression = 'Name'; Descending = $true })
}

function Remove-BackupFile([System.IO.FileInfo]$File) {
    $backupRoot = [System.IO.Path]::GetFullPath($script:BackupDir).TrimEnd('\') + '\'
    $filePath = [System.IO.Path]::GetFullPath($File.FullName)
    if (-not $filePath.StartsWith($backupRoot, [StringComparison]::OrdinalIgnoreCase)) {
        throw "Refusing to delete a file outside the backup directory: $filePath"
    }
    Remove-Item -LiteralPath $filePath -Force
}

function Remove-ExcessBackups {
    $expired = @(Get-BackupFiles | Select-Object -Skip $BackupLimit)
    foreach ($file in $expired) { Remove-BackupFile $file }
    if ($expired.Count -gt 0) {
        Write-Info "Removed $($expired.Count) old backup(s); keeping the latest $BackupLimit."
    }
}

function New-ConfigBackup {
    if (-not (Test-Path -LiteralPath $script:ConfigPath -PathType Leaf)) { return $null }
    if (-not (Test-Path -LiteralPath $script:BackupDir)) {
        New-Item -ItemType Directory -Path $script:BackupDir | Out-Null
    }
    $stamp = Get-Date -Format 'yyyyMMdd-HHmmss-fff'
    $suffix = [Guid]::NewGuid().ToString('N').Substring(0, 8)
    $backup = Join-Path $script:BackupDir "config.$stamp-$suffix.toml"
    Copy-Item -LiteralPath $script:ConfigPath -Destination $backup
    return $backup
}

function Get-TomlLines([string]$Text) {
    if ([string]::IsNullOrEmpty($Text)) { return @() }
    $lines = @([regex]::Split($Text, '\r?\n'))
    while ($lines.Count -gt 0 -and $lines[$lines.Count - 1] -eq '') {
        if ($lines.Count -eq 1) { return @() }
        $lines = @($lines[0..($lines.Count - 2)])
    }
    return $lines
}

# Read [models].default (Grok's active model id for new sessions)
function Get-CurrentDefault([string]$Text) {
    $lines = @(Get-TomlLines $Text)
    $inModels = $false
    foreach ($line in $lines) {
        if ($line -match '^\s*\[models\]\s*(?:#.*)?$') {
            $inModels = $true
            continue
        }
        if ($inModels -and $line -match '^\s*\[') { break }
        if ($inModels -and $line -match '^\s*default\s*=') {
            if ($line -match '^\s*default\s*=\s*"([^"]+)"\s*(?:#.*)?$') {
                return $Matches[1]
            }
            if ($line -match "^\s*default\s*=\s*'([^']+)'\s*(?:#.*)?$") {
                return $Matches[1]
            }
            throw 'The [models].default value in config.toml is not a valid quoted string.'
        }
    }
    return $script:OfficialModel
}

function Assert-ConfigStructure([string]$Text) {
    if ($Text.IndexOf([char]0) -ge 0) { throw 'config.toml contains a NUL character.' }
    [void](Get-CurrentDefault $Text)
    $modelHeaders = @([regex]::Matches($Text, ('(?m)^\s*\[model\.' + [regex]::Escape($script:CompanyModelKey) + '\]\s*(?:#.*)?$')))
    if ($modelHeaders.Count -gt 1) {
        throw "config.toml contains duplicate [model.$($script:CompanyModelKey)] sections."
    }
    $modelsHeaders = @([regex]::Matches($Text, '(?m)^\s*\[models\]\s*(?:#.*)?$'))
    if ($modelsHeaders.Count -gt 1) {
        throw 'config.toml contains duplicate [models] sections.'
    }
}

function Upsert-Section {
    param(
        [string[]]$Lines,
        [string]$Section,
        [ValidateSet('set_default', 'merge_company')]
        [string]$Mode,
        [string]$DefaultValue = ''
    )

    $sectionStarts = @()
    for ($i = 0; $i -lt $Lines.Count; $i++) {
        if ($Lines[$i] -match ('^\s*\[' + [regex]::Escape($Section) + '\]\s*(?:#.*)?$')) {
            $sectionStarts += $i
        }
    }
    if ($sectionStarts.Count -gt 1) {
        throw "Duplicate [$Section] sections are not supported."
    }

    if ($sectionStarts.Count -eq 0) {
        $out = @($Lines)
        if ($out.Count -gt 0 -and $out[$out.Count - 1] -ne '') { $out += '' }
        $out += "[$Section]"
        if ($Mode -eq 'set_default') {
            $out += "default = `"$DefaultValue`""
        }
        else {
            foreach ($setting in $script:CompanySettings) { $out += $setting.Line }
        }
        return , $out
    }

    $start = $sectionStarts[0]
    $end = $Lines.Count
    for ($i = $start + 1; $i -lt $Lines.Count; $i++) {
        if ($Lines[$i] -match '^\s*\[') { $end = $i; break }
    }

    if ($Mode -eq 'set_default') {
        $defaultLine = "default = `"$DefaultValue`""
        $found = $false
        $sectionBody = @()
        if ($end -gt ($start + 1)) {
            foreach ($line in @($Lines[($start + 1)..($end - 1)])) {
                if ($line -match '^\s*default\s*=') {
                    if (-not $found) {
                        $sectionBody += $defaultLine
                        $found = $true
                    }
                }
                else {
                    $sectionBody += $line
                }
            }
        }
        if (-not $found) {
            $sectionBody = @($defaultLine) + $sectionBody
        }

        $prefix = @($Lines[0..$start])
        $suffix = @()
        if ($end -lt $Lines.Count) { $suffix = @($Lines[$end..($Lines.Count - 1)]) }
        return , ($prefix + $sectionBody + $suffix)
    }

    # merge_company
    $seen = @{}
    $sectionBody = @()
    if ($end -gt ($start + 1)) {
        foreach ($line in @($Lines[($start + 1)..($end - 1)])) {
            $managed = $null
            foreach ($setting in $script:CompanySettings) {
                if ($line -match ("^\s*" + [regex]::Escape($setting.Key) + "\s*=")) {
                    $managed = $setting
                    break
                }
            }
            if ($null -eq $managed) {
                $sectionBody += $line
            }
            elseif (-not $seen.ContainsKey($managed.Key)) {
                $sectionBody += $managed.Line
                $seen[$managed.Key] = $true
            }
        }
    }
    foreach ($setting in $script:CompanySettings) {
        if (-not $seen.ContainsKey($setting.Key)) { $sectionBody += $setting.Line }
    }

    $prefix = @($Lines[0..$start])
    $suffix = @()
    if ($end -lt $Lines.Count) { $suffix = @($Lines[$end..($Lines.Count - 1)]) }
    return , ($prefix + $sectionBody + $suffix)
}

function Set-ManagedConfig([string]$Text, [string]$Mode) {
    # Mode: company | official
    Assert-ConfigStructure $Text
    $lines = @(Get-TomlLines $Text)

    $lines = @(Upsert-Section -Lines $lines -Section "model.$($script:CompanyModelKey)" -Mode merge_company)
    if ($Mode -eq 'company') {
        $lines = @(Upsert-Section -Lines $lines -Section 'models' -Mode set_default -DefaultValue $script:CompanyModelKey)
    }
    else {
        $lines = @(Upsert-Section -Lines $lines -Section 'models' -Mode set_default -DefaultValue $script:OfficialModel)
    }

    $result = ($lines -join [Environment]::NewLine).TrimEnd() + [Environment]::NewLine
    Assert-ConfigStructure $result
    $verified = Get-CurrentDefault $result
    if ($Mode -eq 'company') {
        if ($verified -ne $script:CompanyModelKey) {
            throw "Default model verification failed before writing config.toml (got: $verified)."
        }
    }
    else {
        if ($verified -ne $script:OfficialModel) {
            throw "Default model verification failed before writing config.toml (got: $verified)."
        }
    }
    return $result
}

function Write-ConfigAtomic([string]$Text) {
    Assert-ConfigStructure $Text
    Ensure-GrokHome
    $temp = Join-Path $GrokHome ('.config.toml.' + [Guid]::NewGuid().ToString('N') + '.tmp')
    $replaceBackup = Join-Path $GrokHome ('.config.toml.' + [Guid]::NewGuid().ToString('N') + '.rollback')
    try {
        [System.IO.File]::WriteAllText($temp, $Text, $script:Utf8NoBom)
        $verify = [System.IO.File]::ReadAllText($temp)
        Assert-ConfigStructure $verify
        if ($verify -ne $Text) { throw 'Temporary configuration verification failed.' }

        $backup = New-ConfigBackup
        if (Test-Path -LiteralPath $script:ConfigPath) {
            [System.IO.File]::Replace($temp, $script:ConfigPath, $replaceBackup)
        }
        else {
            [System.IO.File]::Move($temp, $script:ConfigPath)
        }
        Remove-ExcessBackups
        return $backup
    }
    catch {
        throw "Configuration was not changed: $($_.Exception.Message)"
    }
    finally {
        if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Force }
        if (Test-Path -LiteralPath $replaceBackup) { Remove-Item -LiteralPath $replaceBackup -Force }
    }
}

function Set-ProviderMode([string]$Mode) {
    Invoke-WithConfigLock {
        $current = Get-ConfigText
        $updated = Set-ManagedConfig $current $Mode
        if ($updated -eq $current) {
            Write-Info 'Configuration is already up to date; no backup was created.'
            return
        }
        $backup = Write-ConfigAtomic $updated
        if ($backup) { Write-Info "Backup: $backup" }
    }
}

function ConvertFrom-SecureValue([Security.SecureString]$SecureValue) {
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($SecureValue)
    try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
}

function Get-RunningGrokProcesses {
    return @(Get-Process -ErrorAction SilentlyContinue | Where-Object {
        $_.ProcessName -in @('grok', 'Grok', 'Grok Build', 'grok-build')
    })
}

function Show-RestartWarning {
    param([string]$Context = 'config')

    Write-Host ''
    Write-Warn "On-disk $Context was updated. Grok Build does NOT reload it while still running."
    Write-Warn 'Fully quit Grok Build, then start again.'
    Write-Warn 'Closing only the window is often not enough.'

    $running = Get-RunningGrokProcesses
    if ($running.Count -gt 0) {
        $names = ($running | ForEach-Object { "$($_.ProcessName)(PID $($_.Id))" }) -join ', '
        Write-Warn "Still running now: $names"
        Write-Warn 'Until those processes exit, the app keeps the OLD model / API key.'
    }
    else {
        Write-Info 'No Grok process detected. You can start Grok now.'
    }
    Write-Host ''
}

function Set-CompanyKey {
    if (([string]$Value).ToLowerInvariant() -eq 'clear') {
        [Environment]::SetEnvironmentVariable($script:KeyName, $null, 'User')
        [Environment]::SetEnvironmentVariable($script:KeyName, $null, 'Process')
        Send-EnvironmentChange
        Write-Ok "$($script:KeyName) was removed for the current user and process."
        Show-RestartWarning -Context 'API key'
        return
    }

    $key = $Value
    if ([string]::IsNullOrWhiteSpace($key)) {
        $secureKey = Read-Host 'Enter SHU API Key (input is hidden)' -AsSecureString
        $key = ConvertFrom-SecureValue $secureKey
    }
    else {
        Write-Warn 'The API key may now be present in PowerShell command history. Prefer: groks env'
    }
    # Clipboard paste often appends CR (Windows/docs); strip before validation.
    $key = ($key -replace "`r", '').Trim()
    if ([string]::IsNullOrWhiteSpace($key)) { throw 'API Key cannot be empty.' }
    if ($key -match '[\x00-\x1F\x7F]') {
        throw 'API Key contains an invalid control character (often from paste). Re-enter a single-line key.'
    }
    [Environment]::SetEnvironmentVariable($script:KeyName, $key, 'User')
    [Environment]::SetEnvironmentVariable($script:KeyName, $key, 'Process')
    Send-EnvironmentChange
    Write-Ok "$($script:KeyName) is set for the current Windows user and this process."
    Write-Info 'This is the same key used by gpts (Codex). One key covers both tools.'
    Write-Warn 'The user environment variable is readable by programs running as this Windows user.'
    Show-RestartWarning -Context 'API key'
}

function Show-Status {
    $text = Get-ConfigText
    $default = Get-CurrentDefault $text
    $userKeySet = -not [string]::IsNullOrWhiteSpace(
        [Environment]::GetEnvironmentVariable($script:KeyName, 'User')
    )
    $processKeySet = -not [string]::IsNullOrWhiteSpace(
        [Environment]::GetEnvironmentVariable($script:KeyName, 'Process')
    )
    $companyBlock = [regex]::IsMatch(
        $text,
        ('(?m)^\s*\[model\.' + [regex]::Escape($script:CompanyModelKey) + '\]\s*(?:#.*)?$')
    )
    $running = Get-RunningGrokProcesses
    $modeLabel = if ($default -eq $script:CompanyModelKey) { 'company' } else { 'official' }

    Write-Host ''
    Write-Host '===== Grok provider status ====='
    Write-Host "Tool version     : $($script:ToolVersion)"
    Write-Host "Config           : $($script:ConfigPath)"
    Write-Host "Default model    : $default ($modeLabel)"
    Write-Host "Company config   : $(if ($companyBlock) { 'installed' } else { 'not installed' })"
    Write-Host "API key (User)   : $(if ($userKeySet) { 'set' } else { 'not set' })"
    Write-Host "API key (Process): $(if ($processKeySet) { 'set' } else { 'not set' })"
    Write-Host "Gateway          : $($script:CompanyBaseUrl)"
    Write-Host "Backups          : $((Get-BackupFiles).Count) / $BackupLimit retained"
    Write-Host "Running app      : $(if ($running.Count -gt 0) { 'yes' } else { 'no' })"
    Write-Host ''

    if ($default -eq $script:CompanyModelKey -and -not $userKeySet) {
        Write-Warn "Company model is selected, but $($script:KeyName) is missing."
    }
    if ($running.Count -gt 0 -and $default -eq $script:CompanyModelKey) {
        Write-Warn 'Grok is still running — quit fully and restart or changes may not appear.'
    }
}

function Test-CompanyConnection {
    $key = [Environment]::GetEnvironmentVariable($script:KeyName, 'User')
    if ([string]::IsNullOrWhiteSpace($key)) {
        $key = [Environment]::GetEnvironmentVariable($script:KeyName, 'Process')
    }
    if ([string]::IsNullOrWhiteSpace($key)) {
        throw 'SHU_API_KEY is not set. Run: groks env   (or: .\groks.ps1 env)'
    }
    $uri = $script:CompanyBaseUrl.TrimEnd('/') + '/models'
    Write-Info "Testing company gateway: $uri"
    try {
        $response = Invoke-WebRequest -Uri $uri -Method Get -Headers @{
            Authorization = "Bearer $key"
            Accept = 'application/json'
        } -TimeoutSec $TimeoutSec -UseBasicParsing
        Write-Ok "Company gateway is reachable and accepted the API key (HTTP $($response.StatusCode))."
    }
    catch {
        $statusCode = $null
        if ($_.Exception.Response -and $_.Exception.Response.StatusCode) {
            $statusCode = [int]$_.Exception.Response.StatusCode
        }
        if ($statusCode -eq 401 -or $statusCode -eq 403) {
            throw "Company gateway rejected the API key (HTTP $statusCode)."
        }
        if ($statusCode) { throw "Company gateway test failed (HTTP $statusCode)." }
        throw "Company gateway test failed: $($_.Exception.Message)"
    }
}

function Ensure-GrokHomeOnUserPath {
    Ensure-GrokHome
    $homeFull = [System.IO.Path]::GetFullPath($GrokHome).TrimEnd('\')
    $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
    if ($null -eq $userPath) { $userPath = '' }

    if (-not (Test-PathListContains $userPath $homeFull)) {
        $newPath = if ($userPath.Trim().TrimEnd(';')) {
            "$($userPath.Trim().TrimEnd(';'));$homeFull"
        }
        else {
            $homeFull
        }
        [Environment]::SetEnvironmentVariable('Path', $newPath, 'User')
        Send-EnvironmentChange
        Write-Ok "Added to user PATH: $homeFull"
    }
    else {
        Write-Info "User PATH already contains: $homeFull"
    }

    if (-not (Test-PathListContains $env:Path $homeFull)) {
        $env:Path = if ($env:Path -and $env:Path.TrimEnd(';')) {
            "$($env:Path.TrimEnd(';'));$homeFull"
        }
        else {
            $homeFull
        }
    }
}

function New-GroksWrapper([string]$WrapperPath) {
    $content = @"
@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0groks.ps1" %*
"@
    [System.IO.File]::WriteAllText($WrapperPath, $content, [System.Text.Encoding]::ASCII)
}

function Do-Install {
    $sourcePath = Get-ScriptSourcePath
    if ([string]::IsNullOrWhiteSpace($sourcePath)) {
        throw 'Cannot determine my own path. Run the script directly from a file.'
    }

    if (Clear-MarkOfTheWeb $sourcePath) {
        Write-Ok "Removed download block (Mark of the Web) from: $sourcePath"
    }

    $leaf = [System.IO.Path]::GetFileName($sourcePath)
    if ($leaf -match '\.ps1\.(txt|download|tmp)$' -or ($leaf -match '\.txt$' -and $leaf -notmatch '\.ps1$')) {
        Write-Warn "This file looks renamed by a chat/download app: $leaf"
        Write-Warn 'Rename it to groks.ps1, then run install again.'
    }

    $targetPath = Join-Path $GrokHome 'groks.ps1'
    $wrapperPath = Join-Path $GrokHome 'groks.cmd'

    if (Test-Path -LiteralPath $targetPath) {
        $targetResolved = Resolve-Path -LiteralPath $targetPath -ErrorAction SilentlyContinue
        $sourceResolved = Resolve-Path -LiteralPath $sourcePath -ErrorAction SilentlyContinue
        if ($targetResolved -and $sourceResolved -and $targetResolved.Path -eq $sourceResolved.Path) {
            Write-Info "Already installed at $targetPath."
            New-GroksWrapper $wrapperPath
            if (Clear-MarkOfTheWeb $targetPath) {
                Write-Ok "Removed download block from installed script: $targetPath"
            }
            Ensure-GrokHomeOnUserPath
            Write-Warn 'Already open terminals may need to be reopened before groks is found.'
            Write-Info 'Next: groks env  ->  groks test  ->  groks use company  -> quit Grok fully'
            return
        }
    }

    Ensure-GrokHome
    Copy-Item -LiteralPath $sourcePath -Destination $targetPath -Force
    if (Clear-MarkOfTheWeb $targetPath) {
        Write-Ok "Removed download block from installed script: $targetPath"
    }

    New-GroksWrapper $wrapperPath
    Ensure-GrokHomeOnUserPath

    Write-Ok "Installed: $targetPath"
    Write-Ok "Wrapper:   $wrapperPath"
    Write-Warn 'Already open terminals may need to be reopened before groks is found.'
    Write-Info 'In this shell you can run: groks help'
    Write-Info 'Next: groks env  ->  groks test  ->  groks use company  -> quit Grok fully'
}

function Do-Diagnose {
    $sourcePath = Get-ScriptSourcePath
    $installedScript = Join-Path $GrokHome 'groks.ps1'
    $wrapperPath = Join-Path $GrokHome 'groks.cmd'
    $homeFull = try { [System.IO.Path]::GetFullPath($GrokHome).TrimEnd('\') } catch { $GrokHome }

    Write-Host ''
    Write-Host '===== groks.ps1 diagnostic ====='
    Write-Host "Tool version    : $($script:ToolVersion)"
    Write-Host "Script path     : $sourcePath"
    Write-Host "GrokHome        : $GrokHome"
    Write-Host "Config path     : $script:ConfigPath"
    Write-Host "Config exists   : $(Test-Path -LiteralPath $script:ConfigPath)"
    Write-Host "GrokHome exists : $(Test-Path -LiteralPath $GrokHome -PathType Container)"

    Write-Host ''
    Write-Host '--- Download / Mark of the Web ---'
    foreach ($p in @($sourcePath, $installedScript)) {
        if ([string]::IsNullOrWhiteSpace($p)) { continue }
        if (-not (Test-Path -LiteralPath $p -PathType Leaf)) {
            Write-Host "  $p : [missing]"
            continue
        }
        $blocked = Test-MarkOfTheWeb $p
        Write-Host "  $p : $(if ($blocked) { '[BLOCKED]' } else { '[not blocked]' })"
    }

    if (Test-Path -LiteralPath $GrokHome -PathType Container) {
        $testFile = Join-Path $GrokHome '.write-test.tmp'
        try {
            [System.IO.File]::WriteAllText($testFile, 'test', [System.Text.Encoding]::ASCII)
            Remove-Item -LiteralPath $testFile -Force
            Write-Host 'Write test      : OK'
        }
        catch {
            Write-Warn 'Write test      : FAILED'
        }
    }
    else {
        Write-Host 'Write test      : (GrokHome missing; install will create it)'
    }

    $running = Get-RunningGrokProcesses
    Write-Host ''
    Write-Host '--- Running Grok ---'
    if ($running.Count -eq 0) {
        Write-Host '  (none)'
    }
    else {
        foreach ($proc in $running) {
            Write-Host "  $($proc.ProcessName) PID=$($proc.Id) StartTime=$($proc.StartTime)"
        }
        Write-Warn 'Quit these fully after config/key changes.'
    }

    Write-Host ''
    Write-Host '--- Config locations ---'
    foreach ($ac in @(
            @{ Name = 'GrokHome'; Path = $script:ConfigPath },
            @{ Name = 'User .grok'; Path = "$env:USERPROFILE\.grok\config.toml" }
        )) {
        $exists = Test-Path -LiteralPath $ac.Path -PathType Leaf
        Write-Host "  $($ac.Name): $($ac.Path) $(if ($exists) { '[EXISTS]' } else { '[not found]' })"
        if ($exists) {
            $content = [System.IO.File]::ReadAllText($ac.Path)
            $def = if ($content -match '(?m)^\s*default\s*=\s*"([^"]+)"') { $Matches[1] } else { '(not found in first match)' }
            $hasShu = [regex]::IsMatch($content, '(?m)^\s*\[model\.shu\]\s*(?:#.*)?$')
            Write-Host "    -> default (first match) = $def"
            Write-Host "    -> [model.shu] = $(if ($hasShu) { 'present' } else { 'absent' })"
        }
    }

    $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
    Write-Host ''
    Write-Host '--- Environment ---'
    Write-Host "  GROK_HOME               : $(if ($env:GROK_HOME) { $env:GROK_HOME } else { '(not set)' })"
    Write-Host "  SHU_API_KEY (User)      : $(if ([Environment]::GetEnvironmentVariable('SHU_API_KEY', 'User')) { 'set' } else { 'not set' })"
    Write-Host "  User PATH has GrokHome  : $(if (Test-PathListContains $userPath $homeFull) { 'yes' } else { 'no' })"
    Write-Host "  groks.cmd               : $(if (Test-Path -LiteralPath $wrapperPath) { $wrapperPath } else { '(missing — run install if you want PATH)' })"
    Write-Host "  ExecutionPolicy         : $(Get-ExecutionPolicy)"
    Write-Host ''
    Write-Host 'If disk looks correct but Grok does not: full quit + restart, then groks test.'
    Write-Host ''
}

function Manage-Backups {
    switch (([string]$Value).ToLowerInvariant()) {
        'list' {
            $files = Get-BackupFiles
            if ($files.Count -eq 0) { Write-Host 'No backups found.'; return }
            $files | Select-Object Name, Length, LastWriteTime | Format-Table -AutoSize
        }
        'clear' {
            $ok = $Force
            if (-not $ok) {
                $answer = Read-Host 'Delete all groks configuration backups? Type DELETE to confirm'
                $ok = $answer -ceq 'DELETE'
            }
            if (-not $ok) { Write-Warn 'Backup deletion cancelled.'; return }
            Invoke-WithConfigLock {
                $files = Get-BackupFiles
                foreach ($file in $files) { Remove-BackupFile $file }
                Write-Ok "Removed $($files.Count) backup(s)."
            }
        }
        'restore' {
            Invoke-WithConfigLock {
                $files = Get-BackupFiles
                if ($files.Count -eq 0) { throw 'No configuration backup is available to restore.' }
                $source = $files[0]
                $text = [System.IO.File]::ReadAllText($source.FullName)
                Assert-ConfigStructure $text
                $backup = Write-ConfigAtomic $text
                Write-Ok "Restored: $($source.FullName)"
                if ($backup) { Write-Info "Previous current config backed up as: $backup" }
            }
            Show-RestartWarning
        }
        default { throw 'Usage: groks backup list|restore|clear [-Force]' }
    }
}

function Show-Help {
    Write-Host @"

================================================================
  groks.ps1  v$($script:ToolVersion)  — 公司 Grok Build 网关切换
================================================================

【不要双击运行本脚本】请用记事本打开阅读说明，或在文件夹里开终端执行。

打开终端（在脚本所在文件夹）:
  资源管理器地址栏输入 powershell 回车
  或地址栏输入 cmd 回车
  或 Shift+右键 → 在此处打开 PowerShell / 终端

可选 install（装到 %USERPROFILE%\.grok 并加 PATH）:
  powershell -ExecutionPolicy Bypass -File .\groks.ps1 install

  若被拦截可先:
  Unblock-File .\groks.ps1

不 install 也可以直接用仓库里的脚本:
  powershell -ExecutionPolicy Bypass -File .\groks.ps1 status
  powershell -ExecutionPolicy Bypass -File .\groks.ps1 env
  powershell -ExecutionPolicy Bypass -File .\groks.ps1 use company

推荐顺序:
  groks env              输入 SHU API Key（隐藏输入；与 gpts 共用）
  groks test             测网关
  groks use company      切公司网关
  然后彻底退出 Grok 再打开

其它命令:
  groks use official     切回官方 grok-4.5（grok login / XAI_API_KEY）
  groks status           状态
  groks diagnose         排查（下载封锁 / 路径 / 进程）
  groks env clear        删除 Key
  groks backup list|restore|clear

company 模式写入 %USERPROFILE%\.grok\config.toml:
  [models]
  default = "shu"

  [model.shu]
  model = "grok-4.5"
  base_url = "https://api.shu.cool/v1"
  name = "shu company"
  env_key = "SHU_API_KEY"
  api_backend = "responses"

改完没生效:
  1) 彻底退出 Grok 再开
  2) groks status / groks diagnose
  3) 看 config.toml 是否 default = "shu"

说明:
  - Grok Build 支持 Windows：官方可用 irm https://x.ai/cli/install.ps1 | iex
  - 配置目录：%USERPROFILE%\.grok\config.toml
  - 不需要管理员
  - 配置有备份与原子写入；进程不会热加载，必须重启
  - 完整说明也写在本 .ps1 文件最顶部（可用记事本打开）

"@
}

switch ($Command.ToLowerInvariant()) {
    'env' { Set-CompanyKey }
    'test' { Test-CompanyConnection }
    'backup' { Manage-Backups }
    'install' { Do-Install }
    'diagnose' { Do-Diagnose }
    'use' {
        switch (([string]$Value).ToLowerInvariant()) {
            'company' {
                $userKey = [Environment]::GetEnvironmentVariable($script:KeyName, 'User')
                $procKey = [Environment]::GetEnvironmentVariable($script:KeyName, 'Process')
                if ([string]::IsNullOrWhiteSpace($userKey) -and [string]::IsNullOrWhiteSpace($procKey)) {
                    throw 'SHU_API_KEY is not set. Run: groks env'
                }
                Set-ProviderMode 'company'
                Write-Ok "Grok is configured to use the company gateway ($($script:CompanyModelKey) -> $($script:CompanyModelId))."
            }
            'official' {
                Set-ProviderMode 'official'
                Write-Ok "Grok is configured to use official SpaceXAI models ($($script:OfficialModel))."
                Write-Info 'Sign in with: grok login   (or set XAI_API_KEY).'
            }
            default { throw 'Usage: groks use official|company' }
        }
        Show-RestartWarning
        Show-Status
    }
    'status' { Show-Status }
    'help' { Show-Help }
}
