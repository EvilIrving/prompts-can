#!/usr/bin/env bash
# =============================================================================
#  batch-fix-metadata.sh  —  批量把 metadata.txt 写入当前目录 mp4
# =============================================================================
#
# 【本文件即说明书】单独拷走即可用，不依赖本仓库其它文件。
#
# 意图:
#   读取当前工作目录下的 metadata.txt，用 ffmpeg 将其中元数据映射到每个 *.mp4，
#   输出到 fixed_videos/ 子目录（流复制，不重编码）。
#
# 依赖:
#   - bash
#   - ffmpeg（必须在 PATH 中）
#     macOS:  brew install ffmpeg
#     若提示 command not found: ffmpeg → 先装 ffmpeg 再运行本脚本
#
# 用法:
#   1) cd 到「放着若干 .mp4 且含 metadata.txt」的目录
#   2) 把本脚本拷到该目录，或给出脚本路径执行：
#        chmod +x batch-fix-metadata.sh
#        ./batch-fix-metadata.sh
#      或:
#        bash /path/to/batch-fix-metadata.sh
#
# 输入 / 输出:
#   输入:  当前目录 metadata.txt
#          当前目录 *.mp4
#   输出:  fixed_videos/<原名>_fixed.mp4
#
# 故障:
#   · 元数据文件不存在 → 先准备 metadata.txt（ffmpeg metadata 格式）
#   · 未找到视频      → 确认当前目录确有 .mp4，且扩展名小写
#   · ffmpeg 报错      → 手动试: ffmpeg -i a.mp4 -i metadata.txt -map_metadata 1 -codec copy out.mp4
#   · Permission denied → chmod +x 本脚本，或 bash 本脚本
#
# =============================================================================
set -euo pipefail

metadata_file="metadata.txt"

if [[ ! -f "$metadata_file" ]]; then
    echo "元数据文件 $metadata_file 不存在（请放在当前工作目录）" >&2
    exit 1
fi

if ! command -v ffmpeg >/dev/null 2>&1; then
    echo "未找到 ffmpeg。请先安装并保证在 PATH 中（例: brew install ffmpeg）" >&2
    exit 1
fi

output_dir="fixed_videos"
mkdir -p "$output_dir"

shopt -s nullglob
videos=(*.mp4)
if [[ ${#videos[@]} -eq 0 ]]; then
    echo "当前目录没有 .mp4 文件" >&2
    exit 1
fi

for video_file in "${videos[@]}"; do
    output_file="$output_dir/${video_file%.*}_fixed.mp4"
    ffmpeg -y -i "$video_file" -i "$metadata_file" -map_metadata 1 -codec copy "$output_file"
    echo "已处理: $video_file -> $output_file"
done

echo "完成。输出目录: $output_dir/"
