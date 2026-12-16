"""远端地址配置：校验、连通性探测与改写 origin。

地址的唯一真相仍是数据仓自己的 `.git/config`，这里只负责安全地改写它。
换仓库不会搬历史：地址变了之后，本机分支名与远端对不上时推送会被拒，
需要用户自己决定「推送本机」还是「用对方覆盖本机」。
"""

from __future__ import annotations

import contextlib
import re
from typing import Literal

from app.core.errors import AppError
from app.features.backup import repository as repo
from app.features.backup import status
from app.features.backup.schemas import BackupRemoteProbe, BackupRemoteUpdate

# 只放行 git 能认的传输方式；同机自建裸仓用绝对路径，也允许 file://。
# 以 - 开头的地址会被 git 当成选项，单独挡掉（见 _validate）。
_ALLOWED = re.compile(
    r"^("
    r"https?://[^\s]+"
    r"|ssh://[^\s]+"
    r"|git://[^\s]+"
    r"|file://[^\s]+"
    r"|[A-Za-z0-9._-]+@[^\s:]+:[^\s]+"
    r"|/[^\s]*"
    r"|~[^\s]*"
    r")$"
)
_BRANCH = re.compile(r"^[A-Za-z0-9._/-]+$")


def _validate(raw: str) -> str:
    url = raw.strip()
    if not url:
        raise AppError("远端地址不能为空", code="backup_remote_invalid", status=400)
    if len(url) > 500:
        raise AppError("远端地址过长", code="backup_remote_invalid", status=400)
    if any(ch in url for ch in "\r\n\t\x00"):
        raise AppError("远端地址含非法字符", code="backup_remote_invalid", status=400)
    # 以 - 开头会被 git 当成选项，等于把参数塞进命令行。
    if url.startswith("-") or not _ALLOWED.match(url):
        raise AppError(
            "只支持 https://、ssh://、git:// 或 git@主机:路径 形式的地址",
            code="backup_remote_invalid",
            status=400,
        )
    return url


def _mask(url: str) -> str:
    """https://user:token@host/... 里把 token 换成 ***，避免回显到页面。"""
    return re.sub(r"(https?://)([^/@]+)@", r"\1***@", url)


def valid_branch(name: str) -> bool:
    if not name or len(name) > 120:
        return False
    if name.startswith(("-", "/", ".")) or name.endswith(("/", ".", ".lock")):
        return False
    if ".." in name or "//" in name or "@{" in name:
        return False
    return bool(_BRANCH.fullmatch(name))


def current() -> str:
    return repo.remote_url()


def _set_remote_url(url: str) -> None:
    """改写 origin 地址；没有 origin 时新建。只动配置，不碰工作区与历史。"""
    if repo.remote_url():
        repo.git("remote", "set-url", "origin", url)
        return
    repo.git("remote", "add", "origin", url)


def _ls_remote_heads(url: str, timeout: int = 60) -> list[str]:
    """探测某个地址能否连通；返回远端分支名，空列表表示仓库为空。"""
    result = repo.git("ls-remote", "--heads", url, timeout=timeout)
    if result.returncode != 0:
        raise repo.GitError(repo.error_text(result))
    names: list[str] = []
    for line in result.stdout.splitlines():
        _, _, ref = line.partition("\t")
        ref = ref.strip()
        if ref.startswith("refs/heads/"):
            names.append(ref[len("refs/heads/") :])
    return sorted(names)


def _prune_tracking() -> None:
    """删掉本地缓存的 origin/* 跟踪分支；换远端地址后它们已无意义。"""
    result = repo.git("for-each-ref", "--format=%(refname)", "refs/remotes/origin")
    if result.returncode != 0:
        return
    for ref in result.stdout.splitlines():
        ref = ref.strip()
        if ref:
            repo.git("update-ref", "-d", ref)


def probe(url: str) -> BackupRemoteProbe:
    """只读探测：能不能连上、有没有分支；不写任何配置。"""
    target = _validate(url)
    try:
        heads = _ls_remote_heads(target)
    except repo.GitError as exc:
        return BackupRemoteProbe(
            ok=False,
            url=_mask(target),
            branches=[],
            empty=False,
            message=f"连不上这个地址：{exc}",
        )
    if not heads:
        return BackupRemoteProbe(
            ok=True,
            url=_mask(target),
            branches=[],
            empty=True,
            message="地址可用，但仓库是空的（首次推送会建立分支）。",
        )
    preview = "、".join(heads[:6])
    more = f" 等 {len(heads)} 个分支" if len(heads) > 6 else ""
    return BackupRemoteProbe(
        ok=True,
        url=_mask(target),
        branches=heads,
        empty=False,
        message=f"地址可用，现有分支：{preview}{more}",
    )


def update(payload: BackupRemoteUpdate) -> BackupRemoteProbe:
    """改写 origin。换地址不动历史与工作区，所以不关闭 collection。

    先探测再落盘：连不上的地址不保存。否则一次手抖就把备份弄哑，
    而自动推送每天才跑一次，用户要等很久才会发现。
    """
    target = _validate(payload.url)
    if not repo.repo_ready():
        raise AppError(
            "backend/data 还不是独立 git 仓库，无法配置远端",
            code="backup_repo",
            status=400,
        )
    if repo.merge_in_progress():
        raise AppError("有未完成的合并，请先完成或取消合并", code="backup_merging", status=409)

    before = repo.remote_url()
    if before == target:
        return BackupRemoteProbe(
            ok=True,
            url=_mask(target),
            branches=[],
            empty=False,
            message="地址没有变化，无需保存。",
        )

    # 连不上就当场拒绝，不写配置。空仓库（ls-remote 成功但没分支）仍然算可用。
    checked = probe(target)
    if not checked.ok:
        raise AppError(
            f"这个地址连不上，未保存：{checked.message.removeprefix('连不上这个地址：')}",
            code="backup_remote_unreachable",
            status=400,
        )

    try:
        _set_remote_url(target)
    except repo.GitError as exc:
        raise AppError(f"写入远端地址失败：{exc}", code="backup_remote_failed", status=502) from exc

    # 换了地址之后，旧的远端跟踪分支全部作废，否则分支列表会把旧仓库的分支也列出来。
    with contextlib.suppress(repo.GitError):
        _prune_tracking()
    status.invalidate()

    return BackupRemoteProbe(
        ok=True,
        url=checked.url,
        branches=checked.branches,
        empty=checked.empty,
        message=f"已保存新地址：{checked.message}",
    )


def kind_of(url: str) -> Literal["https", "ssh", "git", "other"]:
    if url.startswith(("http://", "https://")):
        return "https"
    if url.startswith("ssh://") or (":" in url and "@" in url and not url.startswith("git://")):
        return "ssh"
    if url.startswith("git://"):
        return "git"
    return "other"
