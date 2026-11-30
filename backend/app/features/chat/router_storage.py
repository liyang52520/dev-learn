"""会话与附件的 HTTP 接口：路径与响应语义对齐 chat-demo 的 /api/storage。"""

from __future__ import annotations

import json
from typing import Any

from fastapi import APIRouter, Query, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse, JSONResponse, Response

from app.core.config import settings
from app.core.security import check_origin
from app.features.chat.storage import (
    FILE_LIMIT,
    SESSION_LIMIT,
    ChatStorage,
    ChatStorageError,
    is_valid_id,
)

router = APIRouter(prefix="/api/chat/storage", include_in_schema=False)
storage = ChatStorage(settings.chat_dir)

_NO_STORE = {"cache-control": "no-store"}


def _error(code: str, status: int) -> JSONResponse:
    return JSONResponse({"error": code}, status_code=status, headers=_NO_STORE)


def _empty() -> Response:
    return Response(status_code=204, headers=_NO_STORE)


def _require_id(value: str) -> str:
    if not is_valid_id(value):
        raise ChatStorageError("invalid-id")
    return value


async def _read_json(request: Request, limit: int) -> Any:
    body = await request.body()
    if len(body) > limit:
        raise ChatStorageError("too-large", status=413)
    try:
        return json.loads(body)
    except ValueError as error:
        raise ChatStorageError("invalid-json") from error


@router.get("/sessions")
def list_sessions() -> list[dict[str, Any]]:
    return storage.list_sessions()


@router.get("/sessions/{session_id}")
def get_session(session_id: str) -> JSONResponse:
    session = storage.get_session(_require_id(session_id))
    if session is None:
        return _error("not-found", 404)
    return JSONResponse(session, headers=_NO_STORE)


@router.put("/sessions/{session_id}")
async def put_session(session_id: str, request: Request) -> Response:
    check_origin(request)
    _require_id(session_id)
    session = await _read_json(request, SESSION_LIMIT)
    if not isinstance(session, dict):
        raise ChatStorageError("invalid-session")
    await run_in_threadpool(storage.put_session, session_id, session)
    return _empty()


@router.patch("/sessions/{session_id}")
async def rename_session(session_id: str, request: Request) -> Response:
    check_origin(request)
    _require_id(session_id)
    body = await _read_json(request, SESSION_LIMIT)
    title = body.get("title") if isinstance(body, dict) else None
    if not isinstance(title, str):
        raise ChatStorageError("invalid-title")
    await run_in_threadpool(storage.rename_session, session_id, title)
    return _empty()


@router.delete("/sessions/{session_id}")
def delete_session(session_id: str, request: Request) -> Response:
    check_origin(request)
    storage.delete_session(_require_id(session_id))
    return _empty()


@router.get("/files/{file_id}")
def get_file(file_id: str) -> Response:
    _require_id(file_id)
    target = storage.file_location(file_id)
    if not target.is_file():
        return _error("not-found", 404)
    return FileResponse(
        target,
        media_type=storage.read_file_type(file_id) or "application/octet-stream",
        headers=_NO_STORE,
    )


async def _receive_file(request: Request, file_id: str, staging: bool) -> None:
    temporary = storage.temp_path()
    size = 0
    try:
        with temporary.open("wb") as handle:
            async for chunk in request.stream():
                size += len(chunk)
                if size > FILE_LIMIT:
                    raise ChatStorageError("too-large", status=413)
                await run_in_threadpool(handle.write, chunk)
        content_type = request.query_params.get("type", "")
        await run_in_threadpool(storage.save_file, file_id, temporary, content_type, staging)
    finally:
        temporary.unlink(missing_ok=True)


@router.put("/files/{file_id}")
async def put_file(file_id: str, request: Request, type: str = Query("")) -> Response:
    check_origin(request)
    _require_id(file_id)
    await _receive_file(request, file_id, staging=False)
    return _empty()


@router.post("/staging/clear")
async def clear_staging(request: Request) -> Response:
    check_origin(request)
    await run_in_threadpool(storage.clear_staging)
    return _empty()


@router.put("/staging/sessions/{session_id}")
async def put_staging_session(session_id: str, request: Request) -> Response:
    check_origin(request)
    _require_id(session_id)
    session = await _read_json(request, SESSION_LIMIT)
    if not isinstance(session, dict):
        raise ChatStorageError("invalid-session")
    await run_in_threadpool(storage.put_staging_session, session_id, session)
    return _empty()


@router.put("/staging/files/{file_id}")
async def put_staging_file(file_id: str, request: Request, type: str = Query("")) -> Response:
    check_origin(request)
    _require_id(file_id)
    await _receive_file(request, file_id, staging=True)
    return _empty()


@router.post("/staging/file-types")
async def update_staging_file_types(request: Request) -> Response:
    check_origin(request)
    body = await _read_json(request, SESSION_LIMIT)
    entries = body.get("types") if isinstance(body, dict) else None
    if not isinstance(entries, list):
        raise ChatStorageError("invalid-types")
    await run_in_threadpool(storage.update_staging_file_types, entries)
    return _empty()


@router.post("/staging/commit")
async def commit_staging(request: Request) -> JSONResponse:
    check_origin(request)
    summaries = await run_in_threadpool(storage.commit_staging)
    return JSONResponse(summaries, headers=_NO_STORE)
