#!/usr/bin/env python3
"""
CLI module for the podcast summarizer
Handles argument parsing and main CLI logic with stdin support
"""

import argparse
import subprocess
import sys
from pathlib import Path

from .env_check import ensure_environment
from .processor import download_audio, transcribe_media, is_text_file, smart_summarize, summarize_text


def parse_args():
    """解析命令行参数"""
    parser = argparse.ArgumentParser(
        description="智能播客/视频处理器 - 下载、转写、翻译总结一条龙",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
示例:
  %(prog)s -c                                         # 检查环境配置
  %(prog)s -u "https://www.youtube.com/watch?v=xxx"   # 处理 YouTube 视频
  %(prog)s -f ~/Downloads/interview.mp4               # 处理本地视频
  %(prog)s -f ~/Downloads/podcast.mp3                 # 处理本地音频
  %(prog)s -f ~/Downloads/transcript.txt              # 直接处理文本
  %(prog)s -u "URL" -l Chinese                        # 指定音频语言为中文
  cat transcript.txt | %(prog)s --stdin               # 从管道读取文本
  echo "text" | %(prog)s --stdin                       # 从管道读取文本
  %(prog)s --text "paste text here"                   # 内联文本输入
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
    group.add_argument(
        "--stdin",
        action="store_true",
        help="从标准输入读取文本（用于管道操作）"
    )
    group.add_argument(
        "-t", "--text",
        metavar="TEXT",
        help="直接提供文本内容进行总结"
    )

    parser.add_argument(
        "-l", "--language",
        metavar="LANG",
        help="音频语言（如 English, Chinese, Japanese），不指定则自动检测"
    )

    parser.add_argument(
        "-o", "--output",
        metavar="OUTPUT",
        help="输出文件路径（仅用于 --stdin 或 --text 模式）"
    )

    return parser.parse_args()


def main():
    print("""
╔═══════════════════════════════════════════╗
║     🎙️  智能播客/视频处理器                ║
║     yt-dlp + whisper + Claude             ║
╚═══════════════════════════════════════════╝
    """)

    # 1. 解析参数
    args = parse_args()

    # 2. 仅检查环境模式
    if args.check:
        if ensure_environment():
            sys.exit(0)
        else:
            sys.exit(1)

    # 3. 环境检测（stdin/text 模式跳过）
    if not args.stdin and not args.text:
        if not ensure_environment():
            sys.exit(1)

    try:
        # ========== 模式 A: URL 输入 ==========
        if args.url:
            print(f"📥 输入: URL\n")

            # 下载
            print("🎵 [1/3] 下载音频...")
            media_path = download_audio(args.url)
            print(f"   ✅ {media_path}\n")

            # 转写
            lang_hint = f"（语言: {args.language}）" if args.language else "（自动检测语言）"
            print(f"📝 [2/3] Whisper 转写{lang_hint}...")
            transcript_path = transcribe_media(media_path, language=args.language)
            print(f"   ✅ {transcript_path}\n")

            # 总结
            print("🤖 [3/3] AI 智能分析...")
            output_path = smart_summarize(transcript_path)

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
                output_path = smart_summarize(str(file_path))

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
                print(f"📝 [1/2] Whisper 转写{lang_hint}...")
                transcript_path = transcribe_media(str(file_path), language=args.language)
                print(f"   ✅ {transcript_path}\n")

                print("🤖 [2/2] AI 智能分析...")
                output_path = smart_summarize(transcript_path)

                print(f"""
╔═══════════════════════════════════════════╗
║  🎉 处理完成！                             ║
╚═══════════════════════════════════════════╝

📁 媒体: {file_path}
📄 转写: {transcript_path}
📋 总结: {output_path}
                """)

        # ========== 模式 C: stdin 输入 ==========
        elif args.stdin:
            print("📥 输入: stdin（读取管道输入）\n")

            # 读取所有 stdin
            text = sys.stdin.read()
            if not text.strip():
                print("❌ 错误: stdin 为空")
                sys.exit(1)

            output_path = args.output or "./stdin_input.summary.md"

            print("🤖 [1/1] AI 智能分析...")
            result_path = summarize_text(text, output_path)

            print(f"""
╔═══════════════════════════════════════════╗
║  🎉 处理完成！                             ║
╚═══════════════════════════════════════════╝

📋 总结: {result_path}
            """)

        # ========== 模式 D: 内联文本输入 ==========
        elif args.text:
            print(f"📥 输入: 内联文本\n")

            output_path = args.output or "./inline_text.summary.md"

            print("🤖 [1/1] AI 智能分析...")
            result_path = summarize_text(args.text, output_path)

            print(f"""
╔═══════════════════════════════════════════╗
║  🎉 处理完成！                             ║
╚═══════════════════════════════════════════╝

📋 总结: {result_path}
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
