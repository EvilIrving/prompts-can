#!/usr/bin/env python3
"""
Claude API wrapper module
Uses only standard library (urllib, json) for zero dependencies
"""

import os
import json
import urllib.request


def call_claude(prompt: str, max_tokens: int = 4096) -> str:
    """使用标准库调用 Claude API（零依赖）"""

    api_key = os.environ.get("ANTHROPIC_API_KEY")
    if not api_key:
        raise ValueError("ANTHROPIC_API_KEY 未设置")

    url = "https://api.longcat.chat/anthropic/v1/messages"

    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {api_key}",
        "anthropic-version": "2023-06-01"
    }

    data = {
        "model": "LongCat-Flash-Chat",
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
