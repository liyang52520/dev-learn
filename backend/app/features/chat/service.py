"""AI 对话设置：API Key 的读取与解析。

router 只调这里，不直接碰 `repository`——分层约定要求 router → service → repository。
Key 只在服务端流转，任何对外响应都只能给出「有没有」。
"""

from __future__ import annotations

from app.core.config import settings
from app.features.chat import repository


def has_api_key() -> bool:
    """是否已配置可用的 Key（环境变量或后台保存的都算）。"""
    return bool(resolve_api_key())


def resolve_api_key() -> str:
    """解析实际生效的 API Key：环境变量优先，否则读后台保存的文件。"""
    if settings.deepseek_api_key:
        return settings.deepseek_api_key.strip()
    value = repository.load().get("api_key", "")
    return value.strip() if isinstance(value, str) else ""


def save_api_key(api_key: str | None) -> None:
    """保存 Key。`None` 表示保留原值，空字符串表示清空。"""
    repository.save(api_key)
