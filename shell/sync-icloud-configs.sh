#!/bin/bash
# 跨设备配置同步安装脚本
# 新设备登录 iCloud 后运行: bash ~/Library/Mobile\ Documents/com~apple~CloudDocs/configs/install.sh

ICLOUD=~/Library/Mobile\ Documents/com~apple~CloudDocs/configs

links=(
  "statusline.sh:.claude/statusline.sh"
  "zshrc:.zshrc"
)

for pair in "${links[@]}"; do
  src="${pair%%:*}"
  dst="${pair##*:}"
  dst="$HOME/$dst"

  if [ ! -f "$ICLOUD/$src" ]; then
    echo "SKIP: iCloud 中找不到 $src"
    continue
  fi

  mkdir -p "$(dirname "$dst")"

  if [ -L "$dst" ]; then
    rm -f "$dst"
  elif [ -f "$dst" ]; then
    backup="${dst}.backup.$(date +%Y%m%d)"
    mv "$dst" "$backup"
    echo "BACKUP: 已备份 $dst → $backup"
  fi

  ln -s "$ICLOUD/$src" "$dst"
  echo "LINK: $dst → $ICLOUD/$src"
done

echo ""
echo "Done! 所有配置已链接。"
