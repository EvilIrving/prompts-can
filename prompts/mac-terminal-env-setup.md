# 个人 Mac 终端环境参考（给 AI：按此栈在目标机安装配置）

> 用途：在 Mac mini 等新机器上，把本说明丢给 AI，让它**按这套选型与习惯**安装、配置终端环境。
> 两种用法（同一份文档）：
> - **自己的新机（如 Mac mini）→ 全量复刻**：配置内容已脱敏内嵌，直接写入，让终端和开发工具链与源机一致、一样好用。
> - **公共/公司机 → 对齐习惯**：不强行覆盖已有配置；有则对齐习惯，无则安装并接入。
>
> 不是 dotfiles 拷贝清单；写入任何已有文件前先备份。不要写入 API Key、私人邮箱、个人项目 ID。
> 来源机：Apple Silicon MacBook Pro，日常 shell 为 zsh，终端为 cmux（内嵌 Ghostty）。

---

## 你（AI）该怎么做

1. **先侦察，再动手**：`sw_vers && uname -m && whoami && echo $SHELL`；确认是否已有 Homebrew、`~/.zshrc`、终端 App。
2. 芯片架构决定前缀：**arm64 → `/opt/homebrew`**；Intel → `/usr/local`。源机用户名 `actor`，本机若是别的用户名，路径里 `/Users/actor` 一律换成本机用户名（配置里已尽量用 `$HOME`）。
3. 对照下面清单：**缺的才装，已有的不要重装、不要乱改**；写文件前先 `cp -a` 备份。
4. 凡是 `{{...}}` 占位符：**保留占位符不要猜**，最后列一张「待我填写清单」。
5. 装完**逐项跑验证清单**，输出打勾结果。

---

## 源机指纹（用于对照）

| 项 | 值 |
|----|----|
| 系统 | macOS（Apple Silicon / arm64） |
| Shell | zsh 5.9，默认交互 shell |
| 框架 | Oh My Zsh，主题 `ys`，插件 `git` + `zsh-autosuggestions` |
| 终端 App | cmux（内嵌 Ghostty）；配置走 Ghostty config 文件 |
| 终端外观 | Catppuccin Latte（浅）/ Mocha（深），跟随系统；Menlo 14；Option-as-Alt；不透明背景 |
| CLI 栈 | fzf / fd / zoxide / eza / bat / ripgrep / zsh-syntax-highlighting |
| 开发工具链 | fnm / pnpm / bun / deno / go / gh / uv / pipx / ffmpeg / yt-dlp / git-lfs / python@3.14 |
| 刻意不用 | atuin、starship、powerlevel10k、Nerd Font（以后想加图标再上） |

---

## 我们用了什么（软件与工具栈）

### 终端 App

| 东西 | 说明 |
|------|------|
| **cmux** | 主力终端（`/Applications/cmux.app`）。内嵌 Ghostty，不是音乐播放器 cmus。 |
| **Ghostty** | 由 cmux 嵌入使用；外观配置走 Ghostty 配置文件。目标机若不能装 cmux，用独立 Ghostty 或 iTerm2 也可，外观原则相同。 |

### Shell 与框架

| 东西 | 说明 |
|------|------|
| **zsh** | 默认交互 shell（`/bin/zsh`） |
| **Oh My Zsh** | 框架；主题 **`ys`** |
| **插件 `git`** | OMZ 自带 |
| **插件 `zsh-autosuggestions`** | 装在 OMZ custom plugins；灰色命令建议 |
| **zsh-syntax-highlighting** | **brew 安装**，在 `~/.zshrc` **最后** source（不要当 OMZ 插件乱插顺序） |

### CLI 提效（轻量、按需运行，不装 atuin）

| 工具 | 用途 | 我们怎么用 |
|------|------|------------|
| **fzf** | 模糊查找 | `Ctrl-R` 历史、`Ctrl-T` 文件、`Alt/Option-C` 进目录；`source <(fzf --zsh)` |
| **fd** | 更快找文件 | 作为 fzf 的 `FZF_DEFAULT_COMMAND` / `CTRL_T` / `ALT_C` 后端 |
| **zoxide** | 智能跳目录 | `z 关键词`、`zi`；`eval "$(zoxide init zsh)"` |
| **eza** | 现代 ls | alias：`ls` / `ll` / `la` / `lt`（带 git、目录优先、树） |
| **bat** | 现代 cat | alias：`cat='bat -pp'`（要分页时直接用 `bat`） |
| **ripgrep (rg)** | 搜代码 | 日常用，不必塞进 zshrc |
| **tree** | 目录树 | 有装，可选 |

刻意**不用**：atuin（重 history）、starship / powerlevel10k（主题已用 OMZ `ys`）。

### 开发相关（终端 PATH 里常有的）

| 东西 | 说明 |
|------|------|
| **Homebrew** | 包管理；Apple Silicon 前缀 `/opt/homebrew`，登录时在 `~/.zprofile` 里 `brew shellenv` |
| **fnm** | Node 版本管理；`eval "$(fnm env)"`；不装 brew node |
| **pnpm** | 官方独立安装器，`PNPM_HOME="$HOME/Library/pnpm"` 已入 PATH |
| **bun** | 官方安装器 `~/.bun`；非终端核心，按需 |
| **deno / go / gh / uv / pipx** | JS/TS 运行时、Go、GitHub CLI、Python 包管理、Python CLI 隔离安装 |
| **ffmpeg / yt-dlp** | 音视频处理与下载（mediabrief 等媒体项目依赖） |
| **git**（brew）+ git-lfs + git-filter-repo | 比系统 git 新；可选 alias 如漂亮的 `git lg` |
| **tmux** | 有装，裸用（无 `~/.tmux.conf`） |
| **Rust/cargo** | `~/.zshenv` 会 source cargo env；目标机有 Rust 再加 |
| **python@3.14** | brew Python |

### 语言与环境变量习惯

- `LANG` / `LC_ALL` = `en_US.UTF-8`
- 代理：**不**在 shell 里写死 `http_proxy`；交给系统代理 App 开关；只保留 `NO_PROXY=localhost,127.0.0.1,::1`
- Homebrew：`HOMEBREW_NO_AUTO_UPDATE=1`（减少打扰）
- 国内镜像：brew 镜像环境变量**默认注释掉**，网络差再开；npm 用 `~/.npmrc` 的 npmmirror 源

---

## 安装软件（缺的才装，已有的不要重装）

> 原则：只装 **CLI / 开发工具**；GUI 聊天、音乐等软件（微信、网易云…）**不在本任务范围**。
> 安装方式与源机实际一致：源机用 brew 的走 brew，源机用官方脚本的走官方脚本。

### 0) Homebrew（若没有）

```sh
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

### 1) 终端核心 —— 体验必备（brew）

```sh
brew install fzf zoxide fd ripgrep bat eza tmux git zsh-syntax-highlighting tree
```

### 2) 开发工具链 —— 这台机器实际在用（brew，建议必备）

```sh
brew install fnm deno go gh uv pipx ffmpeg yt-dlp git-lfs git-filter-repo python@3.14
```

| 工具 | 用途 |
|------|------|
| fnm | Node 版本管理（源机默认 v24 LTS） |
| deno | JS/TS 运行时 |
| go | Go 工具链 |
| gh | GitHub CLI（新机需 `gh auth login` 重新登录） |
| uv | Python 包管理与运行时（快） |
| pipx | 隔离安装 Python CLI（装后跑 `pipx ensurepath`） |
| ffmpeg | 音视频处理（mediabrief 等项目依赖） |
| yt-dlp | 视频下载（30+ 平台） |
| git-lfs / git-filter-repo | Git 大文件 / 仓库历史维护 |
| python@3.14 | 源机当前的 brew Python |

### 3) 非 brew 安装（安装方式与源机一致）

```sh
# Oh My Zsh
sh -c "$(curl -fsSL https://raw.githubusercontent.com/ohmyzsh/ohmyzsh/master/tools/install.sh)"

# zsh-autosuggestions 插件（装到 OMZ custom plugins）
git clone https://github.com/zsh-users/zsh-autosuggestions ${ZSH_CUSTOM:-$HOME/.oh-my-zsh/custom}/plugins/zsh-autosuggestions

# pnpm —— 官方独立安装器，装到 ~/Library/pnpm（与源机 PNPM_HOME 一致）
curl -fsSL https://get.pnpm.io/install.sh | sh -
#   （备选：fnm 装好 node 后 npm i -g pnpm；
#    装完若 zshrc 出现重复的 PNPM_HOME 行，保留一份即可）

# bun —— 官方安装器，装到 ~/.bun
curl -fsSL https://bun.sh/install | bash

# Node 运行时（fnm 管版本，不装 brew node）
fnm install --lts   # 源机默认 v24 系列

# Rust/cargo（可选；不装就注释掉 ~/.zshenv 里的 cargo 行）
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# cmux 终端（官网/App Store）；装不了就用独立 Ghostty，配置相同
```

### 4) 按需 —— 对应工作再装（源机有，但不属于「终端好用」核心）

| 工具 | 什么时候装 |
|------|-----------|
| watchman | 做 React Native / Metro 时 |
| supabase | 用 Supabase 后端项目时 |
| miniforge（cask） | 需要 conda 全家桶时（重；日常 Python 用 uv/pipx） |
| cocoapods / swiftlint | 做 iOS 工程时 |
| swiftenv | 多版本 Swift 切换（非 brew，官方脚本装） |
| mole | Mac 清理工具 |

### 5) 明确不装（或按需再装，别塞进「通用终端」）

| 东西 | 原因 |
|------|------|
| **GUI 软件**（微信、网易云、Office 等） | 不在本任务范围，需要时自己装 |
| **`brew install node`** | 已有 **fnm** 管 Node，双轨易冲突抢 PATH |
| **atuin / starship / powerlevel10k** | 源机刻意不用 |
| **Nerd Font** | 先不装；要图标时再换，Ghostty 配置里留了注释 |
| **whatcable / whatcable-cli** | USB-C 线材检测玩具 |
| **localsend** | 传文件工具，按需 |
| **ios-webkit-debug-proxy** | iOS Web 调试专用 |
| **bazelisk / nasm / gcc / clang-format / zlib / pkgconf** | 编译/特定项目向，用到再装（macOS 日常用 Xcode CLT 的 clang 即可） |

---

## 写入配置文件（全量复刻用；内容已脱敏内嵌）

> 目标文件已存在就 `cp -a 文件 文件.bak.$(date +%s)` 再写入。标 `{{...}}` 的保留占位符，不要猜。

### 1) `~/.zshenv`（几乎最先读；源机只有一行）

```sh
# Rust 工具链（无 Rust 则整行注释）
[[ -f "$HOME/.cargo/env" ]] && . "$HOME/.cargo/env"
```

### 2) `~/.zprofile`（登录 shell；brew / 镜像 / pipx / OrbStack）

```sh
# ------------------------------------------------------------------------------
# Homebrew（Apple Silicon）
# ------------------------------------------------------------------------------
eval "$(/opt/homebrew/bin/brew shellenv)"

# --- 国内镜像（默认关闭；官方源慢/超时/拉 bottle 失败时，取消注释切镜像）---
# export HOMEBREW_PIP_INDEX_URL=https://pypi.tuna.tsinghua.edu.cn/simple
# export HOMEBREW_API_DOMAIN=https://mirrors.tuna.tsinghua.edu.cn/homebrew-bottles/api
# export HOMEBREW_BOTTLE_DOMAIN=https://mirrors.aliyun.com/homebrew/homebrew-bottles

# pipx
export PATH="$PATH:$HOME/.local/bin"

# OrbStack 集成（装了 OrbStack 才有；没有就删）
source ~/.orbstack/shell/init.zsh 2>/dev/null || :
```

### 3) `~/.zshrc`（核心文件，全文如下，**密钥已脱敏**）

```zsh
# ==============================================================================
# Terminal setup notes (share / revisit later)
# ==============================================================================
# Goal: Windows-like "handy terminal" without heavy daemons (no atuin).
# Stack split:
#   shell  → this file (~/.zshrc) + ~/.zprofile (brew shellenv)
#   look   → Ghostty config (cmux embeds Ghostty)
#
# --- Ghostty / cmux appearance ---
# Terminal UI is cmux:  app /Applications/cmux.app ; binary .../Resources/bin/ghostty
# Config files (keep both roughly in sync if you edit by hand):
#   cmux panes (actually used):
#     ~/Library/Application Support/com.cmuxterm.app/config.ghostty
#   Ghostty default path (+edit-config):
#     ~/Library/Application Support/com.mitchellh.ghostty/config.ghostty
# Inside cmux config, lines between "# cmux themes start/end" may be rewritten
# by the app UI — put theme there; put font/padding/keys outside that block.
# Current look: Catppuccin Latte (light) / Mocha (dark), Menlo 14, padding 12x10,
# transparent titlebar, Option-as-Alt, no blur/opacity (GPU-friendly).
# CLI: ghostty +list-themes | +list-fonts | +validate-config
# Reload: Cmd+Shift+, or reopen the terminal surface.
#
# --- Shell ergonomics (brew formulae; idle cost ~0) ---
# Installed: fzf zoxide fd ripgrep bat eza zsh-syntax-highlighting
# Intentionally NOT installed: atuin
# Keybindings after load:
#   Ctrl-R  fzf history     Ctrl-T  fzf files     Alt/Opt-C  fzf cd
#   z <word> / zi           smart directory jump (zoxide)
# Aliases: ls/ll/la/lt → eza ; cat → bat -pp
#
# --- Completions pitfall (Apple Silicon + OMZ) ---
# Brew comps live in /opt/homebrew/share/zsh/site-functions.
# /opt/homebrew is world-writable (777) here → zsh "insecure directory";
# Oh My Zsh compfix would DROP that fpath entry unless:
#   ZSH_DISABLE_COMPFIX=true   # uses compinit -u
# Also typeset -aU fpath to de-dupe when FPATH is exported from brew shellenv.
#
# --- Performance stance ---
# Prefer on-demand CLIs over always-on sync agents.
# syntax-highlighting only runs while typing in that shell tab.
# ==============================================================================

# ------------------------------------------------------------------------------
# Oh My Zsh 配置
# ------------------------------------------------------------------------------
# Homebrew completions (Apple Silicon) — before Oh My Zsh / compinit
if [[ -d /opt/homebrew/share/zsh/site-functions ]]; then
  fpath=(/opt/homebrew/share/zsh/site-functions $fpath)
fi
typeset -aU fpath
ZSH_DISABLE_COMPFIX=true

export ZSH="$HOME/.oh-my-zsh"
ZSH_THEME="ys"
plugins=(git zsh-autosuggestions)

# 加载 Oh My Zsh（必须在主题和插件设置之后）
source $ZSH/oh-my-zsh.sh

# ------------------------------------------------------------------------------
# 环境变量 - 语言和基本设置
# ------------------------------------------------------------------------------
export LANG=en_US.UTF-8
export LC_ALL=en_US.UTF-8

# ------------------------------------------------------------------------------
# PATH 配置（按优先级从高到低排列）
# ------------------------------------------------------------------------------
export PATH="$HOME/.local/bin:$PATH"                            # pipx

# 包管理器（pnpm、fnm）
export PNPM_HOME="$HOME/Library/pnpm"
export PATH="$PNPM_HOME:$PATH"
eval "$(fnm env)"                                               # fnm (Node.js 版本管理)

# ------------------------------------------------------------------------------
# 代理设置（交给系统代理 App 开关，不写死；只保留 NO_PROXY）
# ------------------------------------------------------------------------------
export NO_PROXY="localhost,127.0.0.1,::1"

# ------------------------------------------------------------------------------
# Homebrew 配置
# ------------------------------------------------------------------------------
export HOMEBREW_NO_AUTO_UPDATE=1
export HOMEBREW_DEVELOPER=1
export HOMEBREW_NO_INSTALL_FROM_API=1

# ------------------------------------------------------------------------------
# 其他工具初始化
# ------------------------------------------------------------------------------
if which swiftenv > /dev/null; then
  eval "$(swiftenv init -)"
fi

# 个人 GCP 项目 ID（按需填）
export GOOGLE_CLOUD_PROJECT="{{GOOGLE_CLOUD_PROJECT}}"

# bun completions
[ -s "$HOME/.bun/_bun" ] && source "$HOME/.bun/_bun"
export BUN_INSTALL="$HOME/.bun"
export PATH="$BUN_INSTALL/bin:$PATH"

# ChatGPT / Codex provider switch（依赖 ~/.codex/setup-shu.sh，需用户自行迁移该文件）
alias gpts="$HOME/.codex/setup-shu.sh"
export SHU_API_KEY="{{SHU_API_KEY}}"            # 待我填写（新机请重新申请/轮换）
alias groks="$HOME/.grok/groks.sh"
alias claudes="$HOME/.claude/claudes"
export SHU_GROK_API_KEY="{{SHU_GROK_API_KEY}}"
export SHU_DEEPSEEK_API_KEY="{{SHU_DEEPSEEK_API_KEY}}"

# ------------------------------------------------------------------------------
# CLI ergonomics (lightweight: fzf / zoxide / eza / bat / syntax-highlight)
# No atuin — skip heavy history sync. See header "Terminal setup notes".
# ------------------------------------------------------------------------------
# fzf: Ctrl-R history, Ctrl-T files, Alt-C dirs (on-demand; idle cost ~0)
# Needs macos-option-as-alt=true in Ghostty for Alt-C (Option = Alt).
# FZF_*_COMMAND use fd when present (faster than find).
if command -v fzf >/dev/null; then
  source <(fzf --zsh)
  if command -v fd >/dev/null; then
    export FZF_DEFAULT_COMMAND='fd --type f --hidden --follow --exclude .git 2>/dev/null'
    export FZF_CTRL_T_COMMAND="$FZF_DEFAULT_COMMAND"
    export FZF_ALT_C_COMMAND='fd --type d --hidden --follow --exclude .git 2>/dev/null'
  fi
fi

# zoxide: smart jump — `z foo` / `zi`
if command -v zoxide >/dev/null; then
  eval "$(zoxide init zsh)"
fi

# eza / bat aliases
if command -v eza >/dev/null; then
  alias ls='eza --group-directories-first'
  alias ll='eza -l --group-directories-first --git'
  alias la='eza -la --group-directories-first --git'
  alias lt='eza --tree --level=2'
fi
if command -v bat >/dev/null; then
  alias cat='bat -pp'   # plain + no pager; use `bat` alone for paging
fi

# syntax-highlighting MUST be sourced last (after all widgets/bindings)
if [[ -f /opt/homebrew/share/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh ]]; then
  source /opt/homebrew/share/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh
fi
```

### 4) 终端外观（Ghostty / cmux，两份保持一致）

写入 `~/Library/Application Support/com.mitchellh.ghostty/config.ghostty`：

```ini
# --- Theme (follows macOS light/dark) ---
theme = light:Catppuccin Latte,dark:Catppuccin Mocha

# --- Font (Menlo 自带；以后想上图标再换 Nerd Font) ---
font-family = Menlo
font-size = 14
font-thicken = true

# --- Spacing ---
window-padding-x = 12
window-padding-y = 10
window-padding-balance = true

# --- Cursor / mouse ---
cursor-style = bar
mouse-hide-while-typing = true

# --- Window chrome (macOS) ---
macos-titlebar-style = transparent
window-theme = auto
# Critical for fzf Alt-C / many zsh widgets: Option acts as real Alt
macos-option-as-alt = true

# --- Performance-friendly visuals ---
background-opacity = 1
background-blur = false

# --- Readability / safety ---
minimum-contrast = 1.1
clipboard-paste-protection = true
clipboard-trim-trailing-spaces = true

# --- Integration ---
shell-integration = detect
window-inherit-working-directory = true
link-url = true
scrollbar = system
```

再写入 `~/Library/Application Support/com.cmuxterm.app/config.ghostty`，内容相同，唯一区别：
把 `theme` 行放进下面这对标记之间（cmux 的 UI 只会重写这段，字体/内边距放外面不会被改丢）：

```ini
# cmux themes start
theme = light:Catppuccin Latte,dark:Catppuccin Mocha
# cmux themes end
```

> 只有安装了对应 App 才有这些路径；没装就装，装完再写。写完可 `ghostty +validate-config` 校验（cmux 内嵌二进制的路径不同，找不到就跳过）。

### 5) `~/.gitconfig`

```ini
[user]
	name = {{你的git用户名}}
	email = {{你的git邮箱}}
[alias]
	lg = log --color --graph --pretty=format:'%Cred%h%Creset -%C(yellow)%d%Creset %s %Cgreen(%cr) %C(bold blue)<%an>%Creset' --abbrev-commit --date=relative
[init]
	defaultBranch = main
```

### 6) tmux

源机 tmux 3.6a **裸用**：没有 `~/.tmux.conf`，字体由终端统一渲染（终端字体即 tmux 字体）。
目标机保持同样即可：装好 tmux、能启动就行，**不要**自作主张加 tpm / powerline / Nerd Font。

### 7) `~/.npmrc`（npm 源；源机在用国内镜像，网络顺畅可去掉）

```ini
registry=https://registry.npmmirror.com
```

---

## 我们觉得比较好的配置（习惯与原则）

这些是「好的默认」，目标机应对齐**意图**，不必逐字节复制文件。

1. **终端外观**：主题随系统 `light:Catppuccin Latte,dark:Catppuccin Mocha`；系统自带 **Menlo 14** + `font-thicken`；内边距约 12×10；**`macos-option-as-alt = true`**（否则 fzf 的 Option-C 会打出 `ç`）；背景**不透明、不 blur**（更清晰、更省 GPU）；透明标题栏、`cursor-style = bar`、打字时隐藏鼠标；`minimum-contrast = 1.1`、粘贴保护开着。cmux 的 theme 行放 `# cmux themes start/end` 之间，避免被 UI 改丢。
2. **Oh My Zsh**：主题 `ys`（信息够用、不花哨）；插件从简 `git` + `zsh-autosuggestions`；Apple Silicon 上把 brew 的 `$(brew --prefix)/share/zsh/site-functions` 放进 `fpath`，并 **`ZSH_DISABLE_COMPFIX=true`**（否则目录权限导致补全被 OMZ 丢）；`typeset -aU fpath` 去重。
3. **fzf + fd**：有 fd 就让 fzf 用 fd 扫文件/目录（隐藏文件开、排除 `.git`）；依赖终端 Option=Alt，和终端配置配套。
4. **zoxide**：初始化进 zsh 即可；本地小数据库，无同步、无常驻重服务。
5. **eza / bat 别名**：覆盖 `ls`/`cat` 提升日常手感；需要原生命令时用 `\ls` / `command cat`。
6. **加载顺序（zshrc 里）**：① brew completions / COMPFIX → ② Oh My Zsh（主题+插件）→ ③ locale、PATH（`~/.local/bin`、pnpm、fnm…）→ ④ fzf、zoxide、eza/bat alias → ⑤ **最后** syntax-highlighting。
7. **性能立场**：优先「你敲命令才跑」的 CLI（fzf/fd/rg/bat/eza）；避免一开 shell 就挂重型同步/daemon；语法高亮只在输入时工作，可接受。
8. **明确不纳入「终端好用」核心**：API Key、供应商切换 alias（gpts / groks / claudes）、个人 GCP 项目 ID、私人 git 邮箱与 name、`~/.zsh_history`、整个 `~/.oh-my-zsh` 目录原样拷贝。

---

## 绝不复刻 / 需用户自行迁移的东西

| 类别 | 处理 |
|------|------|
| API 密钥（SHU_API_KEY 等） | **不写入明文**；保留 `{{占位符}}`，我最后自己填；建议新机重新申请/轮换 |
| SSH 私钥 `~/.ssh` | 我自行迁移（AirDrop/scp）；你不要生成、不要猜测 |
| 已登录的 CLI 会话 | `gh auth login`、`gcloud auth`、claude/codex/grok 等在新机**重新登录** |
| 依赖文件 | `~/.codex/setup-shu.sh`、`~/.grok/groks.sh`、`~/.claude/claudes`、`~/.agents/skills` 等个人脚本由我迁移 |
| 数据/缓存 | `~/.zsh_history`、`node_modules`、包缓存、`~/.oh-my-zsh` 全目录（会由安装脚本重建） |
| 机器特定 | hostname、序列号、公司/个人隐私项 |

---

## 验证清单（验收）

| 操作 | 预期 |
|------|------|
| 新开 zsh | 无 compfix 报错、无红色报错 |
| `ll` / `la` | eza 列表，目录优先，带 git 信息 |
| `cat 某文件` | bat 高亮、默认不分页 |
| `Ctrl-R` | fzf 搜历史 |
| `Ctrl-T` | fzf 选文件 |
| `Option-C` | fzf 选目录跳转（**不是输入 ç**） |
| `z 目录片段` | zoxide 跳转 |
| 输入旧命令前缀 | 灰色 autosuggestion，按 `→` 接受 |
| 输错命令 | 语法高亮标红 |
| 系统切深/浅色 | 终端主题 Latte ↔ Mocha 跟随切换 |
| `git lg` | 彩色提交图 |
| `fnm --version` / `pnpm --version` / `bun --version` | 各自可用 |
| `deno --version` / `go version` / `gh --version` | 可用 |
| `uv --version` / `pipx --version` | 可用 |
| `ffmpeg -version` / `yt-dlp --version` / `git lfs version` | 可用 |
| `tmux`（新开会话再退出） | 可启动 |

---

## 交付格式

结束时输出三部分：

1. **安装/写入汇总**：装了什么、跳过了什么（及原因）；
2. **待我填写清单**：所有 `{{占位符}}` 列表；
3. **验证结果**：上面清单逐项 `✅ / ⚠️(原因)`。

---

## 一句话总结

> 在这台 Mac 上把源机的终端环境与开发工具链完整复刻：zsh + Oh My Zsh（ys + git + autosuggestions）+ brew 的 fzf/fd/zoxide/eza/bat/ripgrep/syntax-highlighting/tree + tmux 裸用；开发工具链装齐 fnm/pnpm/bun/deno/go/gh/uv/pipx/ffmpeg/yt-dlp/git-lfs/python；终端用 cmux（或 Ghostty），Catppuccin 亮暗双主题、Menlo 14、Option-as-Alt、不透明背景；Node 走 fnm、包管理 pnpm；写入前备份、密钥一律占位符不写明文；最后逐项验证手感一致。
