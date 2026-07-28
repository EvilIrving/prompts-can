#!/usr/bin/env bash
# =============================================================================
#  install.sh  —  安装 claudes（Claude Code 公司/多模型切换器）到本机
# =============================================================================
#
# 【本文件即说明书】但本安装器【不能】只拷这一个文件：必须与同目录的
#   claudes、models.json（可选 statusline.sh）放在一起再运行。
#
# 意图:
#   把 claudes 可执行文件装到 ~/.claude/claudes，必要时写入 models.json 模板，
#   并在 ~/.zshrc 设置 alias claudes=...
#
# 同目录必须有:
#   ./claudes          # 主程序
#   ./models.json      # 模型/供应商模板（若 ~/.claude/models.json 已存在则不覆盖）
#   ./statusline.sh    # 可选；仅当 ~/.claude/statusline.sh 不存在时复制
#
# 用法:
#   cd 到含上述文件的目录
#   chmod +x install.sh
#   ./install.sh
#   source ~/.zshrc
#   claudes help
#
# 环境变量:
#   CLAUDE_HOME   默认 $HOME/.claude
#
# 故障:
#   · Missing installer source: claudes
#       → 同目录没有 claudes 文件；不要只拷 install.sh
#   · Missing models template
#       → 同目录需要 models.json
#   · Permission denied
#       → chmod +x install.sh  或  bash install.sh
#   · macOS 无法验证开发者
#       → xattr -d com.apple.quarantine install.sh claudes
#   · 装完命令找不到
#       → source ~/.zshrc 或重开终端；which claudes
#
# 副作用:
#   - 删除旧的 ~/.claude/cc-provider 与 ~/.claude/provider-switch（若存在）
#   - 清理 ~/.zshrc 里旧的 cc-provider alias
#
# =============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
CLAUDE_HOME="${CLAUDE_HOME:-$HOME/.claude}"
TARGET="$CLAUDE_HOME/claudes"
MODELS_TARGET="$CLAUDE_HOME/models.json"
PROFILE="$HOME/.zshrc"

[[ -f "$SCRIPT_DIR/claudes" ]] || {
  printf 'Missing installer source: %s\n' "$SCRIPT_DIR/claudes" >&2
  printf '请把 install.sh 与 claudes、models.json 放在同一目录再运行。\n' >&2
  exit 1
}
[[ -f "$SCRIPT_DIR/models.json" ]] || {
  printf 'Missing models template: %s\n' "$SCRIPT_DIR/models.json" >&2
  printf '请把 models.json 与 install.sh 放在同一目录。\n' >&2
  exit 1
}

mkdir -p "$CLAUDE_HOME"
cp "$SCRIPT_DIR/claudes" "$TARGET"
chmod 755 "$TARGET"

if [[ ! -f "$MODELS_TARGET" ]]; then
  cp "$SCRIPT_DIR/models.json" "$MODELS_TARGET"
  chmod 600 "$MODELS_TARGET"
  printf 'Installed empty-key template: %s\n' "$MODELS_TARGET"
else
  printf 'Preserved existing models file: %s\n' "$MODELS_TARGET"
fi

if [[ -f "$SCRIPT_DIR/statusline.sh" && ! -e "$CLAUDE_HOME/statusline.sh" ]]; then
  cp "$SCRIPT_DIR/statusline.sh" "$CLAUDE_HOME/statusline.sh"
  chmod 755 "$CLAUDE_HOME/statusline.sh"
fi

rm -f "$CLAUDE_HOME/cc-provider"
rm -rf "$CLAUDE_HOME/provider-switch"

[[ -f "$PROFILE" ]] || : >"$PROFILE"
sed -i '' '/^[[:space:]]*alias[[:space:]][[:space:]]*cc-provider=/d' "$PROFILE"
if grep -Eq '^[[:space:]]*alias[[:space:]]+claudes=' "$PROFILE"; then
  sed -i '' 's|^[[:space:]]*alias[[:space:]][[:space:]]*claudes=.*$|alias claudes="$HOME/.claude/claudes"|' "$PROFILE"
else
  printf '\nalias claudes="$HOME/.claude/claudes"\n' >>"$PROFILE"
fi

printf 'Installed: %s\n' "$TARGET"
printf 'Reload the shell, then run: claudes help\n'
