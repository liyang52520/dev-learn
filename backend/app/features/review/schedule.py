"""复习调度：取卡、评分、撤销。

调度状态缓存在进程内存（`pending.py`），浏览器只回传 card_id + rating，
避免把 Anki 的调度对象序列化到前端。
"""

from __future__ import annotations

import re
import time
from typing import Any, cast

from anki import scheduler_pb2
from anki.cards import CardId
from anki.errors import InvalidInput, UndoEmpty
from anki.utils import int_time

from app.core.errors import AppError
from app.features.review import analytics, collection, pending

STATE_NAMES = {0: "new", 1: "learning", 2: "review", 3: "relearning"}

BURY_MODES = {
    "bury": scheduler_pb2.BuryOrSuspendCardsRequest.BURY_USER,
    "suspend": scheduler_pb2.BuryOrSuspendCardsRequest.SUSPEND,
}


_LABEL_UNITS = {"m": "分钟", "h": "小时", "d": "天", "mo": "个月", "y": "年"}
_LABEL_RE = re.compile(r"^(<)?(\d+(?:\.\d+)?)(mo|m|h|d|y)$")


def _localize_label(text: str) -> str:
    """把 Anki 的 <1m / 9d / 4mo 转成中文，避免和月（mo）混淆。"""
    match = _LABEL_RE.match(text)
    if not match:
        return text
    prefix, value, unit = match.groups()
    return f"{prefix or ''}{value} {_LABEL_UNITS[unit]}"


def _clean_label(text: str) -> str:
    cleaned = text.replace("\u2068", "").replace("\u2069", "")
    return _localize_label(cleaned)


_last_counts: dict[str, int] | None = None


def counts() -> dict[str, int]:
    """队列计数。有人正在看卡时**只读缓存**，绝不刷新调度队列。

    Anki 的 `sched.counts()` 内部就是 `get_queued_cards()`，会重建队列缓存：只要
    期间有学习卡到点，队首就换成那张卡，用户屏幕上正在看的那张立刻评不了
    （`InvalidInput: not at top of queue`）。而 `/api/review/stats` 每几秒被前端
    调一次，等于持续把这个缓存往「最新队列」上推。

    所以只要 `pending.displayed()` 显示还有卡在用户屏幕上，这里就返回取卡时缓存的
    计数；只有队列空闲（没人看卡，重建队列也不会打断谁）时才真的问 Anki，保证
    后台统计页和冷启动看到的都是准数。
    """
    global _last_counts
    if pending.displayed() is not None and _last_counts is not None:
        return dict(_last_counts)
    with collection.LOCK:
        new, learning, review = collection.instance().sched.counts()
        return remember_counts(new, learning, review)


def remember_counts(new: int, learning: int, review: int) -> dict[str, int]:
    """取卡/评分后更新缓存计数；只有这里和 `reset_pending` 能改它。"""
    global _last_counts
    _last_counts = {"new": int(new), "learning": int(learning), "review": int(review)}
    return dict(_last_counts)


def _forget_counts() -> None:
    """丢掉计数缓存，让下一次 `counts()` 重新问 Anki（撤销后计数一定变了）。"""
    global _last_counts
    _last_counts = None


def clear_undo() -> None:
    """外部写操作（如修改每日额度）后调用，避免撤销到别的操作。"""
    pending.clear_undo()


def reset_pending() -> None:
    """collection 被 git 改写前后调用：旧卡片状态、撤销凭证与计数缓存都已失效。"""
    global _last_counts
    pending.clear()
    _last_counts = None


def undo_token(client_id: str = "") -> str | None:
    return pending.valid_undo(client_id)


def can_undo(client_id: str = "") -> bool:
    return pending.valid_undo(client_id) is not None


def queue_view(limit: int = 1) -> dict[str, Any]:
    with collection.LOCK:
        col = collection.instance()
        sched = cast(Any, col.sched)
        collection.deck()
        pending.prune()
        queued = sched.get_queued_cards(fetch_limit=limit)
        items: list[dict[str, Any]] = []
        for queued_card in queued.cards:
            note = col.get_note(queued_card.card.note_id)
            labels = [_clean_label(text) for text in sched.describe_next_states(queued_card.states)]
            pending.remember(queued_card.card.id, queued_card.states)
            items.append(
                {
                    "card_id": queued_card.card.id,
                    "qid": note["QID"],
                    "state": STATE_NAMES.get(queued_card.card.ctype, "unknown"),
                    "labels": labels,
                    # 队列里的 card 是 protobuf 快照，没有 user_flag，要回库读。
                    "flag": int(col.get_card(queued_card.card.id).user_flag() or 0),
                }
            )
        # 记下这次下发的是哪张卡：只要它还在屏幕上，统计接口就不能重建队列。
        pending.mark_displayed(queued.cards[0].card.id if queued.cards else None)
        return {
            "cards": items,
            # 取卡是唯一「重建队列」的入口，顺手把计数缓存成这次的快照，
            # 让 /stats 不必再调 sched.counts() 去刷新队列。
            "counts": remember_counts(queued.new_count, queued.learning_count, queued.review_count),
            "due_total": analytics.due_total(),
        }


def touch(card_id: int) -> dict[str, Any]:
    """显示答案时续期，避免「思考超过 30 分钟」在评分前过期。"""
    with collection.LOCK:
        if not pending.peek(card_id):
            raise AppError(
                "这张卡已被其他标签页处理或服务已重启，请重新取卡",
                code="card_not_pending",
                status=409,
            )
        if not pending.extend(card_id):
            raise AppError(
                "这张卡已过期，请重新取卡",
                code="stale_card",
                status=409,
            )
    return {"ok": True}


def answer(card_id: int, rating: int, client_id: str = "") -> dict[str, Any]:
    if rating not in (1, 2, 3, 4):
        raise AppError("rating 必须是 1-4", code="invalid_params", status=400)
    with collection.LOCK:
        cached = pending.peek(card_id)
        if not cached:
            raise AppError(
                "这张卡已被其他标签页处理或服务已重启，请重新取卡",
                code="card_not_pending",
                status=409,
            )
        states, shown_at, expires_at = cached
        if time.time() > expires_at:
            pending.forget(card_id)
            raise AppError(
                "思考时间超过 30 分钟，这张卡已重新排队，请重新取卡",
                code="stale_card",
                status=409,
            )
        sched = cast(Any, collection.instance().sched)
        new_state = {1: states.again, 2: states.hard, 3: states.good, 4: states.easy}[rating]
        elapsed = int((time.time() - shown_at) * 1000)
        try:
            sched.answer_card(
                scheduler_pb2.CardAnswer(
                    card_id=card_id,
                    current_state=states.current,
                    new_state=new_state,
                    # CardAnswer.rating 从 0 开始（AGAIN=0…EASY=3），站点传 1-4，必须减一。
                    rating=cast(Any, rating - 1),
                    answered_at_millis=int_time(1000),
                    milliseconds_taken=max(0, min(elapsed, 120_000)),
                )
            )
        except InvalidInput:
            # 只有「有人刷新过调度队列、且有学习卡刚好到点」时才会走到这里：
            # 缓存队首变成了那张到点的学习卡，用户屏幕上这张就评不了了。
            # 绝大多数情况（包括干等很久）Anki 都用缓存队列，评分照常成功，
            # 所以这里不能做「先刷新队列核对队首」——那会把本来能评的卡挤掉。
            pending.forget(card_id)
            raise AppError(
                "这张卡的状态已变化，请重新取卡",
                code="stale_card",
                status=409,
            ) from None
        pending.forget(card_id)
        token = pending.issue_undo(card_id, states, client_id)
        collection.mark_dirty()
        following = queue_view(1)
        return {
            "counts": following["counts"],
            "due_total": following["due_total"],
            "progress": progress(client_id),
            "next": following["cards"][0] if following["cards"] else None,
            "undo_token": token,
        }


def undo(token: str, client_id: str = "") -> dict[str, Any]:
    with collection.LOCK:
        expected = pending.valid_undo(client_id)
        if not expected or token != expected:
            raise AppError(
                "这次撤销已失效：只能撤销本标签页最近一次评分，且需在 10 分钟内",
                code="undo_expired",
                status=409,
            )
        record = pending.take_undo()
        card_id = int(record.get("card_id") or 0)
        states = record.get("states")
        try:
            collection.instance().undo()
        except UndoEmpty:
            # 撤销栈已被别的写操作清空（Anki 只保留一步撤销）。
            raise AppError(
                "这次撤销已失效：撤销栈已被后续操作覆盖",
                code="undo_expired",
                status=409,
            ) from None
        # Anki 的撤销把卡片还原到评分前的调度状态，用评分前的快照重新入表：
        # 这样撤销后马上重评同一张卡不会因为「不在队列里」被判过期。
        if card_id and states is not None:
            pending.forget(card_id)
            pending.restore(card_id, states)
        collection.mark_dirty()
        # 撤销把卡片放回了队列，缓存计数一定偏了，必须重新读。
        # 这一步会重建队列，但撤销后这张卡本来就该回到队首、前端紧接着还会重新取卡，
        # 所以这里的重建不会像 /stats 那样打断用户。
        _forget_counts()
        return {
            "counts": counts(),
            "due_total": analytics.due_total(),
            "progress": progress(client_id),
        }


def card_action(
    card_id: int, action: str, client_id: str = "", flag: int | None = None
) -> dict[str, Any]:
    """埋藏、暂停或标记当前卡，然后直接给出下一张。"""
    if action == "flag":
        if flag is None or flag < 0 or flag > 7:
            raise AppError("flag 必须是 0-7", code="invalid_params", status=400)
    elif action not in BURY_MODES:
        raise AppError("不支持的卡片操作", code="invalid_params", status=400)
    with collection.LOCK:
        col = collection.instance()
        # 任何写操作都会让 Anki 的全局撤销栈指向它，旧评分不能再撤销。
        pending.clear_undo()
        if action == "flag":
            col.set_user_flag_for_cards(flag or 0, [CardId(card_id)])
            collection.mark_dirty()
            # 标记不改变到期时间，不要重新取卡，否则会丢掉已显示的答案、重置计时。
            return {
                "counts": counts(),
                "due_total": analytics.due_total(),
                "progress": progress(client_id),
                "next": None,
            }
        col._backend.bury_or_suspend_cards(card_ids=[card_id], note_ids=[], mode=BURY_MODES[action])
        pending.forget(card_id)
        collection.mark_dirty()
        following = queue_view(1)
        return {
            "counts": following["counts"],
            "due_total": following["due_total"],
            "progress": progress(client_id),
            "next": following["cards"][0] if following["cards"] else None,
        }


def progress(client_id: str = "") -> dict[str, Any]:
    """评分后立即回传的轻量进度，前端不必再请求一次统计。"""
    cards_today, new_today, review_today, relearn_today = analytics.today_card_counts()
    token = pending.valid_undo(client_id)
    return {
        "today": cards_today,
        "today_new": new_today,
        "today_review": review_today,
        "today_relearn": relearn_today,
        "new_remaining": analytics.new_remaining(),
        "can_undo": token is not None,
        "undo_token": token,
    }
