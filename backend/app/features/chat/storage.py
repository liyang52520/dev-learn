"""会话与附件落盘：目录结构与原子写语义对齐 chat-demo 的 Node 存储接口。"""

from __future__ import annotations

import json
import os
import re
import shutil
import threading
import uuid
from pathlib import Path
from typing import Any

# 单个会话 JSON 的上限；长对话的思考块也会计入。
SESSION_LIMIT = 64 * 1024 * 1024
# 单个附件原件的上限；同时要顾及 backend/data 会进入 git 仓库。
FILE_LIMIT = 20 * 1024 * 1024
# 会话与附件 id 由客户端生成，只允许常见 id 字符，避免路径穿越。
ID_PATTERN = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$")


class ChatStorageError(Exception):
    """存储层可预期的错误，按 code 映射到 HTTP 状态。"""

    def __init__(self, code: str, status: int = 400) -> None:
        super().__init__(code)
        self.code = code
        self.status = status


def is_valid_id(value: str) -> bool:
    return bool(ID_PATTERN.fullmatch(value))


def summary_of(session: dict[str, Any]) -> dict[str, Any]:
    summary: dict[str, Any] = {
        "id": session["id"],
        "title": session.get("title") if isinstance(session.get("title"), str) else "",
        "createdAt": int(session.get("createdAt") or 0),
        "updatedAt": int(session.get("updatedAt") or 0),
    }
    if isinstance(session.get("originPath"), str):
        summary["originPath"] = session["originPath"]
    return summary


def _read_json(target: Path) -> Any:
    try:
        return json.loads(target.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None


class ChatStorage:
    """单进程内的文件存储。写操作串行，读缓存只保存会话摘要。"""

    def __init__(self, root: Path) -> None:
        self.root = root
        self.sessions_dir = root / "sessions"
        self.files_dir = root / "files"
        self.tmp_dir = root / ".tmp"
        self.index_path = root / "index.json"
        self.staging_root = root.with_name(f"{root.name}.staging")
        self.staging_sessions_dir = self.staging_root / "sessions"
        self.staging_files_dir = self.staging_root / "files"
        self.staging_index_path = self.staging_root / "index.json"
        self.previous_root = root.with_name(f"{root.name}.prev")
        self._lock = threading.RLock()
        self._initialized = False
        self._summaries: list[dict[str, Any]] = []

    # ---------- 初始化 ----------

    def _ensure_layout(self) -> None:
        for target in (
            self.sessions_dir,
            self.files_dir,
            self.tmp_dir,
            self.staging_sessions_dir,
            self.staging_files_dir,
        ):
            target.mkdir(parents=True, exist_ok=True)

    def ensure(self) -> None:
        if self._initialized:
            return
        with self._lock:
            if self._initialized:
                return
            if not self.root.exists() and self.previous_root.exists():
                self.previous_root.rename(self.root)
            elif self.previous_root.exists():
                shutil.rmtree(self.previous_root, ignore_errors=True)
            self._ensure_layout()
            self._summaries = self._load_index()
            self._initialized = True

    def _load_index(self) -> list[dict[str, Any]]:
        stored = _read_json(self.index_path)
        if isinstance(stored, list) and all(
            isinstance(entry, dict) and isinstance(entry.get("id"), str) for entry in stored
        ):
            return stored
        return self._rebuild_index()

    def _rebuild_index(self) -> list[dict[str, Any]]:
        summaries: list[dict[str, Any]] = []
        for name in sorted(self.sessions_dir.glob("*.json")):
            session = _read_json(name)
            if isinstance(session, dict) and isinstance(session.get("id"), str):
                summaries.append(summary_of(session))
        self._write_json(self.index_path, summaries)
        return summaries

    # ---------- 基础读写 ----------

    def _write_json(self, target: Path, value: Any) -> None:
        target.parent.mkdir(parents=True, exist_ok=True)
        temporary = target.with_name(f"{target.name}.{uuid.uuid4().hex}.tmp")
        try:
            temporary.write_text(
                json.dumps(value, ensure_ascii=False, separators=(",", ":")),
                encoding="utf-8",
            )
            os.replace(temporary, target)
        finally:
            temporary.unlink(missing_ok=True)

    def _session_path(self, session_id: str, base: Path | None = None) -> Path:
        return (base or self.sessions_dir) / f"{session_id}.json"

    def _file_path(self, file_id: str, base: Path | None = None) -> Path:
        return (base or self.files_dir) / f"{file_id}.bin"

    def _meta_path(self, file_id: str, base: Path | None = None) -> Path:
        return (base or self.files_dir) / f"{file_id}.meta.json"

    def temp_path(self) -> Path:
        """上传先落到同一文件系统的临时文件，写完再原子改名。"""
        self.ensure()
        return self.tmp_dir / f"{uuid.uuid4().hex}.upload"

    # ---------- 会话 ----------

    def list_sessions(self) -> list[dict[str, Any]]:
        with self._lock:
            self.ensure()
            return sorted(self._summaries, key=lambda item: item.get("updatedAt", 0), reverse=True)

    def get_session(self, session_id: str) -> dict[str, Any] | None:
        with self._lock:
            self.ensure()
            session = _read_json(self._session_path(session_id))
            return session if isinstance(session, dict) else None

    def put_session(self, session_id: str, session: dict[str, Any]) -> None:
        if session.get("id") != session_id or not isinstance(session.get("messages"), list):
            raise ChatStorageError("invalid-session")
        with self._lock:
            self.ensure()
            self._write_json(self._session_path(session_id), session)
            self._upsert_summary(session)
            self._write_json(self.index_path, self._summaries)

    def rename_session(self, session_id: str, title: str) -> None:
        with self._lock:
            self.ensure()
            session = _read_json(self._session_path(session_id))
            if isinstance(session, dict):
                session["title"] = title
                self._write_json(self._session_path(session_id), session)
                self._summaries = [
                    {**entry, "title": title} if entry.get("id") == session_id else entry
                    for entry in self._summaries
                ]
                self._write_json(self.index_path, self._summaries)

    def delete_session(self, session_id: str) -> None:
        with self._lock:
            self.ensure()
            self._session_path(session_id).unlink(missing_ok=True)
            self._summaries = [entry for entry in self._summaries if entry.get("id") != session_id]
            self._write_json(self.index_path, self._summaries)
            self._cleanup_files()

    def _upsert_summary(self, session: dict[str, Any]) -> None:
        summary = summary_of(session)
        if any(entry.get("id") == summary["id"] for entry in self._summaries):
            self._summaries = [
                summary if entry.get("id") == summary["id"] else entry for entry in self._summaries
            ]
        else:
            self._summaries.append(summary)

    def _cleanup_files(self) -> None:
        referenced: set[str] = set()
        for path in self.sessions_dir.glob("*.json"):
            session = _read_json(path)
            if not isinstance(session, dict) or not isinstance(session.get("messages"), list):
                continue
            for message in session["messages"]:
                files = message.get("files") if isinstance(message, dict) else None
                if not isinstance(files, list):
                    continue
                for item in files:
                    if isinstance(item, dict) and isinstance(item.get("id"), str):
                        referenced.add(item["id"])
        for path in self.files_dir.iterdir():
            file_id = ""
            if path.name.endswith(".bin"):
                file_id = path.name[: -len(".bin")]
            elif path.name.endswith(".meta.json"):
                file_id = path.name[: -len(".meta.json")]
            if file_id and file_id not in referenced:
                path.unlink(missing_ok=True)

    # ---------- 附件 ----------

    def file_location(self, file_id: str) -> Path:
        self.ensure()
        return self._file_path(file_id)

    def read_file_type(self, file_id: str) -> str:
        meta = _read_json(self._meta_path(file_id))
        return meta.get("type", "") if isinstance(meta, dict) else ""

    def save_file(
        self, file_id: str, source: Path, content_type: str, staging: bool = False
    ) -> None:
        with self._lock:
            self.ensure()
            size = source.stat().st_size
            if size > FILE_LIMIT:
                raise ChatStorageError("too-large", status=413)
            base = self.staging_files_dir if staging else self.files_dir
            base.mkdir(parents=True, exist_ok=True)
            os.replace(source, self._file_path(file_id, base))
            self._write_json(self._meta_path(file_id, base), {"type": content_type})

    # ---------- 导入暂存 ----------

    def clear_staging(self) -> None:
        with self._lock:
            shutil.rmtree(self.staging_root, ignore_errors=True)
            self.staging_sessions_dir.mkdir(parents=True, exist_ok=True)
            self.staging_files_dir.mkdir(parents=True, exist_ok=True)

    def put_staging_session(self, session_id: str, session: dict[str, Any]) -> None:
        if session.get("id") != session_id or not isinstance(session.get("messages"), list):
            raise ChatStorageError("invalid-session")
        with self._lock:
            self.ensure()
            self._write_json(self._session_path(session_id, self.staging_sessions_dir), session)

    def update_staging_file_types(self, entries: list[list[str]]) -> None:
        types = {str(key): str(value) for key, value in entries}
        with self._lock:
            self.ensure()
            for path in self.staging_sessions_dir.glob("*.json"):
                session = _read_json(path)
                if not isinstance(session, dict) or not isinstance(session.get("messages"), list):
                    continue
                changed = False
                for message in session["messages"]:
                    files = message.get("files") if isinstance(message, dict) else None
                    if not isinstance(files, list):
                        continue
                    for item in files:
                        file_id = item.get("id") if isinstance(item, dict) else None
                        if not isinstance(item, dict) or not isinstance(file_id, str):
                            continue
                        media_type = types.get(file_id, "")
                        if item.get("mimeType") != media_type:
                            item["mimeType"] = media_type
                            changed = True
                if changed:
                    self._write_json(path, session)

    def commit_staging(self) -> list[dict[str, Any]]:
        with self._lock:
            self.ensure()
            summaries: list[dict[str, Any]] = []
            for path in sorted(self.staging_sessions_dir.glob("*.json")):
                session = _read_json(path)
                if isinstance(session, dict) and isinstance(session.get("id"), str):
                    summaries.append(summary_of(session))
            self._write_json(self.staging_index_path, summaries)
            shutil.rmtree(self.previous_root, ignore_errors=True)
            self.root.rename(self.previous_root)
            try:
                self.staging_root.rename(self.root)
            except OSError:
                self.previous_root.rename(self.root)
                raise
            shutil.rmtree(self.previous_root, ignore_errors=True)
            self.staging_sessions_dir.mkdir(parents=True, exist_ok=True)
            self.staging_files_dir.mkdir(parents=True, exist_ok=True)
            self._summaries = summaries
            self._initialized = True
            return sorted(summaries, key=lambda item: item.get("updatedAt", 0), reverse=True)
