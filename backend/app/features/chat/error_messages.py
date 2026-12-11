"""对话存储错误的读者可见文案。

前端只认 `error.message`，只给 code 会让界面把整段 JSON 当成错误文案展示。
新增 code 时必须在这里补一条——`tests/test_chat_errors.py` 会扫描所有
`ChatStorageError("…")` 的调用点并断言覆盖完整。
"""

from __future__ import annotations

MESSAGES = {
    "invalid-id": "会话或附件的标识不合法",
    "invalid-json": "请求内容不是合法的 JSON",
    "invalid-session": "会话数据格式不正确",
    "invalid-title": "会话标题不合法",
    "invalid-types": "附件类型不在允许范围内",
    "too-large": "内容超出大小上限",
}

_FALLBACK = "对话数据保存失败"


def get(code: str) -> str:
    return MESSAGES.get(code, _FALLBACK)
