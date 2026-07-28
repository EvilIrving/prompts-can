#!/usr/bin/env bash
#Requires: bash 3.2+, curl
#
# =============================================================================
#  groks.sh  —  公司 Grok Build 网关切换（shu）
# =============================================================================
#
# 【本文件即完整说明书】用任意文本编辑器打开即可阅读；不必回仓库、不必搜文档。
#  本脚本可单独拷走使用（微信 / 网盘 / U 盘均可），不依赖仓库里其它文件。
#
# ── 意图 ──────────────────────────────────────────────────────────────────
#  把 Grok Build 的默认模型在「官方 SpaceXAI」与「公司中转 api.shu.cool」之间切换。
#  改写的是本机配置：  ~/.grok/config.toml
#  API Key 环境变量：  SHU_API_KEY（与 Codex 用的 gpts/setup-shu 共用同一 key）
#
#  company 模式写入内容（摘要）：
#    [models]
#    default = "shu"
#
#    [model.shu]
#    model = "grok-4.5"
#    base_url = "https://api.shu.cool/v1"
#    name = "shu company"
#    env_key = "SHU_API_KEY"
#    api_backend = "responses"
#
# ── 依赖 ──────────────────────────────────────────────────────────────────
#  - macOS 或 Linux，bash 3.2+，curl
#  - 已安装 Grok Build CLI（可单独安装，不必装本仓库其它东西）
#    官方安装示例：  curl -fsSL https://x.ai/cli/install.sh | bash
#  - 不需要管理员 / sudo（除非你把 Grok 装在了无权限目录）
#
# ── 怎么运行（在脚本所在文件夹）──────────────────────────────────────────
#    chmod +x ./groks.sh          # 仅首次需要
#    ./groks.sh help
#    ./groks.sh status
#
#    若提示 Permission denied：
#      chmod +x ./groks.sh
#    若提示 command not found: ./groks.sh：
#      bash ./groks.sh help
#
# ── macOS 拦截（「无法验证开发者」/ 打不开）──────────────────────────────
#  从微信 / 网盘 / 浏览器 / AirDrop 拿到的脚本常被 Gatekeeper 隔离。任选：
#
#    方案 A — 去掉隔离标记后执行：
#      xattr -d com.apple.quarantine ./groks.sh
#      chmod +x ./groks.sh
#      ./groks.sh help
#
#    方案 B — 不依赖可执行位，直接用 bash：
#      bash ./groks.sh help
#
#    本机自己新建/复制出来的文件一般没有隔离问题。
#
# ── 推荐流程 ──────────────────────────────────────────────────────────────
#    ./groks.sh env              # 安全输入 SHU_API_KEY（隐藏输入；推荐）
#    ./groks.sh test             # 测网关 GET /v1/models
#    ./groks.sh use company      # 默认模型切到中转
#    然后彻底退出 Grok 再打开（运行中的进程不会热加载配置）
#
#    切回官方：
#      ./groks.sh use official
#      # 并确保已 grok login，或设置了 XAI_API_KEY
#
# ── 可选 install（装到 ~/.grok 并加 alias）────────────────────────────────
#    ./groks.sh install
#    source ~/.zshrc             # 或重开终端
#    groks help
#
#    install 会：
#      - 复制到  ~/.grok/groks.sh
#      - 在 ~/.zshrc 写入  alias groks="$HOME/.grok/groks.sh"
#    不 install 也可以始终在当前目录用 ./groks.sh 运行。
#
# ── 常用命令 ──────────────────────────────────────────────────────────────
#    ./groks.sh status
#    ./groks.sh env | env "key" | env clear
#    ./groks.sh test
#    ./groks.sh use company | use official
#    ./groks.sh backup list | restore | clear
#    ./groks.sh help
#
# ── 改完「没生效」时 ──────────────────────────────────────────────────────
#  1) 是否还在跑 Grok → 必须全退再开
#  2) ./groks.sh status  看 Default model 是否 shu、API key 是否 set
#  3) ./groks.sh test    是否 HTTP 200
#  4) 打开 ~/.grok/config.toml 确认有 default = "shu" 与 [model.shu]
#  5) 新开终端后 echo $SHU_API_KEY 是否非空（env 写入了 shell profile）
#
# ── 常见故障 ──────────────────────────────────────────────────────────────
#  · 缺少 curl
#      macOS 一般自带；Linux: 安装 curl 包
#  · SHU_API_KEY is not set
#      先 ./groks.sh env；若刚写过 profile，先 source ~/.zshrc 或重开终端
#  · Company gateway rejected (401/403)
#      Key 错误或过期；向网关管理员重新申请；勿用官方 XAI_API_KEY 顶替
#  · 连不上网关
#      检查 VPN / 公司网络；curl -sS -H "Authorization: Bearer $SHU_API_KEY" \
#        https://api.shu.cool/v1/models
#  · Grok 仍走官方
#      status 里 default 是否已是 shu；是否未重启 Grok；是否会话里又 /model 切走了
#  · config 被锁 / Another groks process
#      等几秒重试；若异常退出残留锁：rm -rf ~/.grok/.groks.lock
#  · 想恢复改之前的 config
#      ./groks.sh backup list
#      ./groks.sh backup restore
#
# ── 安全说明 ──────────────────────────────────────────────────────────────
#  - 不需要管理员权限
#  - SHU_API_KEY 写在用户 shell profile（如 ~/.zshrc），本用户其它程序可读
#  - 不要把 key 贴进聊天记录；优先用 env 隐藏输入
#  - 配置修改有文件锁、校验、备份与原子替换
#
# ── 命令行再打一遍说明 ────────────────────────────────────────────────────
#    ./groks.sh help
#
# =============================================================================
set -euo pipefail

# ── Parameters ─────────────────────────────────────────────────────
COMMAND="${1:-status}"
VALUE="${2:-}"

GROK_HOME="${GROK_HOME:-$HOME/.grok}"
BACKUP_LIMIT=3
TIMEOUT_SEC=15
FORCE=false
DRY_RUN=false
NO_COLOR=false

# ── Internal constants ─────────────────────────────────────────────
CONFIG_TOML="$GROK_HOME/config.toml"
BACKUP_DIR="$GROK_HOME/provider-switch-backups"
LOCK_DIR="$GROK_HOME/.groks.lock"
# Same env key as gpts/setup-shu.sh so one key works for Codex + Grok.
KEY_NAME="SHU_API_KEY"
# Keep the same marker as gpts so env lines are shared / not duplicated.
KEY_MARKER="setup-shu: $KEY_NAME"
COMPANY_MODEL_KEY="shu"
COMPANY_MODEL_ID="grok-4.5"
OFFICIAL_MODEL="grok-4.5"
COMPANY_BASE_URL="https://api.shu.cool/v1"
TOOL_VERSION="1.0.0"

# Managed keys written under [model.shu]
# Each entry: key|line
readonly COMPANY_SETTINGS=(
    "model|model = \"$COMPANY_MODEL_ID\""
    "base_url|base_url = \"$COMPANY_BASE_URL\""
    "name|name = \"shu company\""
    "env_key|env_key = \"$KEY_NAME\""
    "api_backend|api_backend = \"responses\""
)

# ── Argument parsing ───────────────────────────────────────────────
while [[ $# -gt 0 ]]; do
    case "$1" in
        -GrokHome)        GROK_HOME="$2"; shift 2 ;;
        -BackupLimit)     BACKUP_LIMIT="$2"; shift 2 ;;
        -TimeoutSec)      TIMEOUT_SEC="$2"; shift 2 ;;
        -Force)           FORCE=true; shift ;;
        -DryRun)          DRY_RUN=true; shift ;;
        -NoColor)         NO_COLOR=true; shift ;;
        -h|--help|-?)     COMMAND="help"; shift ;;
        *)
            if [[ -z "${POS1:-}" ]]; then POS1="$1";
            elif [[ -z "${POS2:-}" ]]; then POS2="$1"; fi
            shift
            ;;
    esac
done
COMMAND="${POS1:-$COMMAND}"
VALUE="${POS2:-$VALUE}"

CONFIG_TOML="$GROK_HOME/config.toml"
BACKUP_DIR="$GROK_HOME/provider-switch-backups"
LOCK_DIR="$GROK_HOME/.groks.lock"

# ── Output helpers ──────────────────────────────────────────────────
ok()   { if $NO_COLOR; then echo "[OK]  $*"; else printf '\033[32m%s\033[0m\n' "$*"; fi; }
info() { if $NO_COLOR; then echo "[INFO] $*"; else printf '\033[36m%s\033[0m\n' "$*"; fi; }
warn() { if $NO_COLOR; then echo "[WARN] $*"; else printf '\033[33m%s\033[0m\n' "$*"; fi; }
err()  { printf '\033[31m[ERR]  %s\033[0m\n' "$*" >&2; }
die()  { err "$@"; exit 1; }

# ── Locking ─────────────────────────────────────────────────────────
acquire_lock() {
    local deadline; deadline=$(($(date +%s) + 10))
    while ! mkdir "$LOCK_DIR" 2>/dev/null; do
        if [[ $(date +%s) -gt $deadline ]]; then
            die "Another groks process is modifying the configuration. Try again later."
        fi
        sleep 0.2
    done
}
release_lock() { rmdir "$LOCK_DIR" 2>/dev/null || true; }

with_lock() {
    if $DRY_RUN; then "$@"; return; fi
    acquire_lock
    local rc=0; "$@" || rc=$?; release_lock; return $rc
}

# ── Ensure Grok home exists ─────────────────────────────────────────
ensure_home() {
    [[ -n "$GROK_HOME" ]] || die "Grok home path is empty."
    if [[ ! -d "$GROK_HOME" ]]; then
        if $DRY_RUN; then info "[DryRun] Would create directory: $GROK_HOME"; return; fi
        mkdir -p "$GROK_HOME"
    fi
    [[ -d "$GROK_HOME" ]] || die "Grok home is not a directory: $GROK_HOME"
}

# ── TOML helpers ────────────────────────────────────────────────────
get_config_text() {
    ensure_home
    [[ -f "$CONFIG_TOML" ]] && cat "$CONFIG_TOML" || echo ""
}

get_toml_lines() {
    local text="${1:-}"
    # Treat empty / whitespace-only as no lines
    [[ -z "${text//[[:space:]]/}" ]] && return
    local lines=()
    while IFS= read -r line || [[ -n "$line" ]]; do
        lines+=("$line")
    done <<<"$text"
    while [[ ${#lines[@]} -gt 0 && -z "${lines[${#lines[@]}-1]}" ]]; do
        unset 'lines[${#lines[@]}-1]'
    done
    if [[ ${#lines[@]} -eq 0 ]]; then
        return
    fi
    printf '%s\n' "${lines[@]}"
}

# Read [models].default (Grok's active model id for new sessions)
get_current_default() {
    local text="$1"
    local in_models=false line
    while IFS= read -r line; do
        if [[ "$line" =~ ^[[:space:]]*\[models\][[:space:]]*(#.*)?$ ]]; then
            in_models=true
            continue
        fi
        if $in_models && [[ "$line" =~ ^[[:space:]]*\[ ]]; then
            break
        fi
        if $in_models && [[ "$line" =~ ^[[:space:]]*default[[:space:]]*= ]]; then
            if [[ "$line" =~ default[[:space:]]*=[[:space:]]*\"([^\"]+)\" ]]; then
                echo "${BASH_REMATCH[1]}"; return
            fi
            if [[ "$line" =~ default[[:space:]]*=[[:space:]]*\'([^\']+)\' ]]; then
                echo "${BASH_REMATCH[1]}"; return
            fi
            die "The [models].default value in config.toml is not a valid quoted string."
        fi
    done < <(get_toml_lines "$text")
    echo "$OFFICIAL_MODEL"
}

assert_config_structure() {
    local text="$1"
    if [[ -f "$CONFIG_TOML" ]]; then
        local null_check orig_size
        null_check=$(tr -d '\000' <"$CONFIG_TOML" | wc -c | xargs)
        orig_size=$(wc -c <"$CONFIG_TOML" | xargs)
        [[ "$null_check" == "$orig_size" ]] || die "config.toml contains a NUL character."
    fi
    get_current_default "$text" >/dev/null
    local count
    count=$(grep -Ec "^[[:space:]]*\[model\.$COMPANY_MODEL_KEY\][[:space:]]*(#.*)?$" <<<"$text" || true)
    if [[ $count -gt 1 ]]; then
        die "config.toml contains duplicate [model.$COMPANY_MODEL_KEY] sections."
    fi
    count=$(grep -Ec "^[[:space:]]*\[models\][[:space:]]*(#.*)?$" <<<"$text" || true)
    if [[ $count -gt 1 ]]; then
        die "config.toml contains duplicate [models] sections."
    fi
}

# Working buffer for config lines (global: bash 3.2 has no nameref)
__cfg_lines=()

# Set or update a named TOML section in __cfg_lines.
# $1 = section header without brackets, e.g. models or model.shu
# $2 = mode: "set_default" | "merge_company"
# For set_default: $3 = default model id
upsert_section() {
    local section="$1" mode="$2"
    local section_starts=() i

    if [[ ${#__cfg_lines[@]} -gt 0 ]]; then
        for i in "${!__cfg_lines[@]}"; do
            if [[ "${__cfg_lines[$i]}" =~ ^[[:space:]]*\[${section}\][[:space:]]*(#.*)?$ ]]; then
                section_starts+=("$i")
            fi
        done
    fi
    [[ ${#section_starts[@]} -gt 1 ]] && die "Duplicate [$section] sections are not supported."

    if [[ ${#section_starts[@]} -eq 0 ]]; then
        if [[ ${#__cfg_lines[@]} -gt 0 ]]; then
            local last; last=$((${#__cfg_lines[@]} - 1))
            if [[ -n "${__cfg_lines[$last]:-}" ]]; then __cfg_lines+=(""); fi
        fi
        __cfg_lines+=("[$section]")
        if [[ "$mode" == "set_default" ]]; then
            __cfg_lines+=("default = \"$3\"")
        else
            local setting
            for setting in "${COMPANY_SETTINGS[@]}"; do
                __cfg_lines+=("${setting#*|}")
            done
        fi
        return
    fi

    local start="${section_starts[0]}" end=${#__cfg_lines[@]}
    for ((i=start+1; i<${#__cfg_lines[@]}; i++)); do
        if [[ "${__cfg_lines[$i]}" =~ ^[[:space:]]*\[ ]]; then end=$i; break; fi
    done

    if [[ "$mode" == "set_default" ]]; then
        local default_line="default = \"$3\""
        local found=false section_body=()
        for ((i=start+1; i<end; i++)); do
            local cur="${__cfg_lines[$i]}"
            if [[ "$cur" =~ ^[[:space:]]*default[[:space:]]*= ]]; then
                if ! $found; then
                    section_body+=("$default_line")
                    found=true
                fi
            else
                section_body+=("$cur")
            fi
        done
        if ! $found; then
            if [[ ${#section_body[@]} -gt 0 ]]; then
                section_body=("$default_line" "${section_body[@]}")
            else
                section_body=("$default_line")
            fi
        fi

        local new_lines=("${__cfg_lines[@]:0:$((start+1))}")
        if [[ ${#section_body[@]} -gt 0 ]]; then
            new_lines+=("${section_body[@]}")
        fi
        if [[ $end -lt ${#__cfg_lines[@]} ]]; then
            new_lines+=("${__cfg_lines[@]:$end}")
        fi
        __cfg_lines=("${new_lines[@]}")
        return
    fi

    # merge_company: merge managed keys, preserve unknown lines
    local seen_keys="|" section_body=() managed_key managed_line
    for ((i=start+1; i<end; i++)); do
        local cur="${__cfg_lines[$i]}" found_key=""
        for setting in "${COMPANY_SETTINGS[@]}"; do
            managed_key="${setting%%|*}"
            managed_line="${setting#*|}"
            if [[ "$cur" =~ ^[[:space:]]*${managed_key}[[:space:]]*= ]]; then
                found_key="$managed_key"
                break
            fi
        done
        if [[ -z "$found_key" ]]; then
            section_body+=("$cur")
        elif [[ "$seen_keys" != *"|$found_key|"* ]]; then
            section_body+=("$managed_line")
            seen_keys+="$found_key|"
        fi
    done
    for setting in "${COMPANY_SETTINGS[@]}"; do
        managed_key="${setting%%|*}"
        managed_line="${setting#*|}"
        [[ "$seen_keys" == *"|$managed_key|"* ]] || section_body+=("$managed_line")
    done

    local new_lines=("${__cfg_lines[@]:0:$((start+1))}")
    if [[ ${#section_body[@]} -gt 0 ]]; then
        new_lines+=("${section_body[@]}")
    fi
    if [[ $end -lt ${#__cfg_lines[@]} ]]; then
        new_lines+=("${__cfg_lines[@]:$end}")
    fi
    __cfg_lines=("${new_lines[@]}")
}

# ── Config editing ──────────────────────────────────────────────────
set_managed_config() {
    local text="$1" mode="$2"  # mode: company | official
    assert_config_structure "$text"

    __cfg_lines=()
    local line
    if [[ -n "${text//[[:space:]]/}" ]]; then
        while IFS= read -r line || [[ -n "$line" ]]; do
            __cfg_lines+=("$line")
        done < <(get_toml_lines "$text")
    fi

    # Always ensure company model block is installed/updated
    upsert_section "model.$COMPANY_MODEL_KEY" merge_company

    if [[ "$mode" == "company" ]]; then
        upsert_section "models" set_default "$COMPANY_MODEL_KEY"
    else
        upsert_section "models" set_default "$OFFICIAL_MODEL"
    fi

    local result=""
    if [[ ${#__cfg_lines[@]} -gt 0 ]]; then
        result=$(printf '%s\n' "${__cfg_lines[@]}")
        result="${result%"${result##*[![:space:]]}"}"
    fi
    result+=$'\n'

    assert_config_structure "$result"
    local verified; verified=$(get_current_default "$result")
    if [[ "$mode" == "company" ]]; then
        [[ "$verified" == "$COMPANY_MODEL_KEY" ]] || die "Default model verification failed before writing config.toml (got: $verified)."
    else
        [[ "$verified" == "$OFFICIAL_MODEL" ]] || die "Default model verification failed before writing config.toml (got: $verified)."
    fi
    echo "$result"
}

# ── Atomic write ────────────────────────────────────────────────────
write_config_atomic() {
    local text="$1"
    assert_config_structure "$text"

    if $DRY_RUN; then
        info "[DryRun] Would write config.toml:"
        echo "$text"
        return
    fi

    ensure_home
    local temp; temp="$GROK_HOME/.config.toml.$(uuidgen | tr -d '-').tmp"
    local rollback; rollback=""

    printf '%s' "$text" >"$temp"
    local verify; verify=$(cat "$temp")
    assert_config_structure "$verify"
    [[ "$verify" == "$text" ]] || die "Temporary configuration verification failed."

    local backup; backup=$(new_config_backup)

    if [[ -f "$CONFIG_TOML" ]]; then
        rollback="$GROK_HOME/.config.toml.$(uuidgen | tr -d '-').rollback"
        ln "$CONFIG_TOML" "$rollback" 2>/dev/null || cp "$CONFIG_TOML" "$rollback"
    fi
    mv "$temp" "$CONFIG_TOML"
    if [[ -f "$rollback" ]]; then rm -f "$rollback"; fi

    remove_excess_backups
    if [[ -n "${backup:-}" ]]; then info "Backup: $backup"; fi
}

set_provider() {
    local mode="$1"
    with_lock set_provider_impl "$mode"
}

set_provider_impl() {
    local mode="$1"
    local current updated
    current=$(get_config_text) || return
    updated=$(set_managed_config "$current" "$mode") || return
    if [[ "$updated" == "$current" ]]; then
        info "Configuration is already up to date; no backup was created."
        return
    fi
    write_config_atomic "$updated"
}

# ── Backups ─────────────────────────────────────────────────────────
get_backup_files() {
    if [[ ! -d "$BACKUP_DIR" ]]; then return; fi
    ls -1t "$BACKUP_DIR"/config.*.toml 2>/dev/null || true
}

new_config_backup() {
    if $DRY_RUN; then info "[DryRun] Would create a config backup."; return; fi
    if [[ ! -f "$CONFIG_TOML" ]]; then return; fi
    mkdir -p "$BACKUP_DIR"
    local stamp suffix
    stamp=$(date '+%Y%m%d-%H%M%S')
    suffix=$(uuidgen | tr -d '-' | cut -c1-8)
    local backup="$BACKUP_DIR/config.$stamp-$suffix.toml"
    cp "$CONFIG_TOML" "$backup"
    echo "$backup"
}

remove_excess_backups() {
    local files=() expired=()
    while IFS= read -r f; do [[ -n "$f" ]] && files+=("$f"); done < <(get_backup_files)
    if [[ ${#files[@]} -gt $BACKUP_LIMIT ]]; then
        expired=("${files[@]:$BACKUP_LIMIT}")
        for f in "${expired[@]}"; do rm -f "$f"; done
        info "Removed ${#expired[@]} old backup(s); keeping the latest $BACKUP_LIMIT."
    fi
}

# ── API key (shared with gpts) ──────────────────────────────────────
get_company_key() {
    local key="${!KEY_NAME:-}"
    [[ -n "$key" ]] || return 1
    printf '%s' "$key"
}

set_company_key() {
    local key="$VALUE"

    if [[ "$(echo "$key" | tr '[:upper:]' '[:lower:]')" == "clear" ]]; then
        if $DRY_RUN; then
            info "[DryRun] Would remove $KEY_NAME."
            return
        fi
        for profile in "$HOME/.zshrc" "$HOME/.bash_profile" "$HOME/.bashrc"; do
            [[ -f "$profile" ]] && sed -i '' "/# $KEY_MARKER/d" "$profile" 2>/dev/null || true
        done
        unset "$KEY_NAME"
        ok "$KEY_NAME was removed for the current user."
        warn "Restart running Grok processes to remove their inherited copy."
        return
    fi

    if [[ -z "$key" ]]; then
        printf "Enter SHU API Key (input is hidden): "
        stty -echo; read -r key; stty echo; echo
    else
        warn "The API key may now be present in shell command history. Prefer: ./groks.sh env"
    fi

    # Clipboard paste often appends CR (Windows/docs); strip before validation.
    key="${key//$'\r'/}"
    key="${key#"${key%%[![:space:]]*}"}"
    key="${key%"${key##*[![:space:]]}"}"

    [[ -n "$key" ]] || die "API Key cannot be empty."
    # Reject remaining control chars (e.g. embedded newline from multi-line paste).
    if [[ "$key" =~ [[:cntrl:]] ]]; then
        die "API Key contains an invalid control character (often from paste). Re-enter a single-line key."
    fi

    if $DRY_RUN; then
        info "[DryRun] Would set $KEY_NAME for the current user."
        return
    fi

    local profile="$HOME/.zshrc"
    [[ "$SHELL" == *bash* ]] && profile="$HOME/.bash_profile"
    if grep -q "# $KEY_MARKER" "$profile" 2>/dev/null; then
        sed -i '' "/# $KEY_MARKER/d" "$profile"
    fi
    local quoted_key
    printf -v quoted_key '%q' "$key"
    printf 'export %s=%s  # %s\n' "$KEY_NAME" "$quoted_key" "$KEY_MARKER" >>"$profile"

    export "$KEY_NAME=$key"

    ok "$KEY_NAME is set for the current macOS user."
    info "This is the same key used by gpts (Codex). One key covers both tools."
    warn "The environment variable is readable by programs running as this user."
    warn "Fully exit and restart the Grok TUI before use."
}

# ── Process detection ───────────────────────────────────────────────
get_running_grok() {
    {
        pgrep -x "grok" 2>/dev/null || true
        pgrep -f "[/]grok " 2>/dev/null || true
    } | sort -u
    return 0
}

show_restart_warning() {
    local running
    running=$(get_running_grok || true)
    if [[ -n "$running" ]]; then
        warn "Grok is currently running. Fully exit the app, then restart it."
    else
        warn "Start or restart Grok for the change to take effect."
    fi
}

# ── Status ──────────────────────────────────────────────────────────
show_status() {
    local text default user_key process_key company_block running
    text=$(get_config_text)
    default=$(get_current_default "$text")
    user_key=false
    if get_company_key >/dev/null 2>&1; then user_key=true; fi
    process_key=false
    if [[ -n "${!KEY_NAME:-}" ]]; then process_key=true; fi
    company_block=false
    if grep -Eq "^[[:space:]]*\[model\.$COMPANY_MODEL_KEY\][[:space:]]*(#.*)?$" <<<"$text" 2>/dev/null; then
        company_block=true
    fi
    running=$(get_running_grok || true)
    local backups; backups=$(get_backup_files | wc -l | xargs)
    local running_flag="no"
    if [[ -n "$running" ]]; then running_flag="yes"; fi
    local mode_label="official"
    if [[ "$default" == "$COMPANY_MODEL_KEY" ]]; then mode_label="company"; fi

    echo
    echo "===== Grok provider status ====="
    echo "Tool version     : $TOOL_VERSION"
    echo "Config           : $CONFIG_TOML"
    echo "Default model    : $default ($mode_label)"
    echo "Company config   : $($company_block && echo 'installed' || echo 'not installed')"
    echo "API key (stored) : $($user_key && echo 'set' || echo 'not set')"
    echo "API key (env)    : $($process_key && echo 'set' || echo 'not set')"
    echo "Gateway          : $COMPANY_BASE_URL"
    echo "Backups          : $backups / $BACKUP_LIMIT retained"
    echo "Running app      : $running_flag"
    echo

    if [[ "$default" == "$COMPANY_MODEL_KEY" ]] && ! $user_key; then
        warn "Company model is selected, but $KEY_NAME is missing."
    fi
}

# ── Test connection ─────────────────────────────────────────────────
test_company_connection() {
    local key; key=$(get_company_key) || die "$KEY_NAME is not set. Run: groks env"

    local uri="${COMPANY_BASE_URL%/}/models"
    info "Testing company gateway: $uri"

    local resp code
    resp=$(curl -s -w '\n%{http_code}' --connect-timeout "$TIMEOUT_SEC" --max-time "$TIMEOUT_SEC" \
        -H "Authorization: Bearer $key" -H "Accept: application/json" "$uri" 2>&1) || {
        die "Company gateway test failed: could not reach $uri. Check your network/VPN."
    }

    code=$(echo "$resp" | tail -1)

    case "$code" in
        200) ok "Company gateway is reachable and accepted the API key (HTTP $code)." ;;
        401|403) die "Company gateway rejected the API key (HTTP $code)." ;;
        *) die "Company gateway test failed (HTTP $code)." ;;
    esac
}

# ── Backup management ───────────────────────────────────────────────
manage_backups() {
    case "$VALUE_LOWER" in
        list)
            local files=()
            while IFS= read -r f; do [[ -n "$f" ]] && files+=("$f"); done < <(get_backup_files)
            if [[ ${#files[@]} -eq 0 ]]; then echo "No backups found."; return; fi
            for f in "${files[@]}"; do
                local sz ts
                sz=$(stat -f%z "$f" 2>/dev/null || stat -c%s "$f" 2>/dev/null || echo "?")
                ts=$(stat -f%Sm -t '%Y-%m-%d %H:%M:%S' "$f" 2>/dev/null || echo "?")
                printf "%-65s %8s bytes  %s\n" "$(basename "$f")" "$sz" "$ts"
            done
            ;;
        clear)
            if ! $FORCE; then
                printf "Delete all groks configuration backups? Type DELETE to confirm: "
                read -r answer
                [[ "$answer" == "DELETE" ]] || { warn "Backup deletion cancelled."; return; }
            fi
            $DRY_RUN && { info "[DryRun] Would delete all backups."; return; }
            with_lock clear_backups_impl
            ;;
        restore)
            with_lock restore_backup_impl
            show_restart_warning
            ;;
        *) die "Usage: ./groks.sh backup list|restore|clear [-Force]" ;;
    esac
}

clear_backups_impl() {
    local files=()
    while IFS= read -r f; do [[ -n "$f" ]] && files+=("$f"); done < <(get_backup_files)
    for f in "${files[@]}"; do
        local backup_root; backup_root="$(cd "$BACKUP_DIR" 2>/dev/null && pwd)"
        local fp; fp="$(cd "$(dirname "$f")" 2>/dev/null && pwd)/$(basename "$f")"
        [[ "$fp" == "$backup_root"/* ]] || die "Refusing to delete a file outside the backup directory: $fp"
        rm -f "$fp"
    done
    ok "Removed ${#files[@]} backup(s)."
}

restore_backup_impl() {
    local files=() source_path text
    while IFS= read -r f; do [[ -n "$f" ]] && files+=("$f"); done < <(get_backup_files)
    [[ ${#files[@]} -gt 0 ]] || die "No configuration backup is available to restore."
    source_path="${files[0]}"

    if $DRY_RUN; then
        info "[DryRun] Would restore: $source_path"
        return
    fi

    text=$(cat "$source_path")
    assert_config_structure "$text"
    write_config_atomic "$text"
    ok "Restored: $source_path"
}

# ── Install ─────────────────────────────────────────────────────────
do_install() {
    local source_path target_path profile
    source_path="$(cd "$(dirname "$0")" 2>/dev/null && pwd)/$(basename "$0")" || die "Cannot determine my own path."
    target_path="$GROK_HOME/groks.sh"
    profile="$HOME/.zshrc"

    if [[ -f "$target_path" ]]; then
        local target_resolved
        target_resolved="$(cd "$(dirname "$target_path")" 2>/dev/null && pwd)/$(basename "$target_path")"
        if [[ "$source_path" == "$target_resolved" ]]; then
            info "Already installed at $target_path."
            setup_groks_alias "$profile" "$target_path"
            return
        fi
    fi

    mkdir -p "$GROK_HOME"
    cp "$source_path" "$target_path"
    chmod 755 "$target_path"
    setup_groks_alias "$profile" "$target_path"
    ok "Installed: $target_path"
    warn 'Reload the shell (source ~/.zshrc), then run: groks help'
}

setup_groks_alias() {
    local profile="$1" target="$2"
    [[ -f "$profile" ]] || : > "$profile"
    if grep -Eq '^[[:space:]]*alias[[:space:]]+groks=' "$profile"; then
        sed -i '' 's|^[[:space:]]*alias[[:space:]]\+groks=.*$|alias groks="$HOME/.grok/groks.sh"|' "$profile"
    else
        printf '\nalias groks="$HOME/.grok/groks.sh"\n' >> "$profile"
    fi
}

# ── Help ────────────────────────────────────────────────────────────
show_help() {
    # bash 3.2 + UTF-8: never put $VAR immediately before multibyte chars; use ${VAR}.
    cat <<EOF
================================================================
  groks.sh  v${TOOL_VERSION}  — 公司 Grok Build 网关切换（shu）
================================================================
【本文件顶部有更完整的中文说明】用编辑器打开本脚本即可阅读。
本脚本可单独拷走使用，不依赖仓库其它文件。

意图:
  在官方 SpaceXAI 与公司中转 ${COMPANY_BASE_URL} 之间切换 Grok 默认模型。
  配置文件: ~/.grok/config.toml（可用 -GrokHome 覆盖）
  API Key : ${KEY_NAME}（与 gpts/Codex 切换脚本共用）

依赖:
  bash 3.2+、curl、已安装的 Grok Build
  Grok 安装示例: curl -fsSL https://x.ai/cli/install.sh | bash

推荐流程:
  ./groks.sh env              输入 ${KEY_NAME}（隐藏输入）
  ./groks.sh test             测网关
  ./groks.sh use company      切公司网关
  然后彻底退出并重启 Grok

常用命令:
  ./groks.sh status
  ./groks.sh use company | use official
  ./groks.sh env | env clear | test
  ./groks.sh backup list|restore|clear
  ./groks.sh install          可选：装到 ~/.grok 并写 alias groks

不 install 也可以:
  bash ./groks.sh status
  bash ./groks.sh use company

company 写入 config.toml:
  [models]
  default = "${COMPANY_MODEL_KEY}"

  [model.${COMPANY_MODEL_KEY}]
  model = "${COMPANY_MODEL_ID}"
  base_url = "${COMPANY_BASE_URL}"
  name = "shu company"
  env_key = "${KEY_NAME}"
  api_backend = "responses"

改完没生效:
  1) 全退 Grok 再开
  2) ./groks.sh status / test
  3) 检查 ~/.grok/config.toml 是否 default = "${COMPANY_MODEL_KEY}"
  4) echo \$SHU_API_KEY 是否有值（必要时 source ~/.zshrc）

故障速查:
  Permission denied     → chmod +x ./groks.sh  或  bash ./groks.sh ...
  无法验证开发者       → xattr -d com.apple.quarantine ./groks.sh
  KEY not set           → ./groks.sh env
  HTTP 401/403          → Key 错误/过期，勿用 XAI 官方 key 顶替
  连不上网关            → VPN/网络；curl 测 ${COMPANY_BASE_URL}/models
  配置锁冲突            → rm -rf ~/.grok/.groks.lock 后重试
  误改想回滚            → ./groks.sh backup restore

选项:
  -BackupLimit 3   -TimeoutSec 15   -GrokHome <path>
  -Force   -DryRun   -NoColor

说明:
  - 不需要管理员
  - 配置有锁、校验、备份、原子写入
  - 会话内仍可用 /model ${COMPANY_MODEL_KEY} 临时切模型
EOF
}

# ── Main dispatcher ─────────────────────────────────────────────────
main() {
    ensure_home

    CMD_LOWER=$(echo "$COMMAND" | tr '[:upper:]' '[:lower:]')
    VALUE_LOWER=$(echo "$VALUE" | tr '[:upper:]' '[:lower:]')

    case "$CMD_LOWER" in
        env)
            set_company_key
            ;;
        test)
            test_company_connection
            ;;
        backup)
            manage_backups
            ;;
        use)
            case "$VALUE_LOWER" in
                company)
                    get_company_key >/dev/null || die "$KEY_NAME is not set. Run: groks env"
                    set_provider "company"
                    ok "Grok is configured to use the company gateway ($COMPANY_MODEL_KEY -> $COMPANY_MODEL_ID)."
                    ;;
                official)
                    set_provider "official"
                    ok "Grok is configured to use official SpaceXAI models ($OFFICIAL_MODEL)."
                    info "Sign in with: grok login   (or set XAI_API_KEY)."
                    ;;
                *) die "Usage: groks use official|company" ;;
            esac
            show_restart_warning
            show_status
            ;;
        status)
            show_status
            ;;
        install)
            do_install
            ;;
        help|--help|-h)
            show_help
            ;;
        *)
            die "Unknown command: $COMMAND. Run: groks help"
            ;;
    esac
}

main
