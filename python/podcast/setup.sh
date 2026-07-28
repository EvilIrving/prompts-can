#!/usr/bin/env bash
# =============================================================================
#  setup.sh  —  podcast-summarizer 一键安装（项目本地 venv）
# =============================================================================
#
# 【本文件即说明书】请在 podcast 项目目录内运行；单独拷走时需带上同目录
#  Python 源码与 requirements（若有）。
#
# 意图:
#   检测 python3，提示系统工具 yt-dlp / ffmpeg，创建 .venv 并安装 Python 依赖。
#   不代装 Homebrew 系统包；只装项目私有虚拟环境。
#
# 依赖:
#   - python3（必须）
#   - yt-dlp、ffmpeg（建议；缺失只警告，需自行 brew install）
#
# 用法:
#   cd python/podcast   # 或你的项目目录
#   chmod +x setup.sh
#   ./setup.sh
#   source .venv/bin/activate
#
# 故障:
#   · python3 未找到 → 先装 Python 3
#   · yt-dlp/ffmpeg 黄字 → brew install yt-dlp ffmpeg
#   · pip 失败 → 检查网络；可手动: python3 -m venv .venv && .venv/bin/pip install -r ...
#   · Permission denied → chmod +x 或 bash setup.sh
#
# 卸载: 见同目录 cleanup.sh
# =============================================================================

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