#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
CLAUDE_HOME="${CLAUDE_HOME:-$HOME/.claude}"
TARGET="$CLAUDE_HOME/claudes"
MODELS_TARGET="$CLAUDE_HOME/models.json"
PROFILE="$HOME/.zshrc"

[[ -f "$SCRIPT_DIR/claudes" ]] || {
  printf 'Missing installer source: %s\n' "$SCRIPT_DIR/claudes" >&2
  exit 1
}
[[ -f "$SCRIPT_DIR/models.json" ]] || {
  printf 'Missing models template: %s\n' "$SCRIPT_DIR/models.json" >&2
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
