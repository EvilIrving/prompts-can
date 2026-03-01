#!/usr/bin/env python3
"""
智能播客/视频处理器
- 下载音频 (yt-dlp)
- 语音转文字 (faster-whisper)
- AI 智能分析 + 定制化翻译总结 (Claude API)

用法:
  .venv/bin/python smart_podcast.py -u <URL>      # 从 URL 下载并处理
  .venv/bin/python smart_podcast.py -f <文件>     # 处理本地文件（视频/音频/文本）
  .venv/bin/python smart_podcast.py -c            # 检查环境配置
"""

import argparse
import subprocess
import sys
from pathlib import Path

from downloader import download_audio
from transcriber import transcribe
from summarizer import analyze
from env_check import check_all, print_report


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
        help="本地文件路径（视频/音频 → 转写+总结，文本 → 直接总结）"
    )

    parser.add_argument(
        "-l", "--language",
        metavar="LANG",
        help="音频语言（如 en, zh, ja），不指定则自动检测"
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

    # 仅检查环境模式
    if args.check:
        results = check_all()
        failed = print_report(results)
        sys.exit(0 if not failed else 1)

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


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n👋 已取消操作")
        sys.exit(130)
