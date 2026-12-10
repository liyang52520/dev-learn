"""静态资源路由：根目录图标与 manifest 不能被 SPA 回退成 HTML。"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app import serving


@dataclass(frozen=True)
class _TempSettings:
    root: Path

    @property
    def dist_dir(self) -> Path:
        return self.root / "dist"

    @property
    def public_dir(self) -> Path:
        return self.root / "public"

    @property
    def blog_assets_dir(self) -> Path:
        return self.root / "blog-assets"

    @property
    def study_dir(self) -> Path:
        return self.root / "study"


@pytest.fixture()
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> TestClient:
    dist = tmp_path / "dist"
    dist.mkdir()
    (dist / "index.html").write_text("<!doctype html><title>spa</title>", encoding="utf-8")
    (dist / "manifest.webmanifest").write_text('{"name": "YG"}', encoding="utf-8")
    (dist / "favicon-512x512.png").write_bytes(b"\x89PNG\r\n\x1a\n")
    disguise = dist / "disguise"
    (disguise / "assets").mkdir(parents=True)
    (disguise / "index.html").write_text("<!doctype html><title>disguise</title>", encoding="utf-8")
    (disguise / "assets" / "disguise-abc.js").write_text("console.log(1)", encoding="utf-8")
    (tmp_path / "public" / "images").mkdir(parents=True)
    monkeypatch.setattr(serving, "settings", _TempSettings(root=tmp_path))
    app = FastAPI()
    serving.mount_site(app)
    return TestClient(app)


def test_manifest_is_served_as_json_not_spa(client: TestClient) -> None:
    response = client.get("/manifest.webmanifest")
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("application/manifest+json")
    assert response.json() == {"name": "YG"}


def test_home_screen_icon_is_served(client: TestClient) -> None:
    response = client.get("/favicon-512x512.png")
    assert response.status_code == 200
    assert response.headers["content-type"] == "image/png"


def test_removed_favicon_returns_404(client: TestClient) -> None:
    response = client.get("/favicon.svg")
    assert response.status_code == 404


def test_unknown_path_still_falls_back_to_spa(client: TestClient) -> None:
    response = client.get("/blog/archive")
    assert response.status_code == 200
    assert "<title>spa</title>" in response.text


def test_disguise_session_url_refresh_serves_disguise_page(client: TestClient) -> None:
    """伪装页的会话地址是前端路由，刷新时由后端回退到它自己的 index.html。"""
    for path in ("/disguise", "/disguise/", "/disguise/chat", "/disguise/chat/abc-123"):
        response = client.get(path)
        assert response.status_code == 200, path
        assert "<title>disguise</title>" in response.text, path


def test_disguise_assets_are_served_not_fallback(client: TestClient) -> None:
    response = client.get("/disguise/assets/disguise-abc.js")
    assert response.status_code == 200
    assert response.text == "console.log(1)"
