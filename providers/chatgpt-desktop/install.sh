#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
CODEX_HOME="${CODEX_HOME:-$HOME/.codex}"
TARGET="$CODEX_HOME/chatgpt-provider"
SWITCH_DIR="$CODEX_HOME/chatgpt-switch"

mkdir -p "$CODEX_HOME" "$SWITCH_DIR"
chmod 700 "$SWITCH_DIR"

cp "$SCRIPT_DIR/chatgpt-provider" "$TARGET"
chmod 755 "$TARGET"

# alias for interactive zsh
if [ -f "$HOME/.zshrc" ] && ! grep -q 'chatgpt-provider=' "$HOME/.zshrc" 2>/dev/null; then
  printf '\nalias chatgpt-provider="$HOME/.codex/chatgpt-provider"\n' >> "$HOME/.zshrc"
  echo "Added alias to ~/.zshrc"
else
  echo "Alias already present or ~/.zshrc missing (skipped)"
fi

if [ ! -f "$SWITCH_DIR/shu.key" ]; then
  umask 077
  : > "$SWITCH_DIR/shu.key"
  chmod 600 "$SWITCH_DIR/shu.key"
  echo "Created empty key file: $SWITCH_DIR/shu.key"
  echo "Put your api.shu.cool API key into that file (single line, no quotes)."
else
  echo "Key file already exists: $SWITCH_DIR/shu.key"
fi

echo
echo "Installed: $TARGET"
echo "Next:"
echo "  1) Edit ~/.codex/chatgpt-switch/shu.key"
echo "  2) Make sure ChatGPT desktop is signed in with your personal account once"
echo "  3) source ~/.zshrc   # or open a new terminal"
echo "  4) chatgpt-provider shu"
echo "  5) chatgpt-provider official   # switch back"
