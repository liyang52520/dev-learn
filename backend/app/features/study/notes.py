"""题目笔记：一条笔记是截图组或 Markdown。

结构：`{label, kind: "images"|"markdown", files: [{file}], markdown}`。
`kind=images` 只用 `files`，`kind=markdown` 只用 `markdown`。
"""

from __future__ import annotations

from typing import Any

NOTE_LIMIT = 32
NOTE_KINDS = ("images", "markdown")


def raw_notes(question: dict[str, Any]) -> list[dict[str, Any]]:
    """题目里的笔记原列表。"""
    value = question.get("notes")
    if isinstance(value, list):
        return [item for item in value if isinstance(item, dict)]
    return []


def note_entries(question: dict[str, Any]) -> list[dict[str, Any]]:
    """把原始笔记统一成 `{label, kind, files, markdown}`。"""
    entries: list[dict[str, Any]] = []
    for index, item in enumerate(raw_notes(question)):
        markdown = str(item.get("markdown") or "")
        kind = item.get("kind")
        if kind not in NOTE_KINDS:
            kind = "markdown" if markdown.strip() else "images"
        label = str(item.get("label") or "").strip() or f"笔记{index + 1}"
        files = [
            file for file in item.get("files") or [] if isinstance(file, dict) and file.get("file")
        ]
        entries.append({"label": label, "kind": kind, "files": files, "markdown": markdown})
    return entries
