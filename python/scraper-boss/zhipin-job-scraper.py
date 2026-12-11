#!/usr/bin/env python3
"""zhipin-job-scraper.py — BOSS 直聘抓取兼容入口（转发到 CDP 脚本）

【本文件即说明书】可单独说明意图；真正抓取在同目录 zhipin-cdp-scraper.mjs。

意图:
  旧版纯 requests 方案在 Boss 风控下易触发 code 35/36/37，已废弃。
  本文件仅把参数转发给 Node CDP 脚本。

依赖:
  - Node.js（node 在 PATH）
  - 同目录 zhipin-cdp-scraper.mjs
  - browser-tools（puppeteer-core）与已登录的 Chrome :9222
    见: node ../../skills/browser-tools/browser-start.js --profile

用法:
  python3 zhipin-job-scraper.py --check
  python3 zhipin-job-scraper.py --category frontend --pages 2
  # 等价于直接: node zhipin-cdp-scraper.mjs ...

故障:
  · 找不到 zhipin-cdp-scraper.mjs → 保持与本文件同目录
  · 需要安装 Node.js → 安装 node 后再跑
  · CDP/登录问题 → 见 zhipin-cdp-scraper.mjs 文件头说明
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
