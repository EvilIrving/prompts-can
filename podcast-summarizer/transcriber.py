"""语音转录模块 - 直接调用 faster-whisper Python API"""

from pathlib import Path


def transcribe(media_path: str, language: str = None, model_size: str = "medium") -> Path:
    """
    使用 faster-whisper 转录音频/视频

    Args:
        media_path: 媒体文件路径
        language: 音频语言代码（如 "en", "zh", "ja"），None 表示自动检测
        model_size: 模型大小（tiny/base/small/medium/large-v3）

    Returns:
        转录文本文件路径
    """
    from faster_whisper import WhisperModel

    media = Path(media_path)
    output_txt = media.parent / f"{media.stem}.txt"

    print(f"   加载模型 {model_size}...")
    model = WhisperModel(model_size, device="cpu", compute_type="int8")

    print(f"   开始转录...")
    segments, info = model.transcribe(
        str(media),
        language=language,
        beam_size=5,
    )

    if not language:
        print(f"   检测到语言: {info.language} (置信度: {info.language_probability:.2f})")

    # 写入转录结果
    with open(output_txt, "w", encoding="utf-8") as f:
        for segment in segments:
            f.write(segment.text.strip() + "\n")

    if not output_txt.exists() or output_txt.stat().st_size == 0:
        raise RuntimeError(f"转录失败，文件为空: {output_txt}")

    return output_txt
