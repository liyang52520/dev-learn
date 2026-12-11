"""文件原子写：临时文件 + os.replace，失败不留半写文件。

临时文件统一命名 `.<原名>.<uuid>.tmp`，点开头且以 `.tmp` 结尾，两道保险都能被
`backend/data/.gitignore` 的 `*.tmp` 命中——数据仓用 `git add -A` 提交，裸奔的
临时文件会被永久写进备份。所有写盘都必须走这里，不要各自拼临时文件名。
"""

from __future__ import annotations

import os
import uuid
from pathlib import Path


def temp_name(target: Path) -> str:
    """同目录下的隐藏临时名：`.` 开头 + `.tmp` 结尾。"""
    return f".{target.name}.{uuid.uuid4().hex}.tmp"


def atomic_write_bytes(path: Path, data: bytes) -> None:
    """写 bytes 并原子替换；中途失败会清掉临时文件，原文件保持不变。"""
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(temp_name(path))
    try:
        temporary.write_bytes(data)
        os.replace(temporary, path)
    finally:
        temporary.unlink(missing_ok=True)


def atomic_write_text(path: Path, text: str) -> None:
    atomic_write_bytes(path, text.encode("utf-8"))
