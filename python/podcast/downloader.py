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

    # 先获取文件名
    cmd_info = [
        "yt-dlp",
        "--restrict-filenames",
        "-o", f"{output_dir}/%(title)s.%(ext)s",
        "--get-filename",
        url
    ]
    result = subprocess.run(cmd_info, capture_output=True, text=True, check=True)
    audio_filename = result.stdout.strip()

    # 下载（显示进度）
    cmd = [
        "yt-dlp",
        "-x", "--audio-format", "mp3",
        "--cookies-from-browser", "chrome",
        "--restrict-filenames",
        "--progress",
        "--newline",
        "-o", f"{output_dir}/%(title)s.%(ext)s",
        url
    ]
    subprocess.run(cmd, check=True)

    return Path(audio_filename)
