#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
CODEX_HOME="${CODEX_HOME:-$HOME/.codex}"
SOURCE="$SCRIPT_DIR/setup-shu.sh"
TARGET="$CODEX_HOME/setup-shu.sh"
PROFILE="$HOME/.zshrc"

[[ -f "$SOURCE" ]] || {
  printf 'Missing installer source: %s\n' "$SOURCE" >&2
  exit 1
}

mkdir -p "$CODEX_HOME"
cp "$SOURCE" "$TARGET"
chmod 755 "$TARGET"

rm -f "$CODEX_HOME/chatgpt-provider" \
      "$CODEX_HOME/chatgpt-provider-sh" \
      "$CODEX_HOME/setup-shu"

[[ -f "$PROFILE" ]] || : >"$PROFILE"
if grep -Eq '^[[:space:]]*alias[[:space:]]+gpts=' "$PROFILE"; then
  sed -i '' 's|^[[:space:]]*alias[[:space:]]\+gpts=.*$|alias gpts="$HOME/.codex/setup-shu.sh"|' "$PROFILE"
else
  printf '\nalias gpts="$HOME/.codex/setup-shu.sh"\n' >>"$PROFILE"
fi

printf 'Installed: %s\n' "$TARGET"
printf 'Reload the shell, then run: gpts help\n'
