"""AI 对话运行时设置：API Key 与 AI 按钮可见性。

和 `auth/admin.json` 并列放在 `data/auth/chat.json`，不入库密码文件，
避免改动现有密码读写逻辑。API Key 只存哈希校验用的 key 本身（pbkdf2
不适合可逆读取，这里是服务端自己存自己的上游凭证，明文即可——文件已在
独立仓库 dev-anki 里，不在主仓）。
"""

from __future__ import annotations

import json
import os
import threading
from pathlib import Path
from typing import Any

from app.core.config import settings

_lock = threading.Lock()


def _path() -> Path:
    return settings.data_dir / "auth" / "chat.json"


def _default() -> dict[str, Any]:
    # 页面内 AI 悬浮按钮默认关闭；顶部导航的 AI 入口不受这个开关影响。
    return {"api_key": "", "ai_button_visible": False}


def _read() -> dict[str, Any]:
    try:
        raw = _path().read_text(encoding="utf-8")
        record = json.loads(raw)
    except (FileNotFoundError, OSError, json.JSONDecodeError, UnicodeDecodeError):
        return _default()
    if not isinstance(record, dict):
        return _default()
    defaults = _default()
    # 缺失字段用默认值补齐，保证向前兼容。
    for key, value in defaults.items():
        if key not in record:
            record[key] = value
    # 类型校验。
    api_key = record.get("api_key")
    if not isinstance(api_key, str):
        record["api_key"] = ""
    visible = record.get("ai_button_visible")
    if not isinstance(visible, bool):
        record["ai_button_visible"] = False
    return record


def load() -> dict[str, Any]:
    """读 chat settings。缺失或损坏时返回默认值。"""
    return _read()


def has_api_key() -> bool:
    """文件里是否存了 API Key（空字符串视为未设置）。"""
    value = _read().get("api_key", "")
    return bool(value) if isinstance(value, str) else False


def ai_button_visible() -> bool:
    value = _read().get("ai_button_visible", False)
    return bool(value)


def save(api_key: str | None, ai_button_visible: bool) -> None:
    """原子写入 chat settings。

    `api_key=None` 表示保留原值（后台表单提交时用户没改 key 字段）。
    传入空字符串则清空。
    """
    current = _read()
    new_record = {
        "api_key": api_key.strip() if api_key is not None else current["api_key"],
        "ai_button_visible": bool(ai_button_visible),
    }
    path = _path()
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(f"{path.name}.tmp")
    with _lock:
        tmp.write_text(json.dumps(new_record, ensure_ascii=False, indent=2), encoding="utf-8")
        os.replace(tmp, path)
