"""订阅管理模块 - 管理播客订阅列表"""

import json
from pathlib import Path
from typing import List, Dict, Optional


DEFAULT_SUBSCRIPTIONS = {
    "podcasts": [
        {
            "name": "示例播客",
            "rss_url": "https://example.com/feed.xml",
            "enabled": True
        }
    ]
}


def get_subscriptions_file_path() -> Path:
    """获取订阅文件路径"""
    return Path(__file__).parent / "subscriptions.json"


def load_subscriptions() -> Dict:
    """加载订阅列表"""
    sub_file = get_subscriptions_file_path()
    if not sub_file.exists():
        # 创建默认订阅文件
        save_subscriptions(DEFAULT_SUBSCRIPTIONS)
        return DEFAULT_SUBSCRIPTIONS
    
    with open(sub_file, 'r', encoding='utf-8') as f:
        return json.load(f)


def save_subscriptions(data: Dict) -> None:
    """保存订阅列表"""
    sub_file = get_subscriptions_file_path()
    with open(sub_file, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


def list_subscriptions() -> List[Dict]:
    """列出所有订阅"""
    data = load_subscriptions()
    return data.get("podcasts", [])


def add_subscription(name: str, rss_url: str, enabled: bool = True) -> bool:
    """添加订阅"""
    data = load_subscriptions()
    
    # 检查是否已存在
    for podcast in data["podcasts"]:
        if podcast["name"] == name or podcast["rss_url"] == rss_url:
            return False
    
    data["podcasts"].append({
        "name": name,
        "rss_url": rss_url,
        "enabled": enabled
    })
    
    save_subscriptions(data)
    return True


def remove_subscription(name: str) -> bool:
    """删除订阅（按名称）"""
    data = load_subscriptions()
    original_count = len(data["podcasts"])
    
    data["podcasts"] = [
        p for p in data["podcasts"] 
        if p["name"] != name
    ]
    
    if len(data["podcasts"]) < original_count:
        save_subscriptions(data)
        return True
    return False


def get_subscription(name: str) -> Optional[Dict]:
    """获取指定订阅"""
    podcasts = list_subscriptions()
    for podcast in podcasts:
        if podcast["name"] == name:
            return podcast
    return None


def toggle_subscription(name: str) -> Optional[bool]:
    """切换订阅启用状态"""
    data = load_subscriptions()
    
    for podcast in data["podcasts"]:
        if podcast["name"] == name:
            podcast["enabled"] = not podcast["enabled"]
            save_subscriptions(data)
            return podcast["enabled"]
    
    return None


def get_enabled_subscriptions() -> List[Dict]:
    """获取所有启用的订阅"""
    podcasts = list_subscriptions()
    return [p for p in podcasts if p.get("enabled", True)]
