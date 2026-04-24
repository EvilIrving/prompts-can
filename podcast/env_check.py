"""环境检测模块 - 依赖状态检查与报告"""

import os
import shutil
import subprocess
from pathlib import Path

# 项目根目录
SCRIPT_DIR = Path(__file__).parent.resolve()
VENV_DIR = SCRIPT_DIR / ".venv"


def _cmd_exists(name: str) -> bool:
    """检查命令是否存在"""
    return shutil.which(name) is not None


def _check_venv() -> bool:
    """检查虚拟环境是否存在"""
    return VENV_DIR.exists() and (VENV_DIR / "bin" / "python").exists()


def _check_faster_whisper() -> bool:
    """检查 faster-whisper 是否可导入"""
    try:
        import faster_whisper  # noqa: F401
        return True
    except ImportError:
        return False


def check_all() -> dict:
    """
    检测所有依赖状态

    Returns:
        {name: {"ok": bool, "hint": str}}
    """
    results = {}

    # 虚拟环境
    results[".venv"] = {
        "ok": _check_venv(),
        "hint": "运行 ./setup.sh 创建虚拟环境"
    }

    # 系统级工具
    checks = [
        ("python3", "python3", "系统自带，或 brew install python"),
        ("yt-dlp", "yt-dlp", "brew install yt-dlp"),
        ("ffmpeg", "ffmpeg", "brew install ffmpeg"),
    ]

    for name, cmd, hint in checks:
        results[name] = {"ok": _cmd_exists(cmd), "hint": hint}

    # 项目级 Python 依赖（在 venv 中）
    results["faster-whisper"] = {
        "ok": _check_faster_whisper(),
        "hint": "运行 ./setup.sh 安装项目依赖"
    }

    # 环境变量
    results["ANTHROPIC_API_KEY"] = {
        "ok": bool(os.environ.get("ANTHROPIC_API_KEY")),
        "hint": "export ANTHROPIC_API_KEY='your-key'  # 添加到 ~/.zshrc"
    }

    return results


def print_report(results: dict = None) -> list[str]:
    """
    输出检测报告

    Args:
        results: check_all() 的返回值，None 则自动调用

    Returns:
        失败项列表
    """
    if results is None:
        results = check_all()

    print("\n🔍 环境检测\n" + "─" * 45)

    failed = []
    for name, status in results.items():
        icon = "✅" if status["ok"] else "❌"
        print(f"  {icon} {name}")
        if not status["ok"]:
            failed.append(name)

    print("─" * 45)

    if not failed:
        print("✅ 环境检测通过\n")
    else:
        print(f"\n⚠️  检测到 {len(failed)} 个问题:\n")
        for name in failed:
            print(f"   • {name}")
            print(f"     👉 {results[name]['hint']}\n")

    return failed
