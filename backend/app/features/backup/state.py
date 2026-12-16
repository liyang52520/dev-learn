"""同步状态文件：最近推送、每日补跑时间与未完成的合并分支。

状态文件放在数据仓的 `.git/dev-learn-backup.json`：它跟着仓库走，
但不会被 `git add -A` 提交进备份，也不会出现在工作区里。
"""

from __future__ import annotations

import json
import logging
import time
from datetime import datetime
from pathlib import Path
from typing import Any

from app.core.files import atomic_write_text
from app.features.backup import repository as repo

log = logging.getLogger("app.backup")

STATE_FILE = "dev-learn-backup.json"


def stamp() -> str:
    return f"{datetime.now():%Y-%m-%d %H:%M}"


def _state_path() -> Path:
    return repo.git_dir() / STATE_FILE


def read_state() -> dict[str, Any]:
    try:
        data = json.loads(_state_path().read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    return data if isinstance(data, dict) else {}


def write_state(data: dict[str, Any]) -> None:
    atomic_write_text(_state_path(), json.dumps(data, ensure_ascii=False, indent=2))


def write_safe(data: dict[str, Any]) -> None:
    try:
        write_state(data)
    except OSError as exc:
        log.warning("写入同步状态失败：%s", exc)


def record_sync(branch: str, ok: bool, message: str, *, pushed: bool = False) -> None:
    data = read_state()
    data["last_sync"] = {
        "at": f"{datetime.now():%Y-%m-%d %H:%M:%S}",
        "branch": branch,
        "ok": ok,
        "message": message,
    }
    # 只有真正推送成功才刷新自动推送计时；合并、覆盖不算「已推送」。
    if ok and pushed:
        data["last_push_at"] = int(time.time())
    if ok:
        data.pop("merge_branch", None)
    write_safe(data)


def set_merge(branch: str) -> None:
    data = read_state()
    data["merge_branch"] = branch
    write_safe(data)


def clear_merge() -> None:
    data = read_state()
    data.pop("merge_branch", None)
    write_safe(data)


def merge_branch() -> str:
    return str(read_state().get("merge_branch") or "")
