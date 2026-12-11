"""后台题库编辑：题目增删改、题号重排、笔记截图与 Anki 卡片同步。

题目内容以 `backend/data/study/*.json` 为准；这里负责把专题 JSON、index.json、
search 字段和 Anki note 一起改到一致状态。编辑只改 note 字段，不动调度状态；
删除题目会删除对应卡片。
"""

from __future__ import annotations

import copy
import logging
import uuid
from pathlib import Path
from typing import Any

from app.core.config import settings
from app.core.errors import AppError
from app.core.paths import safe_join
from app.features.media import service as media_service
from app.features.review import service as review_service
from app.features.study import admin_fields as fields
from app.features.study import admin_files as files
from app.features.study import admin_views as views
from app.features.study import notes as note_store
from app.features.study import repository
from app.features.study.admin_schemas import (
    AdminQuestion,
    BankListResponse,
    BankQuestionRow,
    CreateQuestionRequest,
    DeleteQuestionResponse,
    NoteUploadResponse,
    QuestionMutationResponse,
    QuestionWrite,
)

log = logging.getLogger("app.study.admin")

_BANK_LIMIT = 400


def _topic_or_404(topic_id: str) -> dict[str, Any]:
    topic = repository.load_topic(topic_id)
    if topic is None:
        raise AppError("专题不存在", code="not_found", status=404)
    return topic


def _question_at(topic: dict[str, Any], qid: str) -> tuple[int, dict[str, Any]]:
    for index, question in enumerate(topic.get("questions", [])):
        if question["id"] == qid:
            return index, question
    raise AppError("题目不存在", code="not_found", status=404)


def list_bank(topic_id: str = "", keyword: str = "", limit: int = _BANK_LIMIT) -> BankListResponse:
    index = repository.load_index()
    topics = [views.topic_option(topic) for topic in index["topics"]]
    selected = index["topics"]
    if topic_id:
        selected = [topic for topic in index["topics"] if topic["id"] == topic_id]
        if not selected:
            raise AppError("专题不存在", code="not_found", status=404)
    needle = keyword.strip().lower()
    rows: list[BankQuestionRow] = []
    for topic in selected:
        for question in topic.get("questions", []):
            haystack = question.get("search", "").lower()
            if needle and needle not in haystack and needle not in question["title"].lower():
                continue
            rows.append(
                BankQuestionRow(
                    key=question["key"],
                    topic_id=topic["id"],
                    topic_label=topic["label"],
                    id=question["id"],
                    no=question["no"],
                    title=question["title"],
                )
            )
    capped = max(1, min(limit, _BANK_LIMIT))
    return BankListResponse(
        topics=topics,
        questions=rows[:capped],
        total=len(rows),
        limited=len(rows) > capped,
    )


def get_question(topic_id: str, qid: str) -> AdminQuestion:
    topic = _topic_or_404(topic_id)
    _, question = _question_at(topic, qid)
    return views.question_detail(topic, question)


def _best_effort(sync: Any, action: str) -> tuple[bool, str]:
    try:
        return bool(sync()), ""
    except AppError as exc:
        log.warning("%s失败：%s", action, exc.message)
        return False, f"题库已保存，但{action}失败：{exc.message}"
    except Exception:  # noqa: BLE001 - 题库已落盘，卡片同步失败不应回滚内容
        log.exception("%s失败", action)
        return False, f"题库已保存，但{action}失败，请稍后重新保存一次。"


def create_question(payload: CreateQuestionRequest) -> QuestionMutationResponse:
    topic = _topic_or_404(payload.topic_id)
    question_fields = fields.validate_question(topic, payload)
    no = len(topic["questions"]) + 1
    qid = f"q{no:03d}"
    question: dict[str, Any] = {
        "key": f"{topic['id']}/{qid}",
        "no": no,
        "id": qid,
        **question_fields,
    }

    def change(draft: dict[str, Any]) -> None:
        draft["questions"].append(question)
        draft["count"] = len(draft["questions"])

    topic = repository.mutate_topic(payload.topic_id, change)

    synced, notice = _best_effort(
        lambda: review_service.sync_bank_create(topic, question), "复习卡片创建"
    )
    return QuestionMutationResponse(
        question=views.question_detail(topic, question), card_synced=synced, notice=notice
    )


def update_question(topic_id: str, qid: str, payload: QuestionWrite) -> QuestionMutationResponse:
    topic = _topic_or_404(topic_id)
    _, current = _question_at(topic, qid)
    changes = fields.validate_question(topic, payload)

    def change(draft: dict[str, Any]) -> None:
        _, target = _question_at(draft, qid)
        target.update(changes)
        draft["count"] = len(draft["questions"])

    topic = repository.mutate_topic(topic_id, change)
    _, question = _question_at(topic, qid)

    synced, notice = _best_effort(
        lambda: review_service.sync_bank_update(topic, question), "复习卡片同步"
    )
    return QuestionMutationResponse(
        question=views.question_detail(topic, question), card_synced=synced, notice=notice
    )


def delete_question(topic_id: str, qid: str) -> DeleteQuestionResponse:
    """删题：先落盘题库，再删卡片，最后把截图移进回收站。

    顺序很重要——旧实现先删截图、先删卡片、最后才存 JSON，中途失败会留下
    「JSON 里题目还在、截图和卡片已经没了」的永久裂图。现在任何一步失败，
    磁盘上的题库都还是完整的；截图进了 `.trash/study/` 可以人工找回。
    """
    topic = _topic_or_404(topic_id)
    position, target = _question_at(topic, qid)
    questions = topic["questions"]
    target_key = target["key"]

    moves: list[tuple[str, str, dict[str, Any], int, int]] = []
    for index in range(position + 1, len(questions)):
        original = questions[index]
        new_no = index
        new_id = f"q{new_no:03d}"
        moved = copy.deepcopy(original)
        moved["no"] = new_no
        moved["id"] = new_id
        moved["key"] = f"{topic['id']}/{new_id}"
        moves.append((original["key"], moved["key"], moved, original["no"], new_no))

    # 1. 先把后续题号的截图改名计划算出来（此时还不动文件），并把新文件名写进草稿。
    rename_plan: list[tuple[Path, Path]] = []
    for _, _, moved, old_no, new_no in moves:
        rename_plan.extend(files.plan_renames(topic, moved, old_no, new_no))

    # 2. 题库落盘。这一步失败直接抛错，卡片、截图、文件名都还没动。
    def change(draft: dict[str, Any]) -> None:
        rest = draft["questions"][:position] + [moved for _, _, moved, _, _ in moves]
        draft["questions"] = rest
        draft["count"] = len(rest)
        for _, _, moved, _, _ in moves:
            _, draft_question = _question_at(draft, moved["id"])
            draft_question.update(moved)

    saved = repository.mutate_topic(topic_id, change)

    # 3. JSON 已指向新文件名，现在真正改名；失败则回滚改名并保持 JSON 与实际一致。
    try:
        files.apply_renames(rename_plan)
    except Exception:  # noqa: BLE001 - 改名失败不该让删题整体失败
        log.exception("删题后重命名截图失败，正在回滚")
        files.undo_renames(rename_plan)

    # 4. 题库已落盘，再同步卡片。卡片同步失败不回滚题库（AGENTS 1.10 第 7 条）。
    card_deleted = False
    reindexed = 0
    if review_service.anki_available():
        try:
            card_deleted = review_service.sync_bank_delete(target_key)
            if moves:
                reindexed = review_service.sync_bank_reindex(
                    saved,
                    [(old_key, new_key, moved) for old_key, new_key, moved, _, _ in moves],
                )
        except Exception:  # noqa: BLE001 - 题库已保存，卡片同步失败不回滚内容
            log.exception("删除题目时卡片同步失败：%s", target_key)

    # 5. 最后把被删题的截图移进回收站；失败也不影响题库与卡片的一致性。
    files.trash_files(topic, target)
    return DeleteQuestionResponse(card_deleted=card_deleted, reindexed=reindexed)


def upload_note(
    topic_id: str,
    no: int,
    group: int,
    content_type: str,
    data: bytes,
) -> NoteUploadResponse:
    topic = _topic_or_404(topic_id)
    if no < 1 or no > len(topic["questions"]) + 1:
        raise AppError("题目序号超出范围", code="invalid_params", status=400)
    if group < 0 or group >= note_store.NOTE_LIMIT:
        raise AppError("笔记序号超出范围", code="invalid_params", status=400)
    try:
        directory = safe_join(settings.study_dir, topic["slug"], "assets", "ev")
    except ValueError as exc:
        raise AppError("专题资源目录非法", code="invalid_params", status=400) from exc
    file, width, height = media_service.save_image(
        directory,
        f"/study/{topic['slug']}/assets/ev",
        f"q{no:03d}_{group}_{uuid.uuid4().hex[:8]}",
        content_type,
        data,
    )
    return NoteUploadResponse(file=file, width=width, height=height)
