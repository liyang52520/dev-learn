"""全局测试夹具：真实 Anki collection 的临时复习环境。"""

from __future__ import annotations

from collections.abc import Iterator
from pathlib import Path

import pytest

from app.tests.review_harness import ReviewEnv


@pytest.fixture()
def review_env(tmp_path: Path) -> Iterator[ReviewEnv]:
    with ReviewEnv(tmp_path) as env:
        yield env
