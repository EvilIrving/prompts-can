#!/bin/bash
# podcast-summarizer 一键安装
# 使用 venv 隔离依赖，系统级工具需自行安装

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
VENV_DIR="$SCRIPT_DIR/.venv"

GREEN='\033[0;32m'
YELLOW='\033[0;33m'
RED='\033[0;31m'
NC='\033[0m'

echo ""
echo "╔═══════════════════════════════════════════╗"
echo "║   podcast-summarizer 安装                  ║"
echo "╚═══════════════════════════════════════════╝"
echo ""

# 1. 检测 python3
if ! command -v python3 &>/dev/null; then
    echo -e "${RED}[✗]${NC} python3 未找到，请先安装 Python 3"
    exit 1
fi
echo -e "${GREEN}[✓]${NC} python3 $(python3 --version 2>&1 | awk '{print $2}')"

# 2. 检测系统级工具（仅提示，不代装）
for tool in yt-dlp ffmpeg; do
    if command -v "$tool" &>/dev/null; then
        echo -e "${GREEN}[✓]${NC} $tool 已安装"
    else
        echo -e "${YELLOW}[!]${NC} $tool 未安装 → brew install $tool"
    fi
done

# 3. 创建虚拟环境并安装 Python 依赖
echo ""
if [ ! -d "$VENV_DIR" ]; then
    echo "创建虚拟环境..."
    python3 -m venv "$VENV_DIR"
fi
echo -e "${GREEN}[✓]${NC} 虚拟环境 .venv/"

echo "安装 Python 依赖..."
"$VENV_DIR/bin/pip" install --upgrade pip -q
"$VENV_DIR/bin/pip" install faster-whisper -q
"$VENV_DIR/bin/pip" install feedparser -q
echo -e "${GREEN}[✓]${NC} faster-whisper, feedparser 安装完成"

# 4. 提示 API KEY
echo ""
if [ -n "$ANTHROPIC_API_KEY" ]; then
    echo -e "${GREEN}[✓]${NC} ANTHROPIC_API_KEY 已设置"
else
    echo -e "${YELLOW}[!]${NC} ANTHROPIC_API_KEY 未设置"
    echo "   请添加到 ~/.zshrc："
    echo "   export ANTHROPIC_API_KEY='your-key'"
fi

# 5. 完成
echo ""
echo "╔═══════════════════════════════════════════╗"
echo "║   ✅ 安装完成                              ║"
echo "╚═══════════════════════════════════════════╝"
echo ""
echo "使用方式："
echo "  cd $SCRIPT_DIR"
echo "  .venv/bin/python smart_podcast.py -c        # 检查环境"
echo "  .venv/bin/python smart_podcast.py --list    # 查看订阅"
echo "  .venv/bin/python smart_podcast.py --add \"名称\" \"RSS_URL\"  # 添加订阅"
echo "  .venv/bin/python smart_podcast.py --download-all  # 下载全部"
echo ""