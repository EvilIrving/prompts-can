#!/usr/bin/env bash
# =============================================================================
#  batch-rename-ext.sh  —  批量改扩展名（当前目录）
# =============================================================================
#
# 【本文件即说明书】单独拷走即可用，不依赖本仓库其它文件。
#
# 意图:
#   把当前目录下「带扩展名的普通文件」统一改成指定扩展名（默认 png）。
#   只改扩展名，不改主文件名；不递归子目录。
#
# 用法:
#   chmod +x batch-rename-ext.sh
#   ./batch-rename-ext.sh           # 全部改为 .png
#   ./batch-rename-ext.sh jpg       # 全部改为 .jpg
#   bash batch-rename-ext.sh webp
#
# 危险提示:
#   - 会覆盖同名目标（若 a.jpeg 与 a.png 都存在且目标为 png，可能互相覆盖）
#   - 无 --dry-run；重要目录请先备份
#   - 匹配模式是 *.*（必须已有扩展名）；无扩展名文件不会被处理
#
# 故障:
#   · Permission denied → chmod +x 或 bash 运行
#   · 没有文件被改     → 当前目录是否有带点的文件名；是否在正确目录
#
# =============================================================================
set -euo pipefail

TARGET_EXT="${1:-png}"
# 去掉用户多写的点
TARGET_EXT="${TARGET_EXT#.}"

if [[ -z "$TARGET_EXT" ]]; then
    echo "用法: $0 [目标扩展名]   例: $0 png" >&2
    exit 1
fi

count=0
shopt -s nullglob
for file in *.*; do
    [[ -f "$file" ]] || continue
    # 跳过本脚本自身（若扩展名碰巧匹配）
    base="${file%.*}"
    new_name="${base}.${TARGET_EXT}"
    if [[ "$file" == "$new_name" ]]; then
        continue
    fi
    mv -- "$file" "$new_name"
    echo "已重命名: $file -> $new_name"
    count=$((count + 1))
done

echo "完成! 共处理 $count 个文件 → .$TARGET_EXT"
