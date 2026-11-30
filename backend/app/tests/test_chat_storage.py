"""对话存储的目录语义与暂存换入。"""

from __future__ import annotations

from pathlib import Path

import pytest

from app.features.chat.storage import ChatStorage, ChatStorageError


def _session(session_id: str, title: str = "会话", updated: int = 1) -> dict[str, object]:
    return {
        "id": session_id,
        "title": title,
        "createdAt": 1,
        "updatedAt": updated,
        "messages": [{"id": "m1", "role": "user", "content": "你好", "files": []}],
    }


def test_session_crud(tmp_path: Path) -> None:
    store = ChatStorage(tmp_path / "chat")
    store.put_session("s1", _session("s1", "第一次", 2))
    store.put_session("s2", _session("s2", "第二次", 3))

    assert [item["id"] for item in store.list_sessions()] == ["s2", "s1"]
    assert store.get_session("s1")["title"] == "第一次"

    store.rename_session("s1", "改名")
    assert store.get_session("s1")["title"] == "改名"

    store.delete_session("s1")
    assert store.get_session("s1") is None
    assert [item["id"] for item in store.list_sessions()] == ["s2"]


def test_put_session_validates(tmp_path: Path) -> None:
    store = ChatStorage(tmp_path / "chat")
    with pytest.raises(ChatStorageError):
        store.put_session("s1", {"id": "other", "messages": []})
    with pytest.raises(ChatStorageError):
        store.put_session("s1", {"id": "s1"})


def test_file_cleanup_keeps_referenced(tmp_path: Path) -> None:
    store = ChatStorage(tmp_path / "chat")
    session = _session("s1")
    session["messages"] = [{"id": "m1", "role": "user", "content": "", "files": [{"id": "keep"}]}]
    store.put_session("s1", session)
    source = store.temp_path()
    source.write_bytes(b"image")
    store.save_file("keep", source, "image/png")
    source = store.temp_path()
    source.write_bytes(b"image")
    store.save_file("orphan", source, "image/png")

    assert store.file_location("keep").is_file()
    store.delete_session("s1")
    assert not store.file_location("keep").exists()
    assert not store.file_location("orphan").exists()


def test_staging_commit_replaces_data(tmp_path: Path) -> None:
    store = ChatStorage(tmp_path / "chat")
    store.put_session("old", _session("old"))
    store.clear_staging()
    store.put_staging_session("new", _session("new", "导入", 9))

    summaries = store.commit_staging()

    assert [item["id"] for item in summaries] == ["new"]
    assert store.get_session("new")["title"] == "导入"
    assert store.get_session("old") is None
    assert (tmp_path / "chat" / "sessions").is_dir()
    assert not (tmp_path / "chat.staging" / "sessions" / "new.json").exists()
