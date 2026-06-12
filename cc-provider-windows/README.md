# Claude Provider Switch

Windows single-folder setup for switching Claude Code provider settings.

## Files

```text
provider-switch/
  cc-provider.cmd
  statusline.ps1
  common.json
  providers/
    deepseek.json
    deepseek_other.json
    kimi.json
```

`cc-provider.cmd` is the command entrypoint. It reads config files from this same directory and writes the merged result to:

```text
%USERPROFILE%\.claude\settings.json
```

`statusline.ps1` is used by the `statusLine.command` value in `common.json`.

## Install On Windows

1. Copy this folder to:

```text
%USERPROFILE%\.claude\provider-switch
```

2. Add this folder to your user `PATH` so `cc-provider` works from any terminal.

   **Recommended (PowerShell, idempotent):** open PowerShell and paste:

   ```powershell
   $dir = Join-Path $env:USERPROFILE '.claude\provider-switch'
   $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
   $entries = @($userPath -split ';' | Where-Object { $_ })
   if ($entries -notcontains $dir) {
     [Environment]::SetEnvironmentVariable('Path', (($entries + $dir) -join ';'), 'User')
     Write-Host "Added to user PATH: $dir"
   } else {
     Write-Host "Already in user PATH: $dir"
   }
   ```

   Then **close and reopen** terminals (and IDE terminals) so they pick up the new PATH.

   **GUI:** Win+R → `SystemPropertiesAdvanced` → Environment Variables → under your user variables, edit `Path` → New → paste `%USERPROFILE%\.claude\provider-switch` → OK.

   Avoid `setx` for PATH unless you know what you are doing; it can truncate very long PATH strings.

3. Open a new terminal and verify:

```powershell
where cc-provider
cc-provider --list
```

`where cc-provider` should point to:

```text
%USERPROFILE%\.claude\provider-switch\cc-provider.cmd
```

## Usage

List available providers:

```powershell
cc-provider --list
```

Switch to a provider:

```powershell
cc-provider kimi
cc-provider deepseek
cc-provider deepseek_other
```

Switch back to official settings:

```powershell
cc-provider official
```

Show help:

```powershell
cc-provider --help
```

## How It Works

`common.json` contains shared Claude Code settings.

Each file in `providers/*.json` contains provider-specific overrides. When switching providers, `cc-provider.cmd` deep-merges:

```text
common.json + providers/<name>.json
```

Then it writes the result to:

```text
%USERPROFILE%\.claude\settings.json
```

Before writing, it creates a timestamped backup of the previous `settings.json` and keeps only the newest backup.

`official` is special: it uses `common.json` only and removes third-party provider environment keys.

## Claude Code statusLine on Windows

If status line does not show, check `statusLine.command` in `common.json` / `settings.json`. On Windows, Claude Code may run the command through **Git Bash** when Git is installed; `%USERPROFILE%` might not expand there. Prefer an absolute path with forward slashes, for example:

`powershell.exe -NoProfile -ExecutionPolicy Bypass -File C:/Users/<you>/.claude/provider-switch/statusline.ps1`

Replace `<you>` with your Windows username. Adjust the path if you did not install under `%USERPROFILE%\.claude\provider-switch`.

## Sharing Notes

Provider files may contain API keys. Before sharing this folder with coworkers, replace tokens in `providers/*.json` with their own values or placeholders.

If the folder is not installed at `%USERPROFILE%\.claude\provider-switch`, update `common.json` so `statusLine.command` points to the actual `statusline.ps1` path.
