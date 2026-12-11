"""与 Anki 调度器交互的薄适配层：提交一次评分、在队列被别处重建后补评。

调度队列缓存只认「上次取卡结果的队首」，所以这里只在快照失效（服务重启、
超过 30 分钟、别的标签页刷新过队列）时重建队列，正常评分路径不碰它。
"""

from __future__ import annotations

import time
from typing import Any, cast

from anki import scheduler_pb2
from anki.utils import int_time

from app.features.review import collection


def fresh_states(card_id: int) -> Any | None:
    """重建调度队列后，如果这张卡仍排在队首就返回它的最新状态。"""
    queued = cast(Any, collection.instance().sched).get_queued_cards(fetch_limit=1)
    if queued.cards and queued.cards[0].card.id == card_id:
        return queued.cards[0].states
    return None


def submit(card_id: int, states: Any, rating: int, shown_at: float) -> None:
    """按用户点的按钮（1-4）提交评分；状态不匹配时由 Anki 抛 InvalidInput。"""
    new_state = {1: states.again, 2: states.hard, 3: states.good, 4: states.easy}[rating]
    elapsed = int((time.time() - shown_at) * 1000)
    cast(Any, collection.instance().sched).answer_card(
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
