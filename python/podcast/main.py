#!/usr/bin/env python3
"""main.py — 智能播客/视频处理器入口

【本文件即说明书】请在 python/podcast 项目目录内运行；单独拷走需带上同目录
  downloader/transcriber/summarizer/env_check/subscriptions/rss_parser 等模块。

意图:
  下载音频 (yt-dlp) → 语音转文字 (faster-whisper) → AI 总结/翻译。
  也支持本地音视频/文本，以及 RSS 订阅批量。

依赖:
  - 先跑同目录 setup.sh 创建 .venv 并装 Python 依赖
  - 系统工具: yt-dlp、ffmpeg（setup.sh 会检测，需自行 brew install）
  - 总结阶段需要可用的 AI API（见 env_check / 环境变量）

用法（在项目目录）:
  ./setup.sh
  source .venv/bin/activate
  python main.py -u <URL>           # 从 URL 下载并处理
  python main.py -f <文件>          # 处理本地文件（视频/音频/文本）
  python main.py -c                 # 检查环境配置
  python main.py --list             # 列出订阅
  python main.py --add "名称" "URL"
  python main.py --download-all

故障:
  · ModuleNotFoundError → source .venv/bin/activate 或先 ./setup.sh
  · yt-dlp/ffmpeg 找不到 → brew install yt-dlp ffmpeg
  · 转写很慢/OOM → 换更小 whisper 模型或更短音频
  · API 总结失败 → python main.py -c 查密钥与网络
  · 卸载/清理 → ./cleanup.sh
"""

import argparse
import subprocess
import sys
from pathlib import Path
from typing import Optional

from downloader import download_audio
from transcriber import transcribe
from summarizer import analyze
from env_check import check_all, print_report
from subscriptions import (
    list_subscriptions, 
    add_subscription, 
    remove_subscription,
    get_subscription,
    get_enabled_subscriptions
)
from rss_parser import get_latest_episode, get_episode_by_index


# 文本文件后缀（跳过转写，直接总结）
TEXT_EXTS = {'.txt', '.srt', '.vtt'}


def is_text_file(file_path: str) -> bool:
    """判断是否为文本文件"""
    return Path(file_path).suffix.lower() in TEXT_EXTS


def parse_args():
    """解析命令行参数"""
    parser = argparse.ArgumentParser(
        description="智能播客/视频处理器 - 下载、转写、翻译总结一条龙",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
示例:
  .venv/bin/python %(prog)s -c                                 # 检查环境配置
  .venv/bin/python %(prog)s -u "https://youtube.com/..."       # 处理 YouTube 视频
  .venv/bin/python %(prog)s -f ~/Downloads/podcast.mp3         # 处理本地音频
  .venv/bin/python %(prog)s -f ~/Downloads/transcript.txt      # 直接处理文本
  .venv/bin/python %(prog)s -u "URL" -l zh                     # 指定音频语言为中文
  
订阅管理:
  .venv/bin/python %(prog)s --list                             # 列出所有订阅
  .venv/bin/python %(prog)s --add "名称" "RSS_URL"             # 添加订阅
  .venv/bin/python %(prog)s --remove "名称"                    # 删除订阅
  .venv/bin/python %(prog)s --download-all                     # 下载所有订阅
  .venv/bin/python %(prog)s --download "名称"                  # 下载指定订阅
        """
    )

    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument(
        "-c", "--check",
        action="store_true",
        help="仅检查环境配置是否完整"
    )
    group.add_argument(
        "-u", "--url",
        metavar="URL",
        help="视频/音频 URL（支持 YouTube 等 yt-dlp 支持的站点）"
    )
    group.add_argument(
        "-f", "--file",
        metavar="FILE",
        help="本地文件路径（视频/音频 → 转写 + 总结，文本 → 直接总结）"
    )
    group.add_argument(
        "--list",
        action="store_true",
        help="列出所有订阅的播客"
    )
    group.add_argument(
        "--add",
        nargs=2,
        metavar=("NAME", "RSS_URL"),
        help="添加订阅到播客列表"
    )
    group.add_argument(
        "--remove",
        metavar="NAME",
        help="从列表中删除订阅"
    )
    group.add_argument(
        "--download-all",
        action="store_true",
        help="下载所有启用订阅的最新一期"
    )
    group.add_argument(
        "--download",
        metavar="NAME",
        help="下载指定订阅的最新一期"
    )

    parser.add_argument(
        "-l", "--language",
        metavar="LANG",
        help="音频语言（如 en, zh, ja），不指定则自动检测"
    )
    parser.add_argument(
        "-n", "--episode",
        type=int,
        default=0,
        help="指定下载第几期（0=最新，1=倒数第二...）"
    )

    return parser.parse_args()


def main():
    print("""
╔═══════════════════════════════════════════╗
║     🎙️  智能播客/视频处理器                ║
║     yt-dlp + faster-whisper + Claude      ║
╚═══════════════════════════════════════════╝
    """)

    args = parse_args()

    # ========== 订阅管理模式 ==========
    if args.list:
        podcasts = list_subscriptions()
        if not podcasts:
            print("📭 暂无订阅")
        else:
            print(f"📚 已订阅 {len(podcasts)} 个播客：\n")
            for i, p in enumerate(podcasts, 1):
                status = "✅" if p.get("enabled", True) else "❌"
                print(f"{i}. {status} {p['name']}")
                print(f"   {p['rss_url']}")
                print()
        sys.exit(0)
    
    if args.add:
        name, rss_url = args.add
        if add_subscription(name, rss_url):
            print(f"✅ 已添加订阅：{name}")
        else:
            print(f"⚠️ 该订阅已存在")
        sys.exit(0)
    
    if args.remove:
        if remove_subscription(args.remove):
            print(f"✅ 已删除订阅：{args.remove}")
        else:
            print(f"⚠️ 未找到该订阅")
        sys.exit(0)
    
    if args.download:
        podcast = get_subscription(args.download)
        if not podcast:
            print(f"❌ 未找到订阅：{args.download}")
            sys.exit(1)
        
        if not podcast.get("enabled", True):
            print(f"⚠️ 该订阅已禁用")
            sys.exit(1)
        
        episode = get_episode_by_index(podcast["rss_url"], args.episode)
        if not episode or not episode["audio_url"]:
            print(f"❌ 未找到音频")
            sys.exit(1)
        
        print(f"📥 下载：{podcast['name']}")
        print(f"🎵 标题：{episode['title']}")
        process_episode(episode["audio_url"], args.language)
        sys.exit(0)
    
    if args.download_all:
        podcasts = get_enabled_subscriptions()
        if not podcasts:
            print("📭 没有启用的订阅")
            sys.exit(0)
        
        print(f"📥 开始下载 {len(podcasts)} 个播客的最新一期...\n")
        for i, podcast in enumerate(podcasts, 1):
            print(f"[{i}/{len(podcasts)}] 处理：{podcast['name']}")
            episode = get_latest_episode(podcast["rss_url"])
            if episode and episode["audio_url"]:
                process_episode(episode["audio_url"], args.language)
            else:
                print(f"   ⚠️ 无法获取音频")
            print()
        sys.exit(0)

    # ========== 原有逻辑 ==========
    # 正常模式：先检测环境
    results = check_all()
    failed = print_report(results)
    if failed:
        print("请先解决以上问题，或使用 -c 查看详情")
        choice = input("\n继续执行？可能出错 [y/N]: ").strip().lower()
        if choice != 'y':
            sys.exit(1)

    try:
        # ========== 模式 A: URL 输入 ==========
        if args.url:
            print(f"📥 输入: URL\n")

            print("🎵 [1/3] 下载音频...")
            media_path = download_audio(args.url)
            print(f"   ✅ {media_path}\n")

            lang_hint = f"（语言: {args.language}）" if args.language else "（自动检测语言）"
            print(f"📝 [2/3] faster-whisper 转录{lang_hint}...")
            transcript_path = transcribe(
                str(media_path), language=args.language)
            print(f"   ✅ {transcript_path}\n")

            print("🤖 [3/3] AI 智能分析...")
            output_path = analyze(str(transcript_path))

            print(f"""
╔═══════════════════════════════════════════╗
║  🎉 处理完成！                             ║
╚═══════════════════════════════════════════╝

📁 媒体: {media_path}
📄 转写: {transcript_path}
📋 总结: {output_path}
            """)

        # ========== 模式 B: 本地文件输入 ==========
        elif args.file:
            file_path = Path(args.file).expanduser().resolve()

            if not file_path.exists():
                print(f"❌ 文件不存在: {file_path}")
                sys.exit(1)

            # B1: 文本文件 → 跳过转写，直接总结
            if is_text_file(str(file_path)):
                print(f"📥 输入: 文本文件（跳过转写）\n")

                print("🤖 [1/1] AI 智能分析...")
                output_path = analyze(str(file_path))

                print(f"""
╔═══════════════════════════════════════════╗
║  🎉 处理完成！                             ║
╚═══════════════════════════════════════════╝

📄 输入: {file_path}
📋 总结: {output_path}
                """)

            # B2: 视频/音频文件 → 转写 + 总结
            else:
                print(f"📥 输入: 媒体文件\n")

                lang_hint = f"（语言: {args.language}）" if args.language else "（自动检测语言）"
                print(f"📝 [1/2] faster-whisper 转录{lang_hint}...")
                transcript_path = transcribe(
                    str(file_path), language=args.language)
                print(f"   ✅ {transcript_path}\n")

                print("🤖 [2/2] AI 智能分析...")
                output_path = analyze(str(transcript_path))

                print(f"""
╔═══════════════════════════════════════════╗
║  🎉 处理完成！                             ║
╚═══════════════════════════════════════════╝

📁 媒体: {file_path}
📄 转写: {transcript_path}
📋 总结: {output_path}
                """)

    except subprocess.CalledProcessError as e:
        print(f"\n❌ 命令执行失败: {e}")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ 错误: {e}")
        sys.exit(1)


def process_episode(audio_url: str, language: Optional[str] = None):
    """处理单个播客集（下载 + 转写 + 总结）"""
    try:
        print("🎵 [1/3] 下载音频...")
        media_path = download_audio(audio_url)
        print(f"   ✅ {media_path}\n")

        lang_hint = f"（语言：{language}）" if language else "（自动检测语言）"
        print(f"📝 [2/3] faster-whisper 转录{lang_hint}...")
        transcript_path = transcribe(
            str(media_path), language=language)
        print(f"   ✅ {transcript_path}\n")

        print("🤖 [3/3] AI 智能分析...")
        output_path = analyze(str(transcript_path))

        print(f"""
╔═══════════════════════════════════════════╗
║  🎉 处理完成！                             ║
╚═══════════════════════════════════════════╝

📁 媒体：{media_path}
📄 转写：{transcript_path}
📋 总结：{output_path}
        """)
    except Exception as e:
        print(f"\n❌ 处理失败：{e}")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n👋 已取消操作")
        sys.exit(130)
