"""复习相关的 SQL 小工具。

Anki 的 collection 是 SQLite，`features/review` 里有若干处直接拼 SQL 做统计。
这里只放「拼参数占位符」这类与业务无关的纯函数——统计逻辑本身留在各自的
`analytics.py` / `history.py` / `overview.py`，不把它们揉成一个大文件。
"""

from __future__ import annotations


def placeholders(ids: list[int]) -> str:
    """把 id 列表拼成 `?,?,?`，配合 `db.scalar(sql, *ids)` 使用。

    调用方必须保证 `ids` 非空：空列表会拼出 `in ()`，SQLite 直接报语法错。
    各统计入口都在 `collection.deck_ids()` 之后调用，那里保证至少有一个 deck。
    """
    if not ids:
        raise ValueError("placeholders() 需要至少一个 id")
    return ",".join("?" * len(ids))
