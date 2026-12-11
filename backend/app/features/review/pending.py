"""待评分卡与撤销凭证（进程内状态，不落盘）。

浏览器只回 cardId + rating，Anki 的调度状态必须留在进程里，所以「用户正在看
哪张卡」用一张内存表记着：`card_id -> (各评分对应的状态, 首次展示时间, 过期时间)`。

撤销凭证同样是进程级：Anki 的撤销栈全局只有一步，只要中间发生过任何写操作
（评分 / 埋藏 / 标记 / 改配置），旧凭证就必须作废，否则撤销的会是别人的操作。
"""

from __future__ import annotations

import secrets
import time
from typing import Any

from app.features.review import collection

MAX_STATES = 64
# 快照只用来省掉评分前的排队校验；过期后 schedule.answer 会用最新队列状态补评，
# 评分不会因为这里过期而丢失。
PENDING_TTL = 30 * 60
UNDO_TTL = 10 * 60

_pending: dict[int, tuple[Any, float, float]] = {}
_active_undo: dict[str, Any] | None = None
# 浏览器此刻正在看的那张卡。Anki 只接受「上次取卡结果的队首」，而取卡结果
# 会被任何一次 get_queued_cards / counts 覆盖，所以必须知道「有没有人在看卡」：
# 有的话统计接口只能读缓存，不能去刷新调度队列。
_displayed: int | None = None


def prune() -> None:
    now = time.time()
    for key, (_, _, expires_at) in list(_pending.items()):
        if now > expires_at:
            _pending.pop(key, None)


def remember(card_id: int, states: Any) -> None:
    """登记一张刚下发给浏览器的卡；超过上限时按展示时间淘汰最旧的。"""
    now = time.time()
    _pending[card_id] = (states, now, now + PENDING_TTL)
    if len(_pending) > MAX_STATES:
        for key in sorted(_pending, key=lambda k: _pending[k][1])[:-MAX_STATES]:
            _pending.pop(key, None)


def peek(card_id: int) -> tuple[Any, float, float] | None:
    return _pending.get(card_id)


def extend(card_id: int) -> tuple[Any, float, float] | None:
    """显示答案时续期；卡片不存在或已过期时返回 None。"""
    cached = _pending.get(card_id)
    if not cached:
        return None
    states, shown_at, expires_at = cached
    if time.time() > expires_at:
        _pending.pop(card_id, None)
        return None
    renewed = (states, shown_at, time.time() + PENDING_TTL)
    _pending[card_id] = renewed
    return renewed


def forget(card_id: int) -> None:
    global _displayed
    _pending.pop(card_id, None)
    if _displayed == card_id:
        _displayed = None


def mark_displayed(card_id: int | None) -> None:
    """记下浏览器此刻正在看的卡；None 表示队列已空。"""
    global _displayed
    _displayed = card_id


def displayed() -> int | None:
    """有卡在展示时，调度队列缓存必须保持原样，不能重建。

    只看这张卡是否还在待评分表里且没过期：用户直接关掉标签页时不会有人来清
    这个标记，靠 TTL 自然失效，否则统计接口会一直返回旧数字。
    """
    card_id = _displayed
    if card_id is None:
        return None
    if peek(card_id) is None:
        return None
    return card_id


def restore(card_id: int, states: Any) -> None:
    """撤销后把评分前快照放回待评分表，紧接着重评同一张卡不会被判过期。"""
    now = time.time()
    _pending[card_id] = (states, now, now + PENDING_TTL)


def clear() -> None:
    """collection 被 git 改写前后调用：旧卡片状态与撤销凭证都已失效。"""
    global _displayed
    with collection.LOCK:
        _pending.clear()
        _displayed = None
        clear_undo()


def clear_undo() -> None:
    global _active_undo
    _active_undo = None


def valid_undo(client_id: str = "") -> str | None:
    """当前仍可用的撤销凭证；绑定 clientId，超过 10 分钟或撤销栈已变即失效。"""
    record = _active_undo
    if not record or record["client_id"] != client_id:
        return None
    if time.time() - float(record["at"]) > UNDO_TTL:
        clear_undo()
        return None
    with collection.LOCK:
        try:
            if not collection.instance().undo_status().undo:
                return None
        except Exception:  # noqa: BLE001 - 读不到撤销栈就当没有凭证
            return None
    return str(record["token"])


def issue_undo(card_id: int, states: Any, client_id: str) -> str:
    """评分成功后签发一次性凭证，同时作废旧凭证。"""
    global _active_undo
    token = secrets.token_urlsafe(18)
    _active_undo = {
        "token": token,
        "client_id": client_id,
        "card_id": card_id,
        "states": states,
        "at": time.time(),
    }
    return token


def take_undo() -> dict[str, Any]:
    """取出并作废当前凭证（撤销成功后调用）。"""
    global _active_undo
    record = _active_undo or {}
    _active_undo = None
    return record
