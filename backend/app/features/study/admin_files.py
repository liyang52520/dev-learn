"""题库截图文件操作：改名计划、改名执行与回滚、删题时移入回收站。

这些操作只碰磁盘文件，不碰 JSON 结构，所以从 `admin_service` 里分出来。
调用顺序由 `admin_service.delete_question` 决定：先落盘题库，再改名，最后回收。
"""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Any

from app.core.config import settings
from app.core.errors import AppError
from app.features.study import admin_fields as fields
from app.features.study import notes as note_store

log = logging.getLogger("app.study.admin.files")


def trash_files(topic: dict[str, Any], question: dict[str, Any]) -> list[tuple[Path, Path]]:
    """把截图移到回收站，返回 (回收站路径, 原路径) 供失败时回滚。"""
    moved: list[tuple[Path, Path]] = []
    for note in note_store.note_entries(question):
        for file in note["files"]:
            try:
                source = fields.public_file(topic, file["file"])
            except AppError:
                continue
            if not source.is_file():
                continue
            target = settings.trash_dir / "study" / source.name
            try:
                target.parent.mkdir(parents=True, exist_ok=True)
                source.replace(target)
            except OSError:
                log.warning("移动笔记截图到回收站失败：%s", source)
                continue
            moved.append((target, source))
    return moved


def restore_files(moved: list[tuple[Path, Path]]) -> None:
    """回收站里的文件搬回原位；仅用于调用方回滚。"""
    for target, source in moved:
        try:
            source.parent.mkdir(parents=True, exist_ok=True)
            target.replace(source)
        except OSError:
            log.warning("回滚笔记截图失败：%s → %s", target, source)


def plan_renames(
    topic: dict[str, Any], question: dict[str, Any], old_no: int, new_no: int
) -> list[tuple[Path, Path]]:
    """只计算改名，不动文件：返回 (原路径, 新路径)，并同步改 JSON 里的引用。"""
    prefix = f"q{old_no:03d}_"
    plan: list[tuple[Path, Path]] = []
    for note in note_store.note_entries(question):
        for file in note["files"]:
            public = file["file"]
            name = public.rsplit("/", 1)[-1]
            if not name.startswith(prefix):
                continue
            new_name = f"q{new_no:03d}_" + name[len(prefix) :]
            try:
                source = fields.public_file(topic, public)
            except AppError:
                continue
            plan.append((source, source.with_name(new_name)))
            file["file"] = f"{public[: -len(name)]}{new_name}"
    return plan


def apply_renames(plan: list[tuple[Path, Path]]) -> None:
    for source, target in plan:
        if not source.is_file():
            continue
        try:
            if target.is_file() and target != source:
                target.unlink()
            source.replace(target)
        except OSError:
            log.warning("重命名笔记截图失败：%s → %s", source, target)


def undo_renames(plan: list[tuple[Path, Path]]) -> None:
    for source, target in reversed(plan):
        if target.is_file() and not source.is_file():
            try:
                target.replace(source)
            except OSError:
                log.warning("回滚笔记截图改名失败：%s → %s", target, source)
