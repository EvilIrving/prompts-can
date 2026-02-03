#!/usr/bin/env python3
"""
智能播客/视频处理器 CLI 入口点
- 下载音频 (yt-dlp)
- 语音转文字 (whisper)
- AI 智能分析 + 定制化翻译总结 (Claude API)

用法:
  python smart_podcast.py -u <URL>           # 从 URL 下载并处理
  python smart_podcast.py -f <文件路径>       # 处理本地文件（视频/音频/文本）
  cat file.txt | python smart_podcast.py --stdin    # 从管道读取文本
  python smart_podcast.py --text "文本内容"  # 内联文本输入

此文件是 CLI 的薄包装器，实际逻辑在 summarizer.cli 模块中
"""

from summarizer.cli import main

if __name__ == "__main__":
    main()
