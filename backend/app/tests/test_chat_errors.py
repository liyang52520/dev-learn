"""对话存储的错误信封：必须与全站 AppError 同形。

历史问题：`ChatStorageError` 只返回 `{"error": "code"}`（字符串），而前端统一读
`error.message`，于是界面上会把整段 JSON 当成错误文案展示出来。
"""

from __future__ import annotations

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.core import security
from app.core.config import settings
from app.core.errors import install_error_handlers
from app.features.chat import error_messages, storage
from app.main import _install_chat_errors


@pytest.fixture()
def client() -> TestClient:
    app = FastAPI()
    install_error_handlers(app)
    _install_chat_errors(app)
    security.install_site_guard(app)

    @app.get("/boom/{code}")
    def boom(code: str) -> dict[str, str]:
        status = 413 if code == "too-large" else 400
        raise storage.ChatStorageError(code, status=status)

    instance = TestClient(app, raise_server_exceptions=False)
    instance.cookies.set(settings.cookie_name, security.issue_token())
    return instance


def test_error_envelope_has_message(client: TestClient) -> None:
    response = client.get("/boom/invalid-id")
    assert response.status_code == 400
    body = response.json()
    assert body["error"]["code"] == "invalid-id"
    assert body["error"]["message"] == "会话或附件的标识不合法"
    assert body["error"]["fields"] == {}


def test_too_large_keeps_status(client: TestClient) -> None:
    response = client.get("/boom/too-large")
    assert response.status_code == 413
    assert response.json()["error"]["code"] == "too-large"


def test_unknown_code_still_has_message(client: TestClient) -> None:
    """新加的 code 忘了配文案时也要有可读提示，不能退化成空字符串。"""
    response = client.get("/boom/some-new-code")
    body = response.json()
    assert body["error"]["code"] == "some-new-code"
    assert body["error"]["message"]


def test_every_known_code_has_message() -> None:
    """error_messages 覆盖所有实际抛出的 code，避免漏配。"""
    import re
    from pathlib import Path

    root = Path(__file__).resolve().parents[1] / "features" / "chat"
    codes: set[str] = set()
    for path in root.glob("*.py"):
        codes.update(re.findall(r'ChatStorageError\("([a-z-]+)"', path.read_text(encoding="utf-8")))
    assert codes, "没有扫描到任何 code，测试本身失效了"
    missing = codes - set(error_messages.MESSAGES)
    assert not missing, f"这些 code 缺少中文提示：{sorted(missing)}"
