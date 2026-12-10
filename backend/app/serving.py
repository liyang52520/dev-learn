"""生产环境的静态资源与 SPA 回退。"""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from starlette.middleware.gzip import GZipMiddleware

from app.core.config import settings
from app.core.errors import error_body
from app.core.paths import safe_join


def mount_site(app: FastAPI) -> None:
    # 上传图跟随博客内容存放，URL 仍保持 /images/uploads/…；
    # 更具体的挂载必须先注册，否则会被 /images 吞掉。
    uploads = settings.blog_assets_dir / "images" / "uploads"
    app.mount(
        "/images/uploads",
        StaticFiles(directory=uploads, check_dir=False),
        name="uploads",
    )
    images = settings.public_dir / "images"
    if images.is_dir():
        app.mount("/images", StaticFiles(directory=images), name="images")
    assets = settings.dist_dir / "assets"
    if assets.is_dir():
        app.mount("/assets", StaticFiles(directory=assets), name="assets")
    _mount_disguise(app, settings.dist_dir / "disguise" / "index.html")
    _mount_spa(app)
    app.add_middleware(GZipMiddleware, minimum_size=1024)
    app.middleware("http")(_immutable_assets)


def _mount_disguise(app: FastAPI, index_file: Path) -> None:
    """伪装页是独立入口，也要像单页应用一样回退：`/disguise/chat/<会话>` 刷新不能 404。"""
    if not index_file.is_file():
        return
    root = index_file.parent

    @app.get("/disguise", include_in_schema=False, response_model=None)
    @app.get("/disguise/{path:path}", include_in_schema=False, response_model=None)
    def disguise(path: str = "") -> FileResponse:
        target = _disguise_file(root, path)
        if target is not None:
            return FileResponse(target, headers={"cache-control": "public, max-age=604800"})
        return FileResponse(index_file, headers={"cache-control": "no-cache"})


def _disguise_file(root: Path, path: str) -> Path | None:
    parts = [part for part in path.split("/") if part]
    if not parts:
        return None
    try:
        target = safe_join(root, *parts)
    except ValueError:
        return None
    return target if target.is_file() else None


def _mount_spa(app: FastAPI) -> None:
    index_file = settings.dist_dir / "index.html"

    # 站点图标在 dist 根目录，必须单独返回，否则会被 SPA 回退成 HTML。
    for name, media_type in _ROOT_ICONS.items():
        app.get(f"/{name}", include_in_schema=False, response_model=None)(
            _icon_route(name, media_type)
        )

    @app.get("/study/{path:path}", include_in_schema=False, response_model=None)
    def study_asset(path: str) -> FileResponse | JSONResponse:
        """`/study/**` 既放笔记截图，也放前端路由，只能按文件是否存在分流。"""
        target = _study_file(path)
        if target is not None:
            return FileResponse(target, headers={"cache-control": "public, max-age=604800"})
        return _spa_response(index_file)

    @app.get("/{path:path}", include_in_schema=False, response_model=None)
    def spa(path: str) -> FileResponse | JSONResponse:
        if path.startswith(("api/", "assets/")):
            return JSONResponse(error_body("not_found", "接口不存在"), status_code=404)
        if path in _GONE_ICONS:
            # 旧图标已换成 PNG/ICO；缓存里残留的链接不该拿到一份 HTML。
            return JSONResponse(error_body("not_found", "资源不存在"), status_code=404)
        return _spa_response(index_file)


_ROOT_ICONS = {
    "favicon.ico": "image/x-icon",
    "favicon-32x32.png": "image/png",
    "favicon-192x192.png": "image/png",
    "apple-touch-icon.png": "image/png",
    # 页面内的品牌标记，与标签页图标同源。
    "brand-mark.png": "image/png",
    # Web App Manifest 里声明的「添加到主屏幕」图标。
    "favicon-512x512.png": "image/png",
    "favicon-maskable-512x512.png": "image/png",
    # manifest 本身也放 dist 根目录，同样不能被 SPA 回退成 HTML。
    "manifest.webmanifest": "application/manifest+json",
}

# 已下线的站点图标：浏览器缓存里可能还留着旧链接。
_GONE_ICONS = {"favicon.svg"}


def _icon_route(name: str, media_type: str) -> Callable[[], FileResponse | JSONResponse]:
    """图标按文件名分路由；文件缺失时仍回 SPA，避免部署漏构建直接 404。"""

    def handler() -> FileResponse | JSONResponse:
        icon = settings.dist_dir / name
        if icon.is_file():
            return FileResponse(
                icon,
                media_type=media_type,
                headers={"cache-control": "public, max-age=86400"},
            )
        return _spa_response(settings.dist_dir / "index.html")

    return handler


_IMAGE_SUFFIXES = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"}


def _study_file(path: str) -> Path | None:
    parts = [part for part in path.split("/") if part]
    if not parts:
        return None
    try:
        target = safe_join(settings.study_dir, *parts)
    except ValueError:
        return None
    if target.suffix.lower() not in _IMAGE_SUFFIXES:
        return None
    return target if target.is_file() else None


def _spa_response(index_file: Path) -> FileResponse | JSONResponse:
    if index_file.is_file():
        return FileResponse(index_file, headers={"cache-control": "no-cache"})
    return JSONResponse(
        error_body("not_built", "前端尚未构建：请在 frontend 目录执行 npm run build"),
        status_code=503,
    )


async def _immutable_assets(
    request: Request, call_next: Callable[[Request], Awaitable[Response]]
) -> Response:
    response = await call_next(request)
    if request.url.path.startswith("/assets/"):
        response.headers["cache-control"] = "public, max-age=31536000, immutable"
    return response
