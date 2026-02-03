#!/usr/bin/env python3
"""
Podcast Summarizer Package

A modular podcast/video processing tool that:
- Downloads audio from URLs (yt-dlp)
- Transcribes audio to text (whisper)
- Summarizes with AI (Claude API)

Usage as module:
    from summarizer import smart_summarize, summarize_text
    smart_summarize("transcript.txt")
    summarize_text("some text to summarize")

Usage as CLI:
    python -m summarizer.cli -f transcript.txt
    cat file.txt | python -m summarizer.cli --stdin
"""

from .processor import smart_summarize, summarize_text, download_audio, transcribe_media
from .claude import call_claude
from .env_check import ensure_environment, check_environment

__all__ = [
    "smart_summarize",
    "summarize_text",
    "download_audio",
    "transcribe_media",
    "call_claude",
    "ensure_environment",
    "check_environment",
]

__version__ = "2.0.0"
