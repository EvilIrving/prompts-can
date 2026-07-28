#!/usr/bin/env bash
# =============================================================================
#  cleanup.sh  —  podcast-summarizer 一键清理（仅项目私有资源）
# =============================================================================
#
# 【本文件即说明书】在 podcast 项目目录运行；单独拷走可清当前目录旁的 .venv 等。
#
# 意图:
#   交互式删除本项目的 .venv、缓存/输出等私有资源。
#   不动系统级的 python / ffmpeg / yt-dlp / brew 包装。
#
# 用法:
#   cd python/podcast
#   chmod +x cleanup.sh
#   ./cleanup.sh
#   按提示 y/N 选择是否删除各项
#
# 故障:
#   · 没有可删项 → 本来就干净，属正常
#   · Permission denied → chmod +x 或 bash cleanup.sh
#
# 安装: 见同目录 setup.sh
# =============================================================================

# podcast-summarizer 一键卸载
# 仅清理项目私有资源，不动系统级工具

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

GREEN='\033[0;32m'
YELLOW='\033[0;33m'
CYAN='\033[0;36m'
NC='\033[0m'

echo ""
echo "╔═══════════════════════════════════════════╗"
echo "║   podcast-summarizer 清理                  ║"
echo "╚═══════════════════════════════════════════╝"
echo ""

# ========== 自动清理 ==========

# 1. 删除虚拟环境
VENV_DIR="$SCRIPT_DIR/.venv"
if [ -d "$VENV_DIR" ]; then
    echo -e -n "${CYAN}删除虚拟环境 (.venv/)？[y/N]: ${NC}"
    read -r response
    if [[ "$response" =~ ^[Yy]$ ]]; then
        rm -rf "$VENV_DIR"
        echo -e "${GREEN}[✓]${NC} 已删除虚拟环境"
    else
        echo -e "${YELLOW}[!]${NC} 保留虚拟环境"
    fi
else
    echo -e "${YELLOW}[!]${NC} 虚拟环境不存在，跳过"
fi
echo ""

# 2. huggingface 模型缓存
HF_CACHE="$HOME/.cache/huggingface"
if [ -d "$HF_CACHE" ]; then
    echo -e -n "${CYAN}删除 whisper 模型缓存 ($HF_CACHE)？[y/N]: ${NC}"
    read -r response
    if [[ "$response" =~ ^[Yy]$ ]]; then
        rm -rf "$HF_CACHE"
        echo -e "${GREEN}[✓]${NC} 已删除 huggingface 缓存"
    else
        echo -e "${YELLOW}[!]${NC} 保留 huggingface 缓存"
    fi
else
    echo -e "${YELLOW}[!]${NC} huggingface 缓存不存在，跳过"
fi

# 3. *.summary.md 文件
SUMMARY_FILES=$(find "$SCRIPT_DIR" -name "*.summary.md" 2>/dev/null)
if [ -n "$SUMMARY_FILES" ]; then
    echo ""
    echo "找到以下总结文件："
    echo "$SUMMARY_FILES" | while read -r f; do echo "  $f"; done
    echo -e -n "${CYAN}删除所有 *.summary.md？[y/N]: ${NC}"
    read -r response
    if [[ "$response" =~ ^[Yy]$ ]]; then
        echo "$SUMMARY_FILES" | while read -r f; do rm -f "$f"; done
        echo -e "${GREEN}[✓]${NC} 已删除总结文件"
    else
        echo -e "${YELLOW}[!]${NC} 保留总结文件"
    fi
fi

# ========== 交互确认 ==========

# 4. 转录文本文件
TXT_FILES=$(find "$SCRIPT_DIR/downloads" -name "*.txt" 2>/dev/null)
if [ -n "$TXT_FILES" ]; then
    echo ""
    echo "找到以下转录文本："
    echo "$TXT_FILES" | while read -r f; do echo "  $f"; done
    echo -e -n "${CYAN}删除转录文本？[y/N]: ${NC}"
    read -r response
    if [[ "$response" =~ ^[Yy]$ ]]; then
        echo "$TXT_FILES" | while read -r f; do rm -f "$f"; done
        echo -e "${GREEN}[✓]${NC} 已删除转录文本"
    else
        echo -e "${YELLOW}[!]${NC} 保留转录文本"
    fi
fi

# 5. 下载的音频文件
AUDIO_FILES=$(find "$SCRIPT_DIR/downloads" -type f \( -name "*.mp3" -o -name "*.m4a" -o -name "*.wav" -o -name "*.opus" \) 2>/dev/null)
if [ -n "$AUDIO_FILES" ]; then
    echo ""
    echo "找到以下音频文件："
    echo "$AUDIO_FILES" | while read -r f; do echo "  $f"; done
    echo -e -n "${CYAN}删除下载的音频？[y/N]: ${NC}"
    read -r response
    if [[ "$response" =~ ^[Yy]$ ]]; then
        echo "$AUDIO_FILES" | while read -r f; do rm -f "$f"; done
        echo -e "${GREEN}[✓]${NC} 已删除音频文件"
    else
        echo -e "${YELLOW}[!]${NC} 保留音频文件"
    fi
fi

# 6. 清理空的 downloads 目录
if [ -d "$SCRIPT_DIR/downloads" ] && [ -z "$(ls -A "$SCRIPT_DIR/downloads" 2>/dev/null)" ]; then
    rmdir "$SCRIPT_DIR/downloads"
    echo -e "${GREEN}[✓]${NC} 已删除空的 downloads/"
fi

echo ""
echo "╔═══════════════════════════════════════════╗"
echo "║   ✅ 清理完成                              ║"
echo "╚═══════════════════════════════════════════╝"
echo ""
echo "未触碰："
echo "  • yt-dlp、ffmpeg（系统共享工具）"
echo "  • ANTHROPIC_API_KEY（用户自行管理）"
echo "  • ~/.zshrc 等 Shell 配置"
echo ""
