"""题库编辑与 Anki 卡片的同步契约。

改题只改 note 字段、不动调度；删题删卡片；题号重排保住同一张卡的学习进度。
这些是长期使用里最容易悄悄丢进度的地方。
"""

from __future__ import annotations

from typing import Any

from app.features.review import bank_sync
from app.features.study import service as study_service
from app.tests.review_harness import TOPIC_ID, ReviewEnv


def _topic(env: ReviewEnv) -> dict[str, Any]:
    topic = study_service.topic_document(TOPIC_ID)
    assert topic is not None
    return dict(topic)


def _question(env: ReviewEnv, qid: str) -> dict[str, Any]:
    question = next(item for item in _topic(env)["questions"] if item["key"] == f"{TOPIC_ID}/{qid}")
    return dict(question)


def test_edit_question_keeps_scheduling(review_env: ReviewEnv) -> None:
    card_id = review_env.queue(1).cards[0].card_id
    review_env.answer(card_id, 4)
    before = review_env.snapshot(card_id)
    reviews = review_env.revlog_count()

    question = _question(review_env, "q001")
    question["title"] = "改过的题"
    assert bank_sync.update_question(_topic(review_env), question) is True

    assert review_env.snapshot(card_id) == before, "改题把学习进度重置了"
    assert review_env.revlog_count() == reviews
    note = review_env.col.get_note(review_env.card(card_id).nid)
    assert note["Question"] == "改过的题"
    assert note["QID"] == f"{TOPIC_ID}/q001"


def test_delete_question_removes_only_that_card(review_env: ReviewEnv) -> None:
    keep = review_env.card_ids[0]
    before = review_env.snapshot(keep)

    assert bank_sync.delete_question(f"{TOPIC_ID}/q002") is True

    remaining = [review_env.qid(card_id) for card_id in review_env.card_ids]
    assert f"{TOPIC_ID}/q002" not in remaining
    assert review_env.snapshot(keep) == before


def test_reindex_keeps_progress_under_the_new_qid(review_env: ReviewEnv) -> None:
    ids = review_env.card_ids
    progress_card = next(cid for cid in ids if review_env.qid(cid) == f"{TOPIC_ID}/q003")
    # 只发到期复习卡，让它成为队首并评一次，制造真实学习进度。
    review_env.set_review(progress_card, -1)
    review_env.set_limits(0, 9999)
    review_env.queue(1)
    review_env.answer(progress_card, 4)
    before = review_env.snapshot(progress_card)

    assert bank_sync.delete_question(f"{TOPIC_ID}/q002") is True
    moved = {**_question(review_env, "q003"), "id": "q002", "no": 2, "key": f"{TOPIC_ID}/q002"}
    assert bank_sync.reindex_questions(_topic(review_env), [("demo/q003", "demo/q002", moved)]) == 1

    assert review_env.snapshot(progress_card) == before, "重排题号把卡片学习进度丢了"
    assert review_env.qid(progress_card) == f"{TOPIC_ID}/q002"
    qids = [review_env.qid(card_id) for card_id in review_env.card_ids]
    assert len(qids) == len(set(qids)), "重排后出现重复 QID"
