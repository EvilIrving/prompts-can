#!/usr/bin/env python3
"""
Environment checking module for the podcast summarizer
Checks for conda, yt-dlp, ffmpeg, whisper, and API keys
"""

import subprocess
import os


def run_silent(cmd: list[str]) -> bool:
    """静默运行命令，返回是否成功"""
    try:
        subprocess.run(cmd, capture_output=True, check=True)
        return True
    except (subprocess.CalledProcessError, FileNotFoundError):
        return False


def check_conda_env(env_name: str) -> bool:
    """检查 conda 环境是否存在"""
    try:
        result = subprocess.run(
            ["conda", "env", "list"],
            capture_output=True, text=True
        )
        return env_name in result.stdout
    except FileNotFoundError:
        return False


def check_whisper_in_conda() -> bool:
    """检查 whisper 环境中是否安装了 openai-whisper"""
    try:
        subprocess.run(
            ["conda", "run", "-n", "whisper", "pip", "show", "openai-whisper"],
            capture_output=True, check=True
        )
        return True
    except (subprocess.CalledProcessError, FileNotFoundError):
        return False


def check_environment() -> dict:
    """检查所有依赖"""
    results = {}

    checks = [
        ("conda", ["conda", "--version"], "brew install miniforge && conda init zsh"),
        ("yt-dlp", ["yt-dlp", "--version"], "brew install yt-dlp"),
        ("ffmpeg", ["ffmpeg", "-version"], "brew install ffmpeg"),
    ]

    for name, cmd, hint in checks:
        results[name] = {"ok": run_silent(cmd), "hint": hint}

    results["conda:whisper"] = {
        "ok": check_conda_env("whisper"),
        "hint": "conda create -n whisper python=3.10 -y"
    }

    if results["conda:whisper"]["ok"]:
        results["whisper"] = {
            "ok": check_whisper_in_conda(),
            "hint": "conda run -n whisper pip install openai-whisper"
        }
    else:
        results["whisper"] = {"ok": False, "hint": "先创建 conda:whisper 环境"}

    results["ANTHROPIC_API_KEY"] = {
        "ok": bool(os.environ.get("ANTHROPIC_API_KEY")),
        "hint": "export ANTHROPIC_API_KEY='your-key'  # 添加到 ~/.zshrc"
    }

    return results


def print_check_results(results: dict) -> list[str]:
    """打印检测结果，返回失败项"""
    print("\n🔍 环境检测\n" + "─" * 45)

    failed = []
    for name, status in results.items():
        icon = "✅" if status["ok"] else "❌"
        print(f"  {icon} {name}")
        if not status["ok"]:
            failed.append(name)

    print("─" * 45)
    return failed


def prompt_install(results: dict, failed: list[str]) -> bool:
    """提示用户处理缺失依赖"""
    if not failed:
        print("✅ 环境检测通过\n")
        return True

    print(f"\n⚠️  检测到 {len(failed)} 个问题:\n")
    for name in failed:
        print(f"   • {name}")
        print(f"     👉 {results[name]['hint']}\n")

    print("请选择:")
    print("  [i] 显示安装命令")
    print("  [c] 忽略继续（可能出错）")
    print("  [q] 退出")

    while True:
        choice = input("\n请输入选项 [i/c/q]: ").strip().lower()

        if choice == 'q':
            print("👋 已退出")
            return False
        elif choice == 'i':
            print("\n📋 请依次执行以下命令:\n" + "─" * 45)
            for name in failed:
                print(f"# {name}")
                print(f"{results[name]['hint']}\n")
            print("─" * 45 + "\n安装完成后请重新运行脚本")
            return False
        elif choice == 'c':
            print("⚠️  继续执行，可能遇到错误...\n")
            return True


def ensure_environment() -> bool:
    """环境检测主入口"""
    results = check_environment()
    failed = print_check_results(results)
    return prompt_install(results, failed)
