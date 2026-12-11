"""全站守卫与错误信封：这是站点唯一的安全边界，必须逐条断言。

守卫规则写错会直接导致「整站裸奔」或「登录页自己 401」，而它此前零测试覆盖。
"""

from __future__ import annotations

from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from app.core import security
from app.core.config import settings
from app.core.errors import AppError, install_error_handlers


def _register_blog_routes(app: FastAPI) -> None:
    @app.get("/api/posts")
    def posts() -> dict[str, str]:
        return {"ok": "posts"}

    @app.get("/api/posts/{slug}")
    def post_detail(slug: str) -> dict[str, str]:
        return {"ok": slug}

    @app.get("/api/blog/tags/{tag}")
    def blog_tag(tag: str) -> dict[str, str]:
        return {"ok": tag}

    @app.post("/api/blog/tags/{tag}")
    def blog_tag_write(tag: str) -> dict[str, str]:
        return {"ok": tag}


def _register_private_routes(app: FastAPI) -> None:
    @app.get("/api/study")
    def study_index() -> dict[str, str]:
        return {"ok": "study"}

    @app.get("/api/search")
    def search() -> dict[str, str]:
        return {"ok": "search"}

    @app.post("/api/review/answer", dependencies=[Depends(security.check_origin)])
    def answer() -> dict[str, str]:
        return {"ok": "answered"}

    @app.get("/images/a.png")
    def image() -> dict[str, str]:
        return {"ok": "image"}

    @app.get("/study/topic-01/a.png")
    def study_image() -> dict[str, str]:
        return {"ok": "study-image"}

    @app.get("/study/topic-01")
    def study_page() -> dict[str, str]:
        return {"ok": "study-page"}


def _register_error_routes(app: FastAPI) -> None:
    @app.get("/api/boom")
    def boom() -> dict[str, str]:
        raise AppError("出错了", code="teapot", status=418, fields={"x": "y"})

    @app.get("/api/crash")
    def crash() -> dict[str, str]:
        raise RuntimeError("boom")


@pytest.fixture()
def app() -> FastAPI:
    instance = FastAPI()
    install_error_handlers(instance)
    security.install_site_guard(instance)

    @instance.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    _register_blog_routes(instance)
    _register_private_routes(instance)
    _register_error_routes(instance)
    return instance


@pytest.fixture()
def anonymous(app: FastAPI) -> TestClient:
    security.login_limiter.reset("testclient")
    return TestClient(app, raise_server_exceptions=False)


@pytest.fixture()
def logged_in(app: FastAPI) -> Iterator[TestClient]:
    client = TestClient(app, raise_server_exceptions=False)
    client.cookies.set(settings.cookie_name, security.issue_token())
    yield client
    client.cookies.clear()


def test_public_endpoints_are_reachable_without_login(anonymous: TestClient) -> None:
    """健康检查必须免登录，否则部署验证脚本自己就 401。"""
    assert anonymous.get("/api/health").status_code == 200


def test_blog_read_is_public(anonymous: TestClient) -> None:
    """博客是唯一公开面：文章、详情与归档/标签/分类都不需要登录。"""
    assert anonymous.get("/api/posts").status_code == 200
    assert anonymous.get("/api/posts/hello-world").status_code == 200
    assert anonymous.get("/api/blog/tags/JVM").status_code == 200


def test_blog_write_still_requires_login(anonymous: TestClient) -> None:
    """放开的是只读：同前缀的写请求仍必须登录。"""
    assert anonymous.post("/api/blog/tags/JVM").status_code == 401


def test_private_data_api_requires_login(anonymous: TestClient) -> None:
    """题库、搜索等数据接口不能跟着博客一起放开。"""
    for path in ("/api/study", "/api/search"):
        response = anonymous.get(path)
        assert response.status_code == 401
        body = response.json()
        assert body["error"]["code"] == "unauthorized"
        assert body["error"]["message"] == "请先登录"


def test_write_api_requires_login(anonymous: TestClient) -> None:
    assert anonymous.post("/api/review/answer").status_code == 401


def test_blog_images_are_public(anonymous: TestClient) -> None:
    """文章配图与头像匿名可读，否则公开的博客页会是破图。"""
    assert anonymous.get("/images/a.png").status_code == 200


def test_image_write_still_requires_login(anonymous: TestClient) -> None:
    """放开的只是只读资源：非 GET/HEAD 的 /images 请求仍被守卫拦下。"""
    assert anonymous.post("/images/a.png").status_code == 401


def test_study_images_require_login(anonymous: TestClient) -> None:
    """`/study/**` 既放截图也放前端路由：只有图片要登录。"""
    assert anonymous.get("/study/topic-01/a.png").status_code == 401


def test_study_pages_stay_public(anonymous: TestClient) -> None:
    """前端路由不能被守卫拦掉，否则学习页刷新会 401。"""
    assert anonymous.get("/study/topic-01").status_code == 200


def test_logged_in_can_read(logged_in: TestClient) -> None:
    assert logged_in.get("/api/posts").status_code == 200


def test_cross_origin_write_is_rejected(logged_in: TestClient) -> None:
    """CSRF：带 cookie 的跨站写请求必须 403。"""
    response = logged_in.post(
        "/api/review/answer",
        headers={"origin": "https://evil.example", "host": "testserver"},
    )
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "forbidden"


def test_same_origin_write_is_allowed(logged_in: TestClient) -> None:
    response = logged_in.post(
        "/api/review/answer",
        headers={"origin": "http://testserver", "host": "testserver"},
    )
    assert response.status_code == 200


def test_app_error_envelope(logged_in: TestClient) -> None:
    response = logged_in.get("/api/boom")
    assert response.status_code == 418
    assert response.json() == {
        "error": {"code": "teapot", "message": "出错了", "fields": {"x": "y"}}
    }


def test_unexpected_error_is_not_leaked(logged_in: TestClient) -> None:
    response = logged_in.get("/api/crash")
    assert response.status_code == 500
    body = response.json()
    assert body["error"]["code"] == "internal_error"
    assert "boom" not in body["error"]["message"]


def test_token_roundtrip() -> None:
    token = security.issue_token()
    assert security.verify_token(token) is True
    assert security.verify_token(None) is False
    assert security.verify_token("garbage") is False


def test_login_limiter_locks_after_failures() -> None:
    limiter = security.LoginLimiter(max_failures=2, lock_seconds=60)
    limiter.check("ip")
    limiter.fail("ip")
    limiter.check("ip")
    limiter.fail("ip")
    with pytest.raises(AppError) as caught:
        limiter.check("ip")
    assert caught.value.code == "rate_limited"
    assert caught.value.status == 429


def test_login_limiter_reset_clears_failures() -> None:
    limiter = security.LoginLimiter(max_failures=1, lock_seconds=60)
    limiter.fail("ip")
    with pytest.raises(AppError):
        limiter.check("ip")
    limiter.reset("ip")
    limiter.check("ip")  # 不抛错


def test_safe_join_rejects_traversal(tmp_path: Path) -> None:
    from app.core.paths import safe_join

    assert safe_join(tmp_path, "ok.md").name == "ok.md"
    for bad in ("..", "../x", ".hidden", "a/b", ""):
        with pytest.raises(ValueError):
            safe_join(tmp_path, bad)
