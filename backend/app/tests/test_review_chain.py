"""复习链路在真实 Anki collection 上的端到端约束。

单元测试用 mock 覆盖了撤销凭证的绑定规则（`test_review_undo.py`），但评分与
409 恢复依赖真实调度器的行为，mock 测不出来。这里用真实 collection 跑一遍，
把关键前提钉住：

1. 评分后今日计数 +1，撤销后回到原值（`undo` 真的回滚了调度状态）；
2. 同一张卡连续评两次，第二次必须 409 `card_not_pending`；
3. **`pending` 失效但卡片从未被评过时，重取 `/api/review/queue` 能找回同一张卡，
   重试同一个评分成功** —— 这是前端 `review/rate-core.ts` 的 409 恢复逻辑
   唯一依赖的假设，改了调度器或队列登记方式必须重跑这条；
4. **评分不受「队首是不是这张卡」影响**：Anki 的 `answer_card` 只核对当前缓存的
   队首，而这个缓存只在取卡时刷新。用户干等很久、另一张学习卡到点，都不影响评分。
   反过来，任何多余的 `get_queued_cards()` 都会刷新缓存把卡挤掉——所以这里既验证
   「不刷新时能评」，也验证「`/stats` 不会偷偷刷新」。
"""

from __future__ import annotations

import shutil
import time
from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.core import security
from app.core.config import settings
from app.features.review import pending, schedule


@pytest.fixture()
def live(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> Iterator[TestClient]:
    """把数据目录指向临时副本，用真实 collection 跑，绝不碰 backend/data。"""
    source = Path(__file__).resolve().parents[2] / "data"
    if not (source / "anki" / "collection.anki2").is_file():
        pytest.skip("没有 collection.anki2，跳过真实链路测试")

    sandbox = tmp_path / "data"
    shutil.copytree(source / "anki", sandbox / "anki")
    (sandbox / "study").mkdir()
    for path in (source / "study").glob("*.json"):
        shutil.copy(path, sandbox / "study" / path.name)
    (sandbox / "blog" / "posts").mkdir(parents=True)
    (sandbox / "blog" / "drafts").mkdir()

    # Settings 是 frozen dataclass（monkeypatch.setattr 同样会被拒绝），
    # 目录由 data_dir_override 派生，只能绕过 frozen 注入并在结束时还原。
    original = settings.data_dir_override
    object.__setattr__(settings, "data_dir_override", str(sandbox))

    from app.main import create_app

    client = TestClient(create_app(), raise_server_exceptions=False)
    client.cookies.set(settings.cookie_name, security.issue_token())
    client.headers.update({"Origin": "http://testserver"})
    try:
        yield client
    finally:
        object.__setattr__(settings, "data_dir_override", original)
        schedule.reset_pending()
        from app.features.review import collection

        collection.close()


def _first_card(client: TestClient) -> int:
    queue = client.get("/api/review/queue?limit=20").json()
    assert queue["cards"], "队列为空，测试前提不成立"
    return queue["cards"][0]["cardId"]


def _second_card(client: TestClient) -> int:
    """队首之外的一张卡：真实场景里用户屏幕上就是这种卡。"""
    queue = client.get("/api/review/queue?limit=20").json()
    assert len(queue["cards"]) > 1, "队列不足两张卡，测试前提不成立"
    return queue["cards"][1]["cardId"]


def _today(client: TestClient, client_id: str) -> int:
    return client.get(f"/api/review/stats?clientId={client_id}").json()["today"]


def _make_learning_card_due(client: TestClient, card_id: int) -> None:
    """把一张学习卡改成「已经到点」，模拟用户思考了 1 分钟以上。"""
    from app.features.review import collection

    collection.instance().db.execute(
        "update cards set due = ? where id = ?", int(time.time()) - 120, card_id
    )


def test_rate_then_undo_restores_today(live: TestClient) -> None:
    card_id = _first_card(live)
    before = _today(live, "t1")

    rated = live.post(
        "/api/review/answer",
        json={"cardId": card_id, "rating": 3, "clientId": "t1"},
    )
    assert rated.status_code == 200
    token = rated.json()["undoToken"]
    assert _today(live, "t1") == before + 1

    undone = live.post("/api/review/undo", json={"token": token, "clientId": "t1"})
    assert undone.status_code == 200
    assert _today(live, "t1") == before, "撤销没有把调度状态回滚"


def test_second_rating_without_undo_conflicts(live: TestClient) -> None:
    card_id = _first_card(live)
    body = {"cardId": card_id, "rating": 1, "clientId": "t2"}

    assert live.post("/api/review/answer", json=body).status_code == 200
    again = live.post("/api/review/answer", json=body)

    assert again.status_code == 409
    assert again.json()["error"]["code"] == "card_not_pending"


def test_recovery_after_pending_loss_succeeds(live: TestClient) -> None:
    """前端 409 恢复的唯一依据：重取队列能把卡片重新登记为待评分。"""
    card_id = _first_card(live)

    # 模拟 30 分钟 TTL 过期或服务重启：卡片没被评过，但已不在待评分表里。
    pending._pending.clear()
    stale = live.post(
        "/api/review/answer",
        json={"cardId": card_id, "rating": 3, "clientId": "t3"},
    )
    assert stale.status_code == 409
    assert stale.json()["error"]["code"] == "card_not_pending"

    requeued = live.get("/api/review/queue?limit=20").json()
    assert any(card["cardId"] == card_id for card in requeued["cards"]), (
        "重取队列没有找回同一张卡，rate-core.ts 的恢复路径会退化成「这张卡已过期」"
    )

    retried = live.post(
        "/api/review/answer",
        json={"cardId": card_id, "rating": 3, "clientId": "t3"},
    )
    assert retried.status_code == 200, "重取队列后重试同一评分仍然失败"


def test_rating_non_head_card_conflicts_instead_of_500(live: TestClient) -> None:
    """队列第 2 张卡评分必须回 409，不能把调度器的 InvalidInput 漏成 500。

    Anki 只接受「上次取卡结果的队首」，第 2 张同样不行（实测 `not at top of
    queue`）。应用自身只取队首卡（`fetchQueue()` 默认 limit=1，伪装页取 5 张
    也只用 `cards[0]`），所以正常操作不会走到这里；但 `rate-core.ts` 的恢复路径
    会用 limit=20 重取队列，那时用户点的是第 2 张就有可能提交上来。这种情况
    必须给出可恢复的 409，不能 500。
    """
    card_id = _second_card(live)

    response = live.post(
        "/api/review/answer",
        json={"cardId": card_id, "rating": 3, "clientId": "t4"},
    )

    assert response.status_code == 409, (
        f"非队首卡评分返回了 {response.status_code}，调度器异常漏成了 500"
    )
    assert response.json()["error"]["code"] == "stale_card"


def test_stats_does_not_break_rating_after_learning_card_becomes_due(live: TestClient) -> None:
    """用户评「忘记」后思考很久、那张学习卡已到点，评分依然必须成功。

    这是最容易踩的坑：`/api/review/stats` 每几秒被前端调一次。如果它内部调
    `sched.counts()`（= `get_queued_cards()`），就会刷新队列缓存，把到点的学习卡
    顶回队首，用户屏幕上这张立刻评不了（`InvalidInput: not at top of queue`）。
    统计必须复用取卡时的计数缓存，不能自己去刷新调度队列。
    """
    first = _first_card(live)
    rated = live.post(
        "/api/review/answer",
        json={"cardId": first, "rating": 1, "clientId": "t5"},
    )
    assert rated.status_code == 200
    shown = rated.json()["next"]["cardId"]

    # 用户开始思考；第一张卡（学习步）已经到点。
    _make_learning_card_due(live, first)

    # 思考期间前端照常轮询统计。
    for _ in range(3):
        assert live.get("/api/review/stats?clientId=t5").status_code == 200

    response = live.post(
        "/api/review/answer",
        json={"cardId": shown, "rating": 3, "clientId": "t5"},
    )
    assert response.status_code == 200, "调过 /stats 之后评分失败：统计接口又去刷新调度队列了"


def test_stats_reports_cached_counts_without_rebuilding(live: TestClient) -> None:
    """`/stats` 的 counts 必须和最近一次取卡一致，且不触发队列重建。"""
    queue = live.get("/api/review/queue").json()
    stats = live.get("/api/review/stats?clientId=t6").json()

    assert stats["counts"] == queue["counts"], "统计里的队列计数与取卡结果不一致"
