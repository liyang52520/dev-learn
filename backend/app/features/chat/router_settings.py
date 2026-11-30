"""后台 AI 设置接口：API Key 与 AI 按钮可见性。"""

from __future__ import annotations

from fastapi import APIRouter, Body, Depends
from pydantic import Field

from app.core.pagination import ApiModel
from app.core.security import guard_admin
from app.features.chat import repository

router = APIRouter(prefix="/api/admin/chat", tags=["admin"], dependencies=[Depends(guard_admin)])


class ChatConfig(ApiModel):
    """返回给前端的配置：key 只给有没有，不回显。"""

    has_api_key: bool
    ai_button_visible: bool


class ChatConfigUpdate(ApiModel):
    """提交给后端的配置。

    - `api_key=None` 表示用户没改 key，保留当前值；空字符串表示清空。
    - `ai_button_visible` 必填。
    """

    api_key: str | None = Field(default=None, max_length=500)
    ai_button_visible: bool


@router.get("/config", response_model=ChatConfig)
def read_config() -> ChatConfig:
    record = repository.load()
    return ChatConfig(
        has_api_key=bool(record.get("api_key")),
        ai_button_visible=record.get("ai_button_visible", False),
    )


@router.post("/config", response_model=ChatConfig)
def write_config(payload: ChatConfigUpdate = Body(...)) -> ChatConfig:
    repository.save(payload.api_key, payload.ai_button_visible)
    return ChatConfig(
        has_api_key=repository.has_api_key(),
        ai_button_visible=repository.ai_button_visible(),
    )
