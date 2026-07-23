#!/usr/bin/env python3
"""兼容入口：实际抓取已改为 Chrome CDP（见 zhipin-cdp-scraper.mjs）。

旧版纯 requests 方案在当前 Boss 风控下极易触发 code 35/36/37，不再维护。
"""

from __future__ import annotations

import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
NODE_SCRIPT = ROOT / "zhipin-cdp-scraper.mjs"


def main() -> int:
    if not NODE_SCRIPT.exists():
        print(f"找不到 {NODE_SCRIPT}", file=sys.stderr)
        return 1

    node = shutil.which("node")
    if not node:
        print("需要安装 Node.js 才能运行 CDP 抓取脚本", file=sys.stderr)
        return 1

    cmd = [node, str(NODE_SCRIPT), *sys.argv[1:]]
    print("转发到:", " ".join(cmd))
    return subprocess.call(cmd)


if __name__ == "__main__":
    raise SystemExit(main())
