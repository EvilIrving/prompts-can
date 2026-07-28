#!/usr/bin/env bash
# =============================================================================
#  sync-icloud-configs.sh  —  从 iCloud configs 目录软链常用配置到 $HOME
# =============================================================================
#
# 【本文件即说明书】单独拷走即可阅读；运行依赖本机 iCloud 路径与文件。
#
# 意图:
#   新 Mac 登录 iCloud 后，把云盘 configs 里的文件以符号链接接到 $HOME，
#   避免多机手动复制。
#
# 默认源根:
#   ~/Library/Mobile Documents/com~apple~CloudDocs/configs
#
# 默认链接表（源相对 configs/ → 目标相对 $HOME/）:
#   statusline.sh  →  .claude/statusline.sh
#   zshrc          →  .zshrc
#
# 依赖:
#   - macOS + 已登录 iCloud Drive
#   - 上述 configs 目录中确有对应文件（需等 iCloud 同步完成）
#
# 用法:
#   chmod +x sync-icloud-configs.sh
#   ./sync-icloud-configs.sh
#   # 或历史上注释里写的方式（若你把脚本放在 iCloud configs 里）:
#   bash ~/Library/Mobile\ Documents/com~apple~CloudDocs/configs/install.sh
#
# 行为:
#   - 源不存在 → SKIP，继续下一项
#   - 目标已是符号链接 → 删掉再链
#   - 目标已是普通文件 → 备份为 目标.backup.YYYYMMDD 再链
#
# 故障:
#   · 全部 SKIP → iCloud 未同步完或文件名不对；访达打开 iCloud Drive/configs 核对
#   · 无权限   → 不要用 sudo；检查 $HOME 写权限
#   · 想改链接列表 → 编辑本文件 links=() 数组
#
# 安全:
#   - 会替换 $HOME 下对应路径；已有普通文件会先 backup
#   - 不删除 iCloud 源
#
# =============================================================================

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
