"""代理只允许访问约定路径，且拒绝路径穿越。"""

from __future__ import annotations

from app.features.chat.router_proxy import is_allowed, normalize_path


def test_normalize_path() -> None:
    assert normalize_path("anthropic/v1/messages") == "/anthropic/v1/messages"
    assert normalize_path("/anthropic//v1/messages") == "/anthropic/v1/messages"
    assert normalize_path("anthropic/v1/../../admin") == ""
    assert normalize_path("") == "/"


def test_allowed_paths() -> None:
    assert is_allowed("/models")
    assert is_allowed("/anthropic/v1/messages")
    assert is_allowed("/v1/tools/upload")
    assert not is_allowed("/admin")
    assert not is_allowed("/anthropic/v2/messages")
