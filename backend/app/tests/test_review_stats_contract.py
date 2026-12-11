"""复习统计与 Anki 学习日的契约。

统计口径必须和 Anki 自己的调度结果一致：到期量、新卡余量、日限额与换日边界，
错一个数字用户都会以为「今天学完了」或「还有卡没学」。
"""

from __future__ import annotations

import time
from datetime import datetime
from pathlib import Path

from app.features.review import daytime, history, overview
from app.tests.review_harness import ReviewEnv


def test_today_counts_track_rating_and_undo(review_env: ReviewEnv) -> None:
    assert review_env.stats().today == 0
    card = review_env.queue(1).cards[0]

    rated = review_env.answer(card.card_id, 3)
    assert rated.progress.today == 1
    stats = review_env.stats()
    assert (stats.today, stats.today_new, stats.total_answers) == (1, 1, 1)

    review_env.undo(rated.undo_token)
    stats = review_env.stats()
    assert (stats.today, stats.today_new, stats.total_answers) == (0, 0, 0)


def test_due_total_counts_only_cards_anki_would_serve(review_env: ReviewEnv) -> None:
    ids = review_env.card_ids
    review_env.set_review(ids[0], -1)
    review_env.set_review(ids[1], 0)
    review_env.set_review(ids[2], 1)
    review_env.set_learning(ids[3], seconds=-60)
    review_env.set_learning(ids[4], seconds=600)
    review_env.set_learning(ids[5], day_offset=0)
    review_env.set_learning(ids[6], day_offset=1)

    stats = review_env.stats()

    assert stats.due_total == 4, "到期量把未来卡或新卡算进来了"
    assert stats.new_remaining == 1
    assert stats.learned_cards == 7


def test_due_tomorrow_covers_overdue_and_tomorrow(review_env: ReviewEnv) -> None:
    for card_id, offset in zip(review_env.card_ids, (-1, 0, 1, 3), strict=False):
        review_env.set_review(card_id, offset)

    assert review_env.stats().due_tomorrow == 3


def test_new_limit_is_enforced_and_reported(review_env: ReviewEnv) -> None:
    review_env.set_limits(2, 9999)
    first = review_env.queue(10)
    assert first.counts.new == 2
    assert [card.state for card in first.cards].count("new") == 2

    for _ in range(2):
        card = review_env.queue(10).cards[0]
        assert card.state == "new"
        review_env.answer(card.card_id, 4)

    stats = review_env.stats()
    assert stats.today_new == 2
    assert stats.new_limit_hit is True
    assert stats.phase == "new_quota"
    assert [card for card in review_env.queue(10).cards if card.state == "new"] == []


def test_review_limit_blocks_new_cards(review_env: ReviewEnv) -> None:
    """复习额度是总闸门：用完之后 Anki 也不再发新卡（与本机实测一致）。"""
    review_env.set_review(review_env.card_ids[0], -1)
    review_env.set_limits(5, 1)
    card = review_env.queue(1).cards[0]
    assert card.state == "review"

    review_env.answer(card.card_id, 3)
    stats = review_env.stats()

    assert stats.review_limit_hit is True
    assert stats.phase == "review_quota"
    assert all(offered.state != "new" for offered in review_env.queue(10).cards)


def test_next_due_epoch_follows_the_rollover(review_env: ReviewEnv) -> None:
    review_env.set_review(review_env.card_ids[0], 1)
    review_env.set_limits(0, 9999)
    rollover = int(review_env.col.sched.day_cutoff)

    assert review_env.stats().next_due_epoch == rollover

    # 额度为 0 等于暂停，不存在「明天自动恢复」，不能给出误导性的时间点。
    review_env.set_limits(0, 0)
    assert review_env.stats().next_due_epoch is None


def test_config_roundtrip_enables_fsrs(review_env: ReviewEnv) -> None:
    from app.features.review import deck_config

    deck_config.set_config(12, 34)
    cfg = deck_config.get_config()
    assert (cfg["new_per_day"], cfg["rev_per_day"]) == (12, 34)
    assert cfg["fsrs_enabled"] is True


def test_stats_polling_does_not_break_rating(review_env: ReviewEnv) -> None:
    """统计轮询不能重建调度队列，否则屏幕上这张卡会被到点的学习卡顶掉。"""
    first = review_env.queue(1).cards[0]
    rated = review_env.answer(first.card_id, 1)
    assert rated.next is not None
    shown = rated.next.card_id

    # 第一张卡的学习步已到点；思考期间前端每几秒拉一次统计。
    review_env.col.db.execute(
        "update cards set due = ? where id = ?", int(time.time()) - 10, first.card_id
    )
    for _ in range(3):
        assert review_env.stats().counts.new >= 0

    review_env.answer(shown, 3)
    assert review_env.revlog_count() == 2


def test_heatmap_uses_the_configured_learning_day(tmp_path: Path) -> None:
    """换日小时改到 6 点后，热力图与活跃天数必须还按 Anki 的学习日分组。"""
    with ReviewEnv(tmp_path, rollover=6) as env:
        assert env.col.get_config("rollover") == 6
        cutoff = int(env.col.sched.day_cutoff)
        assert datetime.fromtimestamp(cutoff).hour == 6

        ids = env.card_ids
        env.add_revlog(ids[0], (cutoff - 3600) * 1000)  # 学习日最后一小时
        env.add_revlog(ids[1], (cutoff - 8 * 3600) * 1000)

        history.invalidate(full=True)
        days, reviews, answers, _ = history.build()

        assert days == [{"date": daytime.today_key(), "count": 2}]
        assert (reviews, answers) == (2, 2)
        assert overview.build().active_days == 1
