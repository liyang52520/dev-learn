"""DeepSeek 上游代理：登录后流式转发，API Key 只留在服务端。"""

from __future__ import annotations

import re
from collections.abc import AsyncIterator

import httpx
from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse, StreamingResponse

from app.core.config import settings
from app.core.security import check_origin
from app.features.chat import repository as chat_repo

router = APIRouter(prefix="/api/chat/proxy", include_in_schema=False)

# 只放行聊天、附件与语音实际用到的接口。
_ALLOWED_PATHS = (
    re.compile(r"^/models$"),
    re.compile(r"^/anthropic/v1/"),
    re.compile(r"^/v1/tools/"),
)
_HOP_BY_HOP = {
    "connection",
    "keep-alive",
    "proxy-authenticate",
    "proxy-authorization",
    "te",
    "trailer",
    "transfer-encoding",
    "upgrade",
}
_DROP_REQUEST_HEADERS = {
    "host",
    "cookie",
    "origin",
    "referer",
    "content-length",
}
_DROP_RESPONSE_HEADERS = {
    "set-cookie",
    "content-length",
    "content-type",
    "transfer-encoding",
    "connection",
    "keep-alive",
}
_TIMEOUT = httpx.Timeout(connect=15.0, read=None, write=None, pool=None)


def normalize_path(path: str) -> str:
    """把路径归一化并拒绝 ..，避免借代理访问上游的其他路径。"""
    parts = [part for part in path.split("/") if part not in ("", ".")]
    if any(part == ".." for part in parts):
        return ""
    return "/" + "/".join(parts)


def is_allowed(path: str) -> bool:
    return any(pattern.search(path) for pattern in _ALLOWED_PATHS)


def _resolve_api_key() -> str:
    """解析实际生效的 API Key：环境变量优先，否则读后台保存的文件。"""
    if settings.deepseek_api_key:
        return settings.deepseek_api_key
    value = chat_repo.load().get("api_key", "")
    if isinstance(value, str):
        return value.strip()
    return ""


def _request_headers(request: Request, api_key: str) -> dict[str, str]:
    headers = {
        name: value
        for name, value in request.headers.items()
        if name.lower() not in _HOP_BY_HOP and name.lower() not in _DROP_REQUEST_HEADERS
    }
    headers["x-api-key"] = api_key
    headers["authorization"] = f"Bearer {api_key}"
    return headers


def _response_headers(upstream: httpx.Response) -> dict[str, str]:
    return {
        name: value
        for name, value in upstream.headers.items()
        if name.lower() not in _DROP_RESPONSE_HEADERS
    }


async def _stream(client: httpx.AsyncClient, upstream: httpx.Response) -> AsyncIterator[bytes]:
    try:
        async for chunk in upstream.aiter_raw():
            yield chunk
    finally:
        await upstream.aclose()
        await client.aclose()


@router.api_route(
    "/{path:path}", methods=["GET", "POST", "PUT", "PATCH", "DELETE"], response_model=None
)
async def proxy(path: str, request: Request) -> StreamingResponse | JSONResponse:
    api_key = _resolve_api_key()
    if not api_key:
        return JSONResponse(
            {
                "error": {
                    "message": "AI 服务未配置 API Key，请在后台「AI 设置」中填入，或设置 DEEPSEEK_API_KEY 环境变量。"
                }
            },
            status_code=503,
        )
    if request.method not in {"GET", "HEAD", "OPTIONS"}:
        check_origin(request)
    target = normalize_path(path)
    if not target or not is_allowed(target):
        return JSONResponse({"error": {"message": "not-found"}}, status_code=404)

    query = request.url.query
    url = f"{settings.deepseek_api_origin}{target}{f'?{query}' if query else ''}"
    client = httpx.AsyncClient(timeout=_TIMEOUT, follow_redirects=False)
    try:
        upstream_request = client.build_request(
            request.method,
            url,
            headers=_request_headers(request, api_key),
            content=request.stream(),
        )
        upstream = await client.send(upstream_request, stream=True)
    except httpx.HTTPError:
        await client.aclose()
        return JSONResponse(
            {"error": {"message": "上游服务暂时不可用，请稍后重试"}},
            status_code=502,
        )

    return StreamingResponse(
        _stream(client, upstream),
        status_code=upstream.status_code,
        headers=_response_headers(upstream),
        media_type=upstream.headers.get("content-type"),
    )
