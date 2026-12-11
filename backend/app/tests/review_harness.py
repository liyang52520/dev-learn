"""复习链路测试装置：在临时目录里建真实 Anki collection，跑站点自己的复习代码。

不复制 `backend/data`（那会依赖本机数据、跑得慢、也无法构造边界状态），而是用
`importer` 的建库逻辑现场搭一个 8 张新卡的小题库，再把卡片摆成需要的调度状态。
"""

from __future__ import annotations

import json
import time
from pathlib import Path
from typing import Any

from anki.collection import Collection

from app.core.config import settings
from app.features.review import collection as review_collection
from app.features.review import deck_config, history, importer, pending, schedule
from app.features.review import service as review_service
from app.features.review.schemas import AnswerPayload, UndoPayload
from app.features.study import repository as study_repository

TOPIC_ID = "demo"
DECK_LABEL = "演示专题"
CARD_COUNT = 8


def _note(index: int) -> dict[str, Any]:
    qid = f"q{index:03d}"
    return {
        "key": f"{TOPIC_ID}/{qid}",
        "no": index,
        "id": qid,
        "title": f"第 {index} 题",
        "aliases": [],
        "summary": ["要点"],
        "note": "",
        "pages": "",
        "firstPage": 1,
        "answer": f"第 {index} 题的答案",
    }


def write_study(data_dir: Path, cards: int = CARD_COUNT) -> None:
    study_dir = data_dir / "study"
    study_dir.mkdir(parents=True, exist_ok=True)
    questions = [_note(index) for index in range(1, cards + 1)]
    topic = {
        "id": TOPIC_ID,
        "no": "01",
        "slug": "topic-01-demo",
        "title": DECK_LABEL,
        "label": DECK_LABEL,
        "subtitle": "",
        "accent": "#123456",
        "pages": 1,
        "count": cards,
        "pdf": "",
        "questions": questions,
    }
    (study_dir / f"{TOPIC_ID}.json").write_text(
        json.dumps(topic, ensure_ascii=False), encoding="utf-8"
    )
    index = {
        "meta": {"title": "演示题库", "subtitle": "", "pages": 1, "topics": 1, "count": cards},
        "topics": [
            {key: value for key, value in topic.items() if key not in ("questions", "pdf")}
            | {
                "questions": [
                    {k: q[k] for k in ("id", "no", "key", "title", "aliases")} for q in questions
                ]
            }
        ],
    }
    (study_dir / "index.json").write_text(json.dumps(index, ensure_ascii=False), encoding="utf-8")


def build_collection(path: Path, cards: int = CARD_COUNT, rollover: int | None = None) -> None:
    col = Collection(str(path))
    try:
        notetype = importer.ensure_notetype(col)
        parent = importer.ensure_deck(col, importer.PARENT_DECK)
        deck = importer.ensure_deck(col, f"{importer.PARENT_DECK}::{DECK_LABEL}")
        for index in range(1, cards + 1):
            note = col.new_note(notetype)
            note["QID"] = f"{TOPIC_ID}/q{index:03d}"
            note["Question"] = f"第 {index} 题"
            note["Aliases"] = ""
            note["Summary"] = "要点"
            note["Topic"] = DECK_LABEL
            note["Pages"] = ""
            note.tags = [f"topic::{TOPIC_ID}"]
            col.add_note(note, deck)
        col.decks.select(parent)
        cfg = col.decks.config_dict_for_deck_id(parent)
        cfg["newGatherPriority"] = 1
        cfg["newSortOrder"] = 1
        cfg["new"]["perDay"] = 9999
        cfg["rev"]["perDay"] = 9999
        col.decks.update_config(cfg)
        if rollover is not None:
            col.set_config("rollover", rollover)
    finally:
        col.close()


class ReviewEnv:
    """一套「临时数据目录 + 真实 collection」的测试环境。"""

    def __init__(self, tmp_path: Path, *, cards: int = CARD_COUNT, rollover: int | None = None):
        self.cards = cards
        self.rollover = rollover
        self.data_dir = tmp_path / "data"
        self.anki_dir = self.data_dir / "anki"
        self._original: str = ""

    def __enter__(self) -> ReviewEnv:
        self.anki_dir.mkdir(parents=True)
        build_collection(self.anki_dir / "collection.anki2", self.cards, self.rollover)
        write_study(self.data_dir, self.cards)
        self._original = settings.data_dir_override
        object.__setattr__(settings, "data_dir_override", str(self.data_dir))
        study_repository.reset()
        # 上一个环境的 collection / 缓存不能带进来。
        review_collection._collection = None
        review_collection._suspended["value"] = False
        review_collection._snapshot_due["value"] = False
        review_collection._generation["value"] += 1
        schedule.reset_pending()
        history.invalidate(full=True)
        return self

    def __exit__(self, *_: object) -> bool:
        review_collection.close()
        object.__setattr__(settings, "data_dir_override", self._original)
        study_repository.reset()
        schedule.reset_pending()
        history.invalidate(full=True)
        return False

    # 基础读取 -------------------------------------------------------------
    @property
    def col(self) -> Collection:
        return review_collection.instance()

    @property
    def card_ids(self) -> list[int]:
        return [int(row[0]) for row in self.col.db.all("select id from cards order by id")]

    def card(self, card_id: int) -> Any:
        return self.col.get_card(int(card_id))

    def snapshot(self, card_id: int) -> tuple[int, ...]:
        card = self.card(card_id)
        return (
            int(card.type),
            int(card.queue),
            int(card.due),
            int(card.ivl),
            int(card.factor),
            int(card.reps),
            int(card.lapses),
            int(card.left),
            int(card.nid),
        )

    def qid(self, card_id: int) -> str:
        return str(self.col.get_note(self.card(card_id).nid)["QID"])

    def revlog_count(self) -> int:
        return int(self.col.db.scalar("select count(*) from revlog") or 0)

    # 直接摆调度状态 -------------------------------------------------------
    def set_limits(self, new: int | None, rev: int | None) -> None:
        deck_config.set_config(new, rev)

    def set_review(self, card_id: int, days_offset: int, ivl: int = 10) -> None:
        self.col.db.execute(
            "update cards set type = 2, queue = 2, due = ?, ivl = ?, factor = 2500, "
            "reps = 3, left = 0 where id = ?",
            self.col.sched.today + days_offset,
            ivl,
            int(card_id),
        )

    def set_learning(
        self, card_id: int, *, seconds: int | None = None, day_offset: int = 0
    ) -> None:
        if seconds is None:
            self.col.db.execute(
                "update cards set type = 1, queue = 3, due = ?, ivl = 0, left = 2 where id = ?",
                self.col.sched.today + day_offset,
                int(card_id),
            )
            return
        self.col.db.execute(
            "update cards set type = 1, queue = 1, due = ?, ivl = 0, left = 2 where id = ?",
            int(time.time()) + seconds,
            int(card_id),
        )

    # 走站点自己的复习服务 -------------------------------------------------
    def queue(self, limit: int = 1) -> Any:
        return review_service.queue(limit)

    def pending_states(self, card_id: int) -> Any:
        cached = pending.peek(card_id)
        assert cached is not None, "取卡后没有登记待评分状态"
        return cached[0]

    def answer(self, card_id: int, rating: int, client: str = "tab-a") -> Any:
        return review_service.answer(
            AnswerPayload(card_id=int(card_id), rating=rating, client_id=client)
        )

    def undo(self, token: str, client: str = "tab-a") -> Any:
        return review_service.undo(UndoPayload(token=token, client_id=client))

    def stats(self, client: str = "tab-a") -> Any:
        return review_service.stats(client)

    def add_revlog(self, card_id: int, at_ms: int, kind: int = 1) -> None:
        self.col.db.execute(
            "insert into revlog (id, cid, usn, ease, ivl, lastIvl, factor, time, type) "
            "values (?, ?, -1, 3, 10, 10, 2500, 5000, ?)",
            int(at_ms),
            int(card_id),
            int(kind),
        )
