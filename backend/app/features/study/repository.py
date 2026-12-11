"""题库 JSON 读写：索引单例 + 专题按 mtime/size 做 LRU 缓存。

缓存里的对象是「只读的共享快照」：读接口一律返回缓存里的同一个 dict，调用方
**不得原地修改**。要改题库必须走 `mutate_topic`——它复制一份、交给修改函数、
写盘成功后才换上新快照。这样读路径不需要 deepcopy（index.json 有 7.7 MB，
每次深拷贝约 6 ms，复习热路径扛不住），写路径也不会出现「缓存改脏、磁盘没变」。
"""

from __future__ import annotations

import copy
import json
import threading
from collections import OrderedDict
from collections.abc import Callable
from pathlib import Path
from typing import Any

from app.core.config import settings
from app.core.errors import AppError
from app.core.files import atomic_write_text
from app.core.paths import safe_join

_lock = threading.RLock()
_index_cache: tuple[tuple[int, int], dict[str, Any]] | None = None
_topic_cache: OrderedDict[str, tuple[tuple[int, int], dict[str, Any]]] = OrderedDict()
# 一次 review queue 最多取 20 张卡，可能横跨 20 个专题；LRU 必须装得下，
# 否则每张卡都要重新 json.loads（专题 JSON 最大约 2 MB）。
_TOPIC_LIMIT = 24


def index_file() -> Path:
    return settings.study_dir / "index.json"


def topic_file(topic_id: str) -> Path:
    try:
        return safe_join(settings.study_dir, f"{topic_id}.json")
    except ValueError as exc:
        raise AppError("专题不存在", code="not_found", status=404) from exc


def _stamp_of(file: Path) -> tuple[int, int] | None:
    try:
        stat = file.stat()
    except OSError:
        return None
    return (stat.st_mtime_ns, stat.st_size)


def _dump(data: dict[str, Any]) -> str:
    return json.dumps(data, ensure_ascii=False, indent=2)


def load_index() -> dict[str, Any]:
    """按 mtime + size 缓存索引；数据仓库同步或后台改题后能立即读到新内容。

    返回值是共享快照，调用方不得原地修改（改题库走 `mutate_topic`）。
    """
    global _index_cache
    file = index_file()
    stamp = _stamp_of(file)
    if stamp is None:
        raise AppError(
            "题库索引读取失败，请检查数据仓是否完整",
            code="study_unavailable",
            status=503,
        )
    with _lock:
        cached = _index_cache
        if cached and cached[0] == stamp:
            return cached[1]
    data: dict[str, Any] = json.loads(file.read_text(encoding="utf-8"))
    with _lock:
        _index_cache = (stamp, data)
    return data


def load_topic(topic_id: str) -> dict[str, Any] | None:
    """读专题文档；返回值是共享快照，调用方不得原地修改。"""
    file = topic_file(topic_id)
    stamp = _stamp_of(file)
    if stamp is None:
        return None
    key = str(file)
    with _lock:
        cached = _topic_cache.get(key)
        if cached and cached[0] == stamp:
            _topic_cache.move_to_end(key)
            return cached[1]
    data: dict[str, Any] = json.loads(file.read_text(encoding="utf-8"))
    with _lock:
        _topic_cache[key] = (stamp, data)
        _topic_cache.move_to_end(key)
        while len(_topic_cache) > _TOPIC_LIMIT:
            _topic_cache.popitem(last=False)
    return data


def topic_ids() -> list[str]:
    return [topic["id"] for topic in load_index()["topics"]]


def fingerprint() -> str:
    """index.json 的 mtime + size：供检索缓存判断题库是否被后台改动。"""
    stamp = _stamp_of(index_file())
    return f"{stamp[0]}:{stamp[1]}" if stamp else ""


def _index_entry(topic: dict[str, Any]) -> dict[str, Any]:
    return {
        "count": topic["count"],
        "questions": [
            {
                "key": question["key"],
                "no": question["no"],
                "id": question["id"],
                "title": question["title"],
                "aliases": question.get("aliases") or [],
                "summary": question.get("summary") or [],
                "note": question.get("note", ""),
                "pages": question.get("pages", ""),
                "firstPage": question.get("firstPage", 1),
                "search": question.get("search", ""),
            }
            for question in topic["questions"]
        ],
    }


def mutate_topic(
    topic_id: str,
    change: Callable[[dict[str, Any]], None],
) -> dict[str, Any]:
    """复制-修改-写盘-换缓存，同时刷新 index.json；失败时磁盘与缓存都不动。

    `change` 直接原地修改传入的副本（沿用题库原有的写法），但副本只有这里持有。
    返回写盘后的专题文档（已换入缓存，仍是共享快照）。
    """
    global _index_cache
    with _lock:
        original = load_topic(topic_id)
        if original is None:
            raise AppError("专题不存在", code="not_found", status=404)
        working = copy.deepcopy(original)
        change(working)

        index = copy.deepcopy(load_index())
        for entry in index["topics"]:
            if entry["id"] != topic_id:
                continue
            entry.update(_index_entry(working))
            break
        index["meta"]["count"] = sum(entry["count"] for entry in index["topics"])

        # 先落专题再落索引：中途失败时索引仍是旧内容，读取会以专题文件为准，
        # 不会出现「索引说 5 题、专题只有 4 题」的矛盾。
        topic_path = topic_file(topic_id)
        atomic_write_text(topic_path, _dump(working))
        atomic_write_text(index_file(), _dump(index))

        topic_stamp = _stamp_of(topic_path)
        if topic_stamp is not None:
            _topic_cache[str(topic_path)] = (topic_stamp, working)
            _topic_cache.move_to_end(str(topic_path))
            while len(_topic_cache) > _TOPIC_LIMIT:
                _topic_cache.popitem(last=False)
        index_stamp = _stamp_of(index_file())
        _index_cache = (index_stamp or (0, 0), index)
        return working


def write_topic(topic_id: str, data: dict[str, Any]) -> None:
    """直接写入专题文件并换缓存（导入、测试等场景）。"""
    file = topic_file(topic_id)
    with _lock:
        atomic_write_text(file, _dump(data))
        stamp = _stamp_of(file)
        if stamp is not None:
            _topic_cache[str(file)] = (stamp, data)
            _topic_cache.move_to_end(str(file))
            while len(_topic_cache) > _TOPIC_LIMIT:
                _topic_cache.popitem(last=False)


def write_index(data: dict[str, Any]) -> None:
    global _index_cache
    with _lock:
        file = index_file()
        atomic_write_text(file, _dump(data))
        _index_cache = ((_stamp_of(file) or (0, 0)), data)


def reset() -> None:
    """测试用：清空缓存。"""
    global _index_cache
    with _lock:
        _index_cache = None
        _topic_cache.clear()
