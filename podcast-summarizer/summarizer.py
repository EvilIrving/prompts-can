"""AI 总结模块 - Claude API 两阶段分析"""

import json
import os
import re
import urllib.request
from pathlib import Path


def call_claude(prompt: str, max_tokens: int = 320000) -> str:
    """使用标准库调用 Claude API（零依赖）"""

    api_key = os.environ.get("ANTHROPIC_API_KEY")
    if not api_key:
        raise ValueError("ANTHROPIC_API_KEY 未设置")

    url = "https://api.longcat.chat/anthropic/v1/messages"

    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {api_key}",
    }

    data = {
        "model": "LongCat-Flash-Lite",
        "max_tokens": max_tokens,
        "messages": [{"role": "user", "content": prompt}]
    }

    req = urllib.request.Request(
        url,
        data=json.dumps(data).encode('utf-8'),
        headers=headers,
        method='POST'
    )

    try:
        with urllib.request.urlopen(req, timeout=300) as response:
            result = json.loads(response.read().decode('utf-8'))
            return result["content"][0]["text"]
    except urllib.error.HTTPError as e:
        error_body = e.read().decode('utf-8')
        raise RuntimeError(f"API 错误 {e.code}: {error_body}")


def analyze(transcript_path: str) -> Path:
    """
    两阶段 AI 处理：分析内容 → 定制化处理

    Args:
        transcript_path: 转录文本文件路径

    Returns:
        总结文件路径
    """
    with open(transcript_path, 'r') as f:
        transcript = f.read()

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
（一句话说明为什么选择这个策略，根据内容特点决定：是逐段翻译、提炼观点、结构化笔记、还是其他方式））

<prompt>
（用于处理全文的具体指令，要求输出中文。长度大约 300字上下。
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

    return output_path
