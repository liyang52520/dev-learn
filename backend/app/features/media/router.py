"""上传接口。"""

from __future__ import annotations

from fastapi import APIRouter, Depends, File, UploadFile
from starlette.concurrency import run_in_threadpool

from app.core.config import settings
from app.core.pagination import ApiModel
from app.core.security import guard_admin
from app.features.media import service

router = APIRouter(prefix="/api/admin", tags=["media"], dependencies=[Depends(guard_admin)])


class UploadResponse(ApiModel):
    url: str


@router.post("/upload", response_model=UploadResponse)
async def upload(file: UploadFile = File(...)) -> UploadResponse:
    # 多读 1 字节用于判断超限，避免把超大文件整个读进内存。
    data = await file.read(settings.max_upload_bytes + 1)
    # PIL 校验与写盘都是同步阻塞操作，放到线程池里跑，别卡住事件循环
    # （单 worker 部署下，卡住事件循环等于整站卡住）。
    url = await run_in_threadpool(
        service.save_upload,
        service.original_name(file.filename or "upload"),
        file.content_type or "",
        data,
    )
    return UploadResponse(url=url)
