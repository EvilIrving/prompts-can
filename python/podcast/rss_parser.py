"""RSS 解析模块 - 提取播客音频链接"""

import feedparser
from typing import List, Dict, Optional
from datetime import datetime


def parse_rss(rss_url: str) -> List[Dict]:
    """
    解析 RSS feed，返回所有条目
    
    Args:
        rss_url: RSS 订阅源 URL
    
    Returns:
        包含音频信息的列表
    """
    feed = feedparser.parse(rss_url)
    
    episodes = []
    for entry in feed.entries:
        # 提取音频链接（enclosure 或 link）
        audio_url = None
        
        # 优先查找 enclosure（标准播客格式）
        if hasattr(entry, 'enclosures') and entry.enclosures:
            for enclosure in entry.enclosures:
                if hasattr(enclosure, 'type') and 'audio' in enclosure.type:
                    audio_url = enclosure.href
                    break
        
        # 如果没有 enclosure，尝试从 link 提取
        if not audio_url and hasattr(entry, 'link'):
            audio_url = entry.link
        
        # 提取标题
        title = entry.title if hasattr(entry, 'title') else "无标题"
        
        # 提取发布时间
        published = None
        if hasattr(entry, 'published_parsed') and entry.published_parsed:
            try:
                published = datetime(*entry.published_parsed[:6])
            except:
                pass
        
        episodes.append({
            "title": title,
            "audio_url": audio_url,
            "published": published,
            "summary": entry.summary if hasattr(entry, 'summary') else "",
            "link": entry.link if hasattr(entry, 'link') else ""
        })
    
    return episodes


def get_latest_episode(rss_url: str) -> Optional[Dict]:
    """获取最新一期播客"""
    episodes = parse_rss(rss_url)
    return episodes[0] if episodes else None


def get_episode_by_index(rss_url: str, index: int = 0) -> Optional[Dict]:
    """
    获取指定索引的播客
    
    Args:
        rss_url: RSS 订阅源 URL
        index: 索引（0=最新，1=倒数第二...）
    
    Returns:
        播客信息字典
    """
    episodes = parse_rss(rss_url)
    if index < 0 or index >= len(episodes):
        return None
    return episodes[index]
