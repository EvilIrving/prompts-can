#!/usr/bin/env python3
"""
Utility functions for the podcast summarizer
"""

from pathlib import Path


# 文本文件后缀（跳过转写，直接总结）
TEXT_EXTS = {'.txt', '.srt', '.vtt'}


def is_text_file(file_path: str) -> bool:
    """判断是否为文本文件"""
    return Path(file_path).suffix.lower() in TEXT_EXTS
