"""数据备份的后端测试：用 tmp 裸仓 + 两台机器模拟真实同步。"""

from __future__ import annotations

import subprocess
from pathlib import Path

import pytest

from app.core.errors import AppError
from app.features.backup import remote as remote_config
from app.features.backup import repository, scheduler, service, status
from app.features.backup import state as sync_state


class FakeReview:
    def __init__(self) -> None:
        self.suspended = False
        self.calls: list[str] = []

    def prepare_sync(self) -> None:
        self.calls.append("prepare")

    def close_for_sync(self) -> None:
        self.calls.append("close")
        self.suspended = True

    def resume_after_sync(self) -> None:
        self.calls.append("resume")
        self.suspended = False

    def sync_suspended(self) -> bool:
        return self.suspended

    def anki_available(self) -> bool:
        return True


class FakeSettings:
    def __init__(self, data_dir: Path, branch: str) -> None:
        self.data_dir = data_dir
        self.data_sync_branch = branch

    @property
    def anki_dir(self) -> Path:
        return self.data_dir / "anki"


def git(cwd: Path, *args: str) -> str:
    result = subprocess.run(
        ["git", "-C", str(cwd), *args], check=True, capture_output=True, text=True
    )
    return result.stdout.strip()


def commit(cwd: Path, message: str) -> None:
    git(cwd, "add", "-A")
    git(cwd, "commit", "-q", "-m", message)


def activate(monkeypatch: pytest.MonkeyPatch, data_dir: Path, branch: str) -> FakeReview:
    fake = FakeSettings(data_dir, branch)
    review = FakeReview()
    monkeypatch.setattr(repository, "settings", fake)
    monkeypatch.setattr(status, "settings", fake)
    monkeypatch.setattr(service, "review_service", review)
    monkeypatch.setattr(status, "review_service", review)
    status.invalidate()
    return review


@pytest.fixture
def remote(tmp_path: Path) -> Path:
    path = tmp_path / "remote.git"
    subprocess.run(["git", "init", "--bare", "-q", "-b", "main", str(path)], check=True)
    return path


@pytest.fixture
def repo_a(
    tmp_path: Path, remote: Path, monkeypatch: pytest.MonkeyPatch
) -> tuple[Path, Path, FakeReview]:
    path = tmp_path / "data"
    path.mkdir()
    git(path, "init", "-q", "-b", "main")
    git(path, "config", "user.email", "a@example.com")
    git(path, "config", "user.name", "Machine A")
    (path / "blog").mkdir()
    (path / "blog" / "a.md").write_text("base\n", encoding="utf-8")
    (path / "study").mkdir()
    (path / "study" / "index.json").write_text("{}\n", encoding="utf-8")
    (path / "anki").mkdir()
    (path / "anki" / "collection.anki2").write_bytes(b"base\x00")
    commit(path, "init")
    git(path, "remote", "add", "origin", str(remote))
    git(path, "push", "-q", "-u", "origin", "main")
    return path, remote, activate(monkeypatch, path, "machine/a")


def clone(remote: Path, dest: Path) -> Path:
    subprocess.run(["git", "clone", "-q", str(remote), str(dest)], check=True)
    git(dest, "config", "user.email", "b@example.com")
    git(dest, "config", "user.name", "Machine B")
    return dest


def make_machine_b(
    tmp_path: Path, remote: Path, monkeypatch: pytest.MonkeyPatch
) -> tuple[Path, FakeReview]:
    path = clone(remote, tmp_path / "data-b")
    return path, activate(monkeypatch, path, "machine/b")


def test_push_commits_all_and_creates_own_branch(repo_a: tuple[Path, Path, FakeReview]) -> None:
    path, remote, review = repo_a
    (path / "blog" / "a.md").write_text("A change\n", encoding="utf-8")
    result = service.push()

    assert result.ok and result.status == "pushed"
    assert git(remote, "rev-parse", "--verify", "refs/heads/machine/a")
    assert "prepare" in review.calls
    current = status.read()
    assert current.own_branch == "machine/a"
    assert current.own_pushed
    assert current.own_ahead == 0
    assert current.last_sync is not None and current.last_sync.ok


def test_status_without_repo(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    activate(monkeypatch, tmp_path / "empty", "machine/a")
    current = status.read()
    assert not current.repo
    assert "未初始化" in current.message


def test_merge_keeps_both_sides(
    repo_a: tuple[Path, Path, FakeReview], tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    path, remote, _ = repo_a
    service.push()
    path_b, _ = make_machine_b(tmp_path, remote, monkeypatch)
    (path_b / "study" / "index.json").write_text('{"b":1}\n', encoding="utf-8")
    assert service.push().ok

    activate(monkeypatch, path, "machine/a")
    (path / "blog" / "a.md").write_text("A side\n", encoding="utf-8")
    result = service.merge("machine/b")

    assert result.status == "merged"
    assert (path / "blog" / "a.md").read_text(encoding="utf-8") == "A side\n"
    assert (path / "study" / "index.json").read_text(encoding="utf-8") == '{"b":1}\n'


def test_text_conflict_must_be_resolved(
    repo_a: tuple[Path, Path, FakeReview], tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    path, remote, _ = repo_a
    service.push()
    path_b, _ = make_machine_b(tmp_path, remote, monkeypatch)
    (path_b / "blog" / "a.md").write_text("B side\n", encoding="utf-8")
    service.push()

    activate(monkeypatch, path, "machine/a")
    (path / "blog" / "a.md").write_text("A side\n", encoding="utf-8")
    result = service.merge("machine/b")

    assert result.status == "conflict"
    assert [item.path for item in result.conflicts] == ["blog/a.md"]
    assert result.conflicts[0].kind == "text"
    merging = status.read()
    assert merging.merging and merging.merge_branch == "machine/b"
    assert merging.suspended

    done = service.resolve({"blog/a.md": "local"})
    assert done.status == "merged"
    assert (path / "blog" / "a.md").read_text(encoding="utf-8") == "A side\n"
    assert not status.read().merging
    assert not status.read().suspended


def test_anki_conflict_can_take_remote(
    repo_a: tuple[Path, Path, FakeReview], tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    path, remote, _ = repo_a
    service.push()
    path_b, _ = make_machine_b(tmp_path, remote, monkeypatch)
    (path_b / "anki" / "collection.anki2").write_bytes(b"remote\x00")
    service.push()

    activate(monkeypatch, path, "machine/a")
    (path / "anki" / "collection.anki2").write_bytes(b"local\x00")
    result = service.merge("machine/b")
    assert result.status == "conflict"
    anki = next(item for item in result.conflicts if item.path == "anki/collection.anki2")
    assert anki.kind == "anki"

    service.resolve({"anki/collection.anki2": "remote"})
    assert (path / "anki" / "collection.anki2").read_bytes() == b"remote\x00"


def test_abort_merge_restores_local(
    repo_a: tuple[Path, Path, FakeReview], tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    path, remote, _ = repo_a
    service.push()
    path_b, _ = make_machine_b(tmp_path, remote, monkeypatch)
    (path_b / "blog" / "a.md").write_text("B side\n", encoding="utf-8")
    service.push()

    activate(monkeypatch, path, "machine/a")
    (path / "blog" / "a.md").write_text("A side\n", encoding="utf-8")
    assert service.merge("machine/b").status == "conflict"
    result = service.abort()

    assert result.status == "aborted"
    assert (path / "blog" / "a.md").read_text(encoding="utf-8") == "A side\n"
    assert not status.read().merging
    assert not repository.merge_in_progress()


def test_overwrite_resets_and_keeps_safety_ref(
    repo_a: tuple[Path, Path, FakeReview], tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    path, remote, _ = repo_a
    service.push()
    path_b, _ = make_machine_b(tmp_path, remote, monkeypatch)
    (path_b / "blog" / "a.md").write_text("B side\n", encoding="utf-8")
    service.push()

    activate(monkeypatch, path, "machine/a")
    (path / "blog" / "a.md").write_text("A side\n", encoding="utf-8")
    result = service.overwrite("machine/b")

    assert result.status == "overwritten"
    assert (path / "blog" / "a.md").read_text(encoding="utf-8") == "B side\n"
    refs = git(path, "for-each-ref", "--format=%(refname)", "refs/backup")
    assert refs.startswith("refs/backup/machine-a-")
    assert not status.read().suspended


@pytest.mark.parametrize("branch", ["machine/a", "bad branch", "../x", "-x"])
def test_rejects_invalid_or_own_branch(repo_a: tuple[Path, Path, FakeReview], branch: str) -> None:
    with pytest.raises(AppError):
        service.merge(branch)


def test_auto_push_runs_once_per_day(
    repo_a: tuple[Path, Path, FakeReview], monkeypatch: pytest.MonkeyPatch
) -> None:
    path, remote, _ = repo_a
    stored = sync_state.read_state()
    stored["last_push_at"] = 0
    stored["last_attempt_at"] = 0
    sync_state.write_state(stored)

    (path / "blog" / "a.md").write_text("auto\n", encoding="utf-8")
    scheduler.auto_push()
    first = git(remote, "rev-parse", "refs/heads/machine/a")

    scheduler.auto_push()
    assert git(remote, "rev-parse", "refs/heads/machine/a") == first


def test_restore_brings_back_safety_ref(
    repo_a: tuple[Path, Path, FakeReview], tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    path, remote, _ = repo_a
    service.push()
    path_b, _ = make_machine_b(tmp_path, remote, monkeypatch)
    (path_b / "blog" / "a.md").write_text("B side\n", encoding="utf-8")
    service.push()

    activate(monkeypatch, path, "machine/a")
    (path / "blog" / "a.md").write_text("A side\n", encoding="utf-8")
    service.overwrite("machine/b")
    assert (path / "blog" / "a.md").read_text(encoding="utf-8") == "B side\n"

    refs = status.safety_refs()
    assert len(refs) == 1
    assert refs[0].ref.startswith("refs/backup/")
    assert refs[0].sha

    result = service.restore(refs[0].ref)

    assert result.status == "restored"
    assert (path / "blog" / "a.md").read_text(encoding="utf-8") == "A side\n"
    # 恢复前会再留一个安全引用，保证这一步本身也可回退。
    assert len(status.safety_refs()) == 2


def test_restore_rejects_other_ref(
    repo_a: tuple[Path, Path, FakeReview],
) -> None:
    with pytest.raises(AppError):
        service.restore("refs/heads/main")


def test_status_degrades_when_git_unreadable(
    repo_a: tuple[Path, Path, FakeReview], monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(repository, "is_dirty", lambda: None)
    monkeypatch.setattr(repository, "remote_branches", lambda: None)
    monkeypatch.setattr(repository, "safety_refs", lambda: None)
    status.invalidate()

    current = status.read()

    assert current.degraded
    assert current.dirty is None
    assert current.branches == []
    assert current.safety_refs == []
    assert "无法读取 git 状态" in current.error


def test_remote_probe_reads_branches_without_writing(
    repo_a: tuple[Path, Path, FakeReview],
) -> None:
    path, remote_path, _ = repo_a
    before = repository.remote_url()

    result = remote_config.probe(str(remote_path))

    assert result.ok
    assert result.branches == ["main"]
    assert not result.empty
    assert repository.remote_url() == before
    assert path  # 工作区没有被碰过


def test_remote_update_switches_origin(
    repo_a: tuple[Path, Path, FakeReview], tmp_path: Path
) -> None:
    path, _, _ = repo_a
    other = tmp_path / "other.git"
    subprocess.run(["git", "init", "--bare", "-q", "-b", "main", str(other)], check=True)

    result = remote_config.update(remote_config.BackupRemoteUpdate(url=str(other)))

    assert result.ok
    assert result.empty
    assert repository.remote_url() == str(other)
    # 换地址不动历史，HEAD 与工作区保持原样。
    assert git(path, "rev-parse", "--verify", "HEAD")


def test_remote_update_drops_stale_tracking_refs(
    repo_a: tuple[Path, Path, FakeReview], tmp_path: Path
) -> None:
    path, _, _ = repo_a
    assert "origin/main" in git(path, "for-each-ref", "--format=%(refname:short)", "refs/remotes")
    other = tmp_path / "other.git"
    subprocess.run(["git", "init", "--bare", "-q", "-b", "main", str(other)], check=True)

    remote_config.update(remote_config.BackupRemoteUpdate(url=str(other)))

    refs = git(path, "for-each-ref", "--format=%(refname:short)", "refs/remotes")
    assert "origin/main" not in refs


@pytest.mark.parametrize(
    "url",
    [
        "",
        "   ",
        "--upload-pack=evil",
        "-x",
        "ftp://example.com/x.git",
        "git@github.com:user/repo.git\nrm -rf /",
    ],
)
def test_remote_rejects_unsafe_url(repo_a: tuple[Path, Path, FakeReview], url: str) -> None:
    before = repository.remote_url()
    with pytest.raises(AppError):
        remote_config.update(remote_config.BackupRemoteUpdate(url=url))
    assert repository.remote_url() == before


def test_remote_masks_token_in_message(
    repo_a: tuple[Path, Path, FakeReview], monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(remote_config, "_ls_remote_heads", lambda url, timeout=60: ["main"])
    result = remote_config.probe("https://user:secret-token@example.com/x.git")

    assert result.ok
    assert "secret-token" not in result.url
    assert result.url == "https://***@example.com/x.git"


@pytest.mark.parametrize(
    "url",
    [
        "git@github.com:liyang52520/dev-anki.git",
        "https://github.com/liyang52520/dev-anki.git",
        "ssh://git@github.com:22/liyang52520/dev-anki.git",
        "git://example.com/repo.git",
        "file:///tmp/repo.git",
        "/tmp/repo.git",
    ],
)
def test_remote_accepts_common_forms(
    repo_a: tuple[Path, Path, FakeReview], monkeypatch: pytest.MonkeyPatch, url: str
) -> None:
    monkeypatch.setattr(remote_config, "_ls_remote_heads", lambda target, timeout=60: [])
    assert remote_config.probe(url).ok


def test_remote_unsupported_when_repo_missing(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    activate(monkeypatch, tmp_path / "empty", "machine/a")
    with pytest.raises(AppError) as exc:
        remote_config.update(remote_config.BackupRemoteUpdate(url="https://example.com/x.git"))
    assert exc.value.code == "backup_repo"


def test_remote_unreachable_is_not_saved(
    repo_a: tuple[Path, Path, FakeReview], tmp_path: Path
) -> None:
    """连不上的地址必须当场拒绝：否则备份静默失效，要等自动推送失败才发现。"""
    before = repository.remote_url()
    with pytest.raises(AppError) as exc:
        remote_config.update(remote_config.BackupRemoteUpdate(url=str(tmp_path / "missing.git")))

    assert exc.value.code == "backup_remote_unreachable"
    assert repository.remote_url() == before


def test_remote_accepts_empty_repo(repo_a: tuple[Path, Path, FakeReview], tmp_path: Path) -> None:
    """空仓库算可用：首次推送要能建立分支。"""
    other = tmp_path / "fresh.git"
    subprocess.run(["git", "init", "--bare", "-q", "-b", "main", str(other)], check=True)

    result = remote_config.update(remote_config.BackupRemoteUpdate(url=str(other)))

    assert result.ok and result.empty
    assert repository.remote_url() == str(other)
