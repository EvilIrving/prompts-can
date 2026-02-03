#!/usr/bin/env python3
"""
Core processing module for the podcast summarizer
Handles downloading, transcription, and summarization
"""

import subprocess
import sys
import re
from pathlib import Path

from .claude import call_claude
from .utils import TEXT_EXTS


def download_audio(url: str, output_dir: str = "./downloads") -> str:
    """使用 yt-dlp 下载音频（显示进度）"""
    Path(output_dir).mkdir(exist_ok=True)

    cmd = [
        "yt-dlp",
        "-x", "--audio-format", "mp3",
        "--cookies-from-browser", "chrome",
        "--restrict-filenames",          # 限制文件名为安全字符（ASCII，无空格/特殊字符）
        "--progress",                      # 显示进度
        "--newline",                       # 每次进度更新换行（避免刻覆盖问题）
        "-o", f"{output_dir}/%(title)s.%(ext)s",
        "--print", "after_move:filepath",
        url
    ]

    result = subprocess.run(cmd, capture_output=True, text=True, check=True)
    audio_path = result.stdout.strip().split('\n')[-1]
    return audio_path


def transcribe_media(media_path: str, model: str = "medium", language: str = None) -> str:
    """
    使用 conda 环境中的 whisper 转写
    支持视频和音频文件（whisper 通过 ffmpeg 自动处理）

    Args:
        media_path: 媒体文件路径
        model: whisper 模型大小
        language: 音频语言（如 English, Chinese, Japanese 等），None 表示自动检测
    """
    media = Path(media_path)
    output_dir = media.parent
    output_txt = output_dir / f"{media.stem}.txt"

    cmd = [
        "conda", "run", "--no-capture-output", "-n", "whisper",
        "whisper", str(media),
        "--model", model,
        "--output_format", "txt",
        "--output_dir", str(output_dir)
    ]

    if language:
        cmd.extend(["--language", language])

    # 实时输出 Whisper 进度
    process = subprocess.Popen(
        cmd,
        stdout=sys.stdout,
        stderr=sys.stderr,
        bufsize=1
    )
    process.wait()

    # 检查输出文件是否真的生成了
    if process.returncode != 0 or not output_txt.exists():
        raise RuntimeError(f"Whisper 转写失败，文件未生成: {output_txt}")

    return str(output_txt)


def is_text_file(file_path: str) -> bool:
    """判断是否为文本文件"""
    return Path(file_path).suffix.lower() in TEXT_EXTS


def smart_summarize(transcript_path: str, transcript_text: str = None) -> str:
    """
    两阶段 AI 处理：分析内容 → 定制化处理

    Args:
        transcript_path: 文本文件路径（用于生成输出路径）
        transcript_text: 可选，直接提供文本内容而不从文件读取
    """
    if transcript_text is None:
        with open(transcript_path, 'r') as f:
            transcript = f.read()
    else:
        transcript = transcript_text

    # ===== 阶段 1: 分析内容，生成定制 Prompt =====
    print("   🔍 分析内容类型...")

    sample = transcript[:3000]
    analysis_prompt = f"""分析这段英文文本，生成最适合的中文处理 Prompt。

文本样本（前 3000 字符）：
---
{sample}
---

请输出：

## 内容分析
- 类型：（访谈/演讲/播客对话/教程/...）
- 嘉宾身份：（作家/创业者/技术专家/...）
- 内容特点：（观点密集/故事性强/信息琐碎/技术干货/...）

## 处理策略
（一句话说明为什么选择这个策略）

<prompt>
（用于处理全文的具体指令，要求输出中文。
  根据内容特点决定：是逐段翻译、提炼观点、结构化笔记、还是其他方式）
</prompt>
"""

    analysis_result = call_claude(analysis_prompt, max_tokens=1000)

    analysis_display = analysis_result.split('<prompt>')[0].strip()
    print(f"\n{analysis_display}\n")

    # ===== 阶段 2: 使用定制 Prompt 处理全文 =====
    print("   ✍️  执行定制处理...")

    prompt_match = re.search(r'<prompt>(.*?)</prompt>', analysis_result, re.DOTALL)
    if prompt_match:
        custom_prompt = prompt_match.group(1).strip()
    else:
        custom_prompt = "请将以下英文内容翻译成中文，并总结核心观点。"

    final_prompt = f"""{custom_prompt}

原文内容：
---
{transcript}
---
"""

    final_result = call_claude(final_prompt, max_tokens=8192)

    # ===== 保存结果 =====
    output_path = Path(transcript_path).with_suffix('.summary.md')
    with open(output_path, 'w', encoding='utf-8') as f:
        f.write(f"# 处理报告\n\n")
        f.write(f"{analysis_display}\n\n")
        f.write(f"---\n\n")
        f.write(final_result)

    return str(output_path)


def summarize_text(text: str, output_path: str = None) -> str:
    """
    直接总结文本内容（不需要文件）

    Args:
        text: 要总结的文本内容
        output_path: 输出文件路径，如果为 None 则使用默认路径

    Returns:
        输出文件路径
    """
    if output_path is None:
        output_path = "./stdin_input.summary.md"

    return smart_summarize(output_path, transcript_text=text)
