"""复习链路在真实 Anki collection 上的端到端约束。

单元测试用 mock 覆盖了撤销凭证的绑定规则（`test_review_undo.py`），但评分与
409 恢复依赖真实调度器的行为，mock 测不出来。这里用真实 collection 跑一遍，
把三个关键前提钉住：

1. 评分后今日计数 +1，撤销后回到原值（`undo` 真的回滚了调度状态）；
2. 同一张卡连续评两次，第二次必须 409 `card_not_pending`；
3. **`pending` 失效但卡片从未被评过时，重取 `/api/review/queue` 能找回同一张卡，
   重试同一个评分成功** —— 这是前端 `review/rate-core.ts` 的 409 恢复逻辑
   唯一依赖的假设，改了调度器或队列登记方式必须重跑这条。
"""

from __future__ import annotations

import shutil
from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.core import security
from app.core.config import settings
from app.features.review import schedule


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


def _today(client: TestClient, client_id: str) -> int:
    return client.get(f"/api/review/stats?clientId={client_id}").json()["today"]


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
    schedule._pending.clear()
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
