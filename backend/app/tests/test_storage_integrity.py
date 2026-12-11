"""原子写与题库写时复制：这两条是数据正确性的地基。

历史 bug：
- 临时文件名 `x.md.tmp-<pid>-<ns>` 不被 `*.tmp` 匹配，会被 `git add -A` 提交进数据仓；
- `load_topic` 把缓存对象直接交给调用方，后台原地修改后写盘失败会让缓存与磁盘永久分叉。
"""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from app.core.files import atomic_write_text, temp_name
from app.features.study import repository


def test_temp_name_is_hidden_and_ends_with_tmp() -> None:
    """数据仓 .gitignore 只有 `*.tmp`；点开头 + .tmp 结尾是两道保险。"""
    name = temp_name(Path("index.json"))
    assert name.startswith(".")
    assert name.endswith(".tmp")
    assert name != ".index.json.tmp"  # 每次都要唯一，避免并发撞车


def test_atomic_write_replaces_content(tmp_path: Path) -> None:
    target = tmp_path / "a.txt"
    target.write_text("old", encoding="utf-8")
    atomic_write_text(target, "new")
    assert target.read_text(encoding="utf-8") == "new"
    assert list(tmp_path.iterdir()) == [target]  # 没有残留临时文件


def test_atomic_write_creates_parent_dirs(tmp_path: Path) -> None:
    target = tmp_path / "deep" / "nested" / "a.txt"
    atomic_write_text(target, "x")
    assert target.read_text(encoding="utf-8") == "x"


def test_atomic_write_leaves_no_temp_on_failure(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    target = tmp_path / "a.txt"
    target.write_text("old", encoding="utf-8")

    def boom(*_: object) -> None:
        raise OSError("disk full")

    monkeypatch.setattr("app.core.files.os.replace", boom)
    with pytest.raises(OSError):
        atomic_write_text(target, "new")
    assert target.read_text(encoding="utf-8") == "old"
    assert [p.name for p in tmp_path.iterdir()] == ["a.txt"]


@pytest.fixture()
def study(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    data = tmp_path / "data"
    study_dir = data / "study"
    study_dir.mkdir(parents=True)

    class _Settings:
        pass

    fake = _Settings()
    fake.study_dir = study_dir  # type: ignore[attr-defined]
    monkeypatch.setattr(repository, "settings", fake)
    repository.reset()

    topic = {
        "id": "demo",
        "count": 2,
        "questions": [
            {"key": "demo/q001", "no": 1, "id": "q001", "title": "orig", "search": "orig"},
            {"key": "demo/q002", "no": 2, "id": "q002", "title": "second", "search": "second"},
        ],
    }
    index = {
        "meta": {"count": 2},
        "topics": [
            {
                "id": "demo",
                "count": 2,
                "questions": [
                    {"key": "demo/q001", "no": 1, "id": "q001", "title": "orig"},
                    {"key": "demo/q002", "no": 2, "id": "q002", "title": "second"},
                ],
            }
        ],
    }
    (study_dir / "demo.json").write_text(json.dumps(topic), encoding="utf-8")
    (study_dir / "index.json").write_text(json.dumps(index), encoding="utf-8")
    yield study_dir
    repository.reset()


def test_load_returns_shared_snapshot(study: Path) -> None:
    """读接口返回同一对象是刻意的：index.json 7.7 MB，读路径不能 deepcopy。"""
    first = repository.load_topic("demo")
    second = repository.load_topic("demo")
    assert first is second


def test_mutate_topic_persists_and_updates_index(study: Path) -> None:
    def change(draft: dict[str, object]) -> None:
        questions = draft["questions"]
        assert isinstance(questions, list)
        questions[0]["title"] = "changed"  # type: ignore[index]
        draft["count"] = len(questions)

    saved = repository.mutate_topic("demo", change)
    assert saved["questions"][0]["title"] == "changed"

    on_disk = json.loads((study / "demo.json").read_text(encoding="utf-8"))
    assert on_disk["questions"][0]["title"] == "changed"

    index = json.loads((study / "index.json").read_text(encoding="utf-8"))
    assert index["topics"][0]["questions"][0]["title"] == "changed"


def test_mutate_topic_failure_leaves_cache_and_disk_intact(
    study: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """写盘失败时缓存必须保持原样，否则下一次保存会把脏数据带进去。"""
    before = repository.load_topic("demo")
    assert before is not None
    assert before["questions"][0]["title"] == "orig"

    def change(draft: dict[str, object]) -> None:
        questions = draft["questions"]
        assert isinstance(questions, list)
        questions[0]["title"] = "dirty"  # type: ignore[index]

    def boom(*_: object, **__: object) -> None:
        raise OSError("disk full")

    with monkeypatch.context() as patch:
        patch.setattr("app.core.files.os.replace", boom)
        with pytest.raises(OSError):
            repository.mutate_topic("demo", change)

    after = repository.load_topic("demo")
    assert after is not None
    assert after["questions"][0]["title"] == "orig"
    on_disk = json.loads((study / "demo.json").read_text(encoding="utf-8"))
    assert on_disk["questions"][0]["title"] == "orig"


def test_mutate_topic_unknown_id_raises(study: Path) -> None:
    from app.core.errors import AppError

    with pytest.raises(AppError) as caught:
        repository.mutate_topic("missing", lambda draft: None)
    assert caught.value.code == "not_found"


def test_topic_cache_holds_whole_queue(study: Path) -> None:
    """一次 review queue 可取 20 张卡，跨专题时 LRU 不能只有 6 个。"""
    assert repository._TOPIC_LIMIT >= 20
