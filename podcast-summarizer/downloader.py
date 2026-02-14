"""音频下载模块 - 封装 yt-dlp 调用"""

import subprocess
from pathlib import Path


def download_audio(url: str, output_dir: str = "./downloads") -> Path:
    """
    使用 yt-dlp 下载音频

    Args:
        url: 视频/音频 URL
        output_dir: 输出目录

    Returns:
        下载的音频文件路径
    """
    Path(output_dir).mkdir(exist_ok=True)

    cmd = [
        "yt-dlp",
        "-x", "--audio-format", "mp3",
        "--cookies-from-browser", "chrome",
        "--restrict-filenames",
        "--progress",
        "--newline",
        "-o", f"{output_dir}/%(title)s.%(ext)s",
        "--print", "after_move:filepath",
        url
    ]

    result = subprocess.run(cmd, capture_output=True, text=True, check=True)
    audio_path = result.stdout.strip().split('\n')[-1]
    return Path(audio_path)
