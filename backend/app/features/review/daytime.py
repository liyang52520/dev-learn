"""Anki 学习日：按 collection 的换日设置切分，服务端与前端共用同一个边界。

所有「今天」都必须走这里：直接取自然日会让换日前的评分落到错误的一天，
热力图、连续天数与本轮进度也会互相矛盾。

换日小时不写死：Anki 允许在 collection 里配置 `rollover`（默认 4 点），
`next_day_at` 已经是它算好的下一次换日时间，这里只做换算。
"""

from __future__ import annotations

from datetime import datetime, timedelta

from app.features.review import collection


def today_seq() -> int:
    """Anki 的「今天」序号，用于比较按天调度的 due。"""
    return int(collection.instance().sched.today)


def day_start_ms() -> int:
    """当前学习日 0 点的毫秒时间戳。"""
    return int(collection.instance().sched.day_cutoff - 86400) * 1000


def rollover_epoch() -> int:
    """下一次换日的秒级时间戳。"""
    return int(collection.instance().sched.day_cutoff)


def today_key() -> str:
    """当前学习日的 YYYY-MM-DD（本地时区），前端用它判断会话是否跨日。"""
    cutoff = rollover_epoch()
    return (datetime.fromtimestamp(cutoff) - timedelta(days=1)).date().isoformat()


def rollover_hour() -> int:
    """Anki 的换日小时，从它自己算出的 `next_day_at` 推导。"""
    return int(datetime.fromtimestamp(rollover_epoch()).hour)


def day_shift() -> str:
    """把毫秒时间戳折算成学习日时用的 SQLite 修饰符（默认 `-4 hours`）。

    热力图与活跃天数都按 SQL 里的本地日期分组，偏移必须和 Anki 的换日一致，
    否则换日不是 4 点时这些统计会整体错一天。
    """
    return f"-{rollover_hour()} hours"
