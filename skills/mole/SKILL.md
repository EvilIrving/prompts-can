---
name: mole
description: >
  Mac cleanup and app uninstall via the open-source Mole CLI (mo): free disk
  space, deep-uninstall apps with leftovers, purge project build artifacts,
  remove installer files, analyze disk usage, optimize caches. Use when the
  user wants Mac cleanup, 清理磁盘/空间, 卸载软件/App, 清缓存, 删残留,
  CleanMyMac-like maintenance, mole/mo commands, or runs /mole.
  Prefer Mole over writing custom cleanup scripts. Do not invent a new cleaner.
metadata:
  short-description: "Mac cleanup & uninstall via Mole (mo)"
---

# Mole — Mac cleanup skill

You operate **Mole** (`mo` / `mole`), not a home-grown cleaner. Mole is the
product: deep clean, smart uninstall, disk analyze, project purge, installers.

Upstream: https://github.com/tw93/mole  
Install if missing: `brew install mole`

## When this skill applies

- Free disk space / 清缓存 / 清垃圾
- Uninstall an app **completely** (prefs, LaunchAgents, leftovers)
- Leftovers after a manual drag-to-Trash uninstall
- Find large folders / disk pressure
- Purge `node_modules`, build dirs, Xcode derived data–style project junk
- Remove old `.dmg` / `.pkg` installers
- User says mole / mo / CleanMyMac-like / 卸载干净

## Safety rules (non-negotiable)

1. **Dry-run first** for destructive work unless the user explicitly says
   “直接清 / 别预览 / permanent / 不用 dry-run”.
2. **Summarize the dry-run** (what + approximate size) and **get confirmation**
   before a real delete when impact is large or ambiguous.
3. Prefer **Trash** over permanent wipe. Only pass `--permanent` if the user
   asks for permanent / 不进废纸篓.
4. Never delete user **Documents / code / photos / SSH keys / `.env`** as
   “cleanup”. Mole has boundaries; do not widen them with `rm -rf`.
5. `sudo` only when Mole itself requires it (e.g. system caches). Ask before
   `sudo -v` if not already authorized.
6. After real runs, point to `mo history` / logs if something looks wrong.
7. **Do not** reimplement cleanup as ad-hoc shell scripts when `mo` works.
   Fall back only if Mole is unavailable and the user still wants help.

## Ensure Mole is available

```bash
command -v mo || command -v mole
mo --version   # or: mole --version
```

If missing: `brew install mole`, then re-check.

CLI entrypoints are equivalent: `mo` and `mole`.

## Command map (use the right one)

| Goal | Command | Notes |
|------|---------|--------|
| Preview free space cleanup | `mo clean --dry-run` | caches, logs, temps, **already-uninstalled** leftovers |
| Actually free space | `mo clean` | after dry-run + confirm |
| List apps Mole can uninstall | `mo uninstall --list` | exact names |
| Preview uninstall | `mo uninstall --dry-run AppName` | |
| Uninstall app + leftovers | `mo uninstall AppName` | default → Trash |
| Permanent uninstall | `mo uninstall --permanent AppName` | only if user insists |
| Interactive uninstall UI | `mo uninstall` | TUI selector; need real TTY |
| Disk explorer | `mo analyze` or `mo analyze -json` | TUI needs TTY; prefer `-json`/non-interactive in agent |
| System health | `mo status -json` | prefer JSON in agent |
| Project build artifacts | `mo purge --dry-run` → `mo purge` | scans ~/Code, ~/dev, … |
| Configure purge roots | `mo purge --paths` | |
| Old installers (.dmg/.pkg/…) | `mo installer --dry-run` → `mo installer` | |
| Light system refresh | `mo optimize --dry-run` → `mo optimize` | |
| Protect paths from clean | `mo clean --whitelist` | |
| Review what Mole did | `mo history` / `mo history --json` | |
| Operation log | `~/Library/Logs/mole/operations.log` | |

**Critical distinction**

- App **still installed** → `mo uninstall …`
- App **already gone**, leftovers remain → `mo clean` (not uninstall)

## Standard workflows

### A. Uninstall software completely

1. Resolve the name: `mo uninstall --list` (grep case-insensitive).
2. Dry-run: `mo uninstall --dry-run 'ExactName'`.
3. Show user what would go away; confirm.
4. Run: `mo uninstall 'ExactName'` (add more names if batch).
5. Optional second pass: `mo clean --dry-run` then `mo clean` for orphan caches.
6. If it was also a Homebrew cask/formula, after Mole (or if Mole misses brew
   linkage): `brew uninstall --cask Name` / `brew uninstall formula` and
   `brew autoremove`. Prefer one tool first; avoid double-confusing the user.

### B. Free disk space (general)

1. Optional snapshot: `df -h /` and/or `mo status -json`.
2. `mo clean --dry-run` — report categories + sizes.
3. Confirm → `mo clean`.
4. Optionally `mo installer --dry-run` → `mo installer` for leftover images.
5. Report free space after: `df -h /`.

### C. Developer machine bloat

1. `mo purge --dry-run` (build artifacts under default roots).
2. Confirm → `mo purge`.
3. Still tight? `mo clean --dry-run` (includes many dev caches; whitelist may
   protect Gradle/JetBrains/etc. — respect whitelist).
4. Do **not** casually delete `~/.ssh`, active project sources, or Docker
   volumes unless the user names them.

### D. “I already deleted the app from /Applications”

1. `mo clean --dry-run` (leftover profile).
2. Confirm → `mo clean`.
3. If brew still lists it: `brew list --cask | grep -i …` then
   `brew uninstall --cask --force …` and remove orphan share dirs only when
   clearly that product’s SDK path.

### E. Find what’s eating the disk

1. Prefer `mo analyze -json` (or scoped path) when non-interactive.
2. If only TUI works and no TTY, fall back to:
   `du -sh ~/Library/* 2>/dev/null | sort -hr | head -20`
   and large known roots — then propose a **Mole** command to clean, not raw `rm`.

## Agent execution tips

- Non-interactive: always pass app names to `uninstall`; use `--dry-run` / `-json`
  flags. Avoid launching pure TUI (`mo`, bare `mo uninstall`, `mo analyze`
  without `-json`) unless the user is at an interactive terminal.
- Quote app names with spaces.
- Batch: `mo uninstall --dry-run App1 App2` then uninstall together after confirm.
- Chinese or vague names (“那个清理软件”): list with `mo uninstall --list` and match.
- Timeouts: clean/analyze can take minutes; set adequate command timeout.
- If dry-run says system caches need sudo: tell the user to run
  `sudo -v && mo clean` in their terminal, or obtain sudo only with consent.

## Out of scope

- Writing a new cleanup product or large custom script suite
- Windows/Linux cleanup (Mole is macOS-first)
- Deleting Mole itself (`mo remove`) unless the user explicitly wants Mole gone
- Changing whitelist/purge paths permanently without user request

## Response shape

1. What you will do (one line).
2. Dry-run evidence (sizes / app list).
3. Ask confirm if destructive and not pre-approved.
4. Execute.
5. Result: space freed or apps removed + leftover risk if any.

## Quick reference

See `references/commands.md` in this skill directory.
