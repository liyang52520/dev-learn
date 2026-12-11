"""评分 / 撤销与 Anki 调度器的契约。

每条断言都以 Anki 自己返回的 `SchedulingState` 为准，而不是站点里猜的间隔：
评分后落库的 type / queue / due / ivl / left 必须与用户在按钮上看到的状态完全一致，
撤销必须把卡片与 revlog 精确还原。
"""

from __future__ import annotations

import time
from typing import Any

import pytest

from app.core.errors import AppError
from app.features.review import collection as review_collection
from app.features.review import deck_config, pending, schedule
from app.tests.review_harness import ReviewEnv


def _predicted(env: ReviewEnv, card_id: int, rating: int) -> Any:
    states = env.pending_states(card_id)
    return {1: states.again, 2: states.hard, 3: states.good, 4: states.easy}[rating]


def _assert_card_matches(env: ReviewEnv, card_id: int, state: Any) -> None:
    card = env.card(card_id)
    today = env.col.sched.today
    assert state.WhichOneof("kind") == "normal", "只支持标准调度状态"
    inner = state.normal.WhichOneof("kind")
    if inner == "review":
        predicted = state.normal.review
        assert (card.type, card.queue) == (2, 2)
        assert card.ivl == predicted.scheduled_days
        assert card.due == today + predicted.scheduled_days
        return
    if inner == "learning":
        predicted = state.normal.learning
        assert card.type in (1, 3)
        assert card.queue in (1, 3)
        assert card.left == predicted.remaining_steps
        if card.queue == 1:
            # Anki 会给学习步骤加正向 fuzz（实测 0–24%），不能要求与秒数完全相等。
            delta = int(card.due) - int(time.time())
            step = predicted.scheduled_secs
            assert step <= delta <= step * 1.3 + 60, "学习步的到期时间偏离预测太多"
        else:
            assert int(card.due) == today + max(1, predicted.scheduled_secs // 86400)
        return
    if inner == "relearning":
        predicted = state.normal.relearning
        assert (card.type, card.queue) == (3, 1)
        assert card.left == predicted.learning.remaining_steps
        return
    raise AssertionError(f"未覆盖的调度状态：normal.{inner}")


def test_queue_comes_from_the_real_scheduler(review_env: ReviewEnv) -> None:
    queue = review_env.queue(1)
    assert queue.cards and queue.cards[0].state == "new"
    counts = tuple(int(value) for value in review_env.col.sched.counts())
    assert (queue.counts.new, queue.counts.learning, queue.counts.review) == counts

    # 站点打开 collection 时会自动开 FSRS；这里验证状态里确实带 FSRS 记忆数据。
    easy = review_env.pending_states(queue.cards[0].card_id).easy
    assert easy.normal.review.HasField("memory_state"), "FSRS 没有真正启用"
    assert deck_config.get_config()["fsrs_enabled"] is True


@pytest.mark.parametrize("rating", [1, 2, 3, 4])
def test_rating_lands_in_the_predicted_state(review_env: ReviewEnv, rating: int) -> None:
    card = review_env.queue(1).cards[0]
    predicted = _predicted(review_env, card.card_id, rating)

    review_env.answer(card.card_id, rating)

    _assert_card_matches(review_env, card.card_id, predicted)
    row = review_env.col.db.first("select ease, type from revlog order by id desc limit 1")
    assert int(row[0]) == rating, "revlog 记录的评分与用户点击不一致"
    assert int(row[1]) == 0
    assert review_env.revlog_count() == 1


def test_lapsed_review_card_enters_relearning(review_env: ReviewEnv) -> None:
    card_id = review_env.card_ids[0]
    review_env.set_review(card_id, days_offset=-1)
    review_env.set_limits(0, 9999)  # 只发到期复习卡，保证它是队首
    card = review_env.queue(1).cards[0]
    assert (card.card_id, card.state) == (card_id, "review")
    predicted = _predicted(review_env, card_id, 1)

    review_env.answer(card_id, 1)

    _assert_card_matches(review_env, card_id, predicted)
    assert int(review_env.card(card_id).lapses) == 1


def test_undo_restores_card_and_removes_revlog(review_env: ReviewEnv) -> None:
    card_id = review_env.card_ids[0]
    before = review_env.snapshot(card_id)

    rated = review_env.answer(card_id, 3)
    assert review_env.revlog_count() == 1

    review_env.undo(rated.undo_token)

    assert review_env.snapshot(card_id) == before, "撤销没有把卡片精确还原"
    assert review_env.revlog_count() == 0
    # 撤销后同一张卡可以直接重评，不需要重新取卡。
    review_env.answer(card_id, 3)
    assert review_env.revlog_count() == 1


def test_undo_token_is_single_use_and_tab_bound(review_env: ReviewEnv) -> None:
    card_id = review_env.card_ids[0]
    rated = review_env.answer(card_id, 3, client="tab-a")

    with pytest.raises(AppError) as other_tab:
        review_env.undo(rated.undo_token, client="tab-b")
    assert other_tab.value.code == "undo_expired"

    review_env.undo(rated.undo_token, client="tab-a")
    with pytest.raises(AppError) as twice:
        review_env.undo(rated.undo_token, client="tab-a")
    assert twice.value.code == "undo_expired"


def test_rating_without_pending_snapshot_is_still_completed(review_env: ReviewEnv) -> None:
    """服务重启 / 超过 30 分钟后，只要卡还在队首，评分就不能丢。"""
    card_id = review_env.card_ids[0]
    review_env.queue(1)
    pending.clear()

    review_env.answer(card_id, 3)

    assert review_env.revlog_count() == 1
    assert int(review_env.card(card_id).reps) == 1


def test_rating_the_same_card_twice_is_a_conflict(review_env: ReviewEnv) -> None:
    """同一张卡被另一个标签页评过之后，再评必须 409 且不能写脏数据。"""
    cards = review_env.queue(2).cards
    first, second = cards[0].card_id, cards[1].card_id
    review_env.answer(first, 3)
    review_env.answer(second, 3)
    reviews = review_env.revlog_count()

    with pytest.raises(AppError) as err:
        review_env.answer(second, 3)
    assert err.value.code == "card_not_pending"
    assert review_env.revlog_count() == reviews, "重复评分写入了 revlog"


def test_answer_survives_close_and_reopen(review_env: ReviewEnv) -> None:
    card_id = review_env.card_ids[0]
    review_env.answer(card_id, 4)
    snapshot = review_env.snapshot(card_id)
    reviews = review_env.revlog_count()

    review_collection.close()
    review_collection._collection = None

    assert review_env.snapshot(card_id) == snapshot
    assert review_env.revlog_count() == reviews


@pytest.mark.parametrize("rating", [0, 5])
def test_invalid_rating_is_rejected_before_writing(review_env: ReviewEnv, rating: int) -> None:
    card = review_env.queue(1).cards[0]
    with pytest.raises(AppError) as err:
        schedule.answer(card.card_id, rating)
    assert err.value.status == 400
    assert review_env.revlog_count() == 0


def test_touch_recovers_an_expired_snapshot(review_env: ReviewEnv) -> None:
    card_id = review_env.card_ids[0]
    review_env.queue(1)
    pending.clear()

    schedule.touch(card_id)
    assert pending.peek(card_id) is not None

    with pytest.raises(AppError) as err:
        schedule.touch(review_env.card_ids[5])
    assert err.value.code == "stale_card"
