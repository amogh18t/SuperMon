"""Phase 4 credential tests. Run: python -m pytest tests/test_credentials.py"""
import os
import stat
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from app.modules import ModuleRegistry  # noqa: E402
from app.modules.credentials import CredentialError, CredentialStore  # noqa: E402


def make(tmp_path):
    return (ModuleRegistry(tmp_path / "modules.json"),
            CredentialStore(tmp_path / "credentials.json"))


def test_write_only_status_never_leaks_value(tmp_path):
    registry, store = make(tmp_path)
    store.set("GITHUB_TOKEN", "ghp_secret123")
    status = {s["key"]: s for s in store.status(registry)}
    assert status["GITHUB_TOKEN"]["configured"] is True
    assert status["GITHUB_TOKEN"]["source"] == "store"
    assert "ghp_secret123" not in str(status)


def test_store_file_is_owner_only(tmp_path):
    _, store = make(tmp_path)
    store.set("GITHUB_TOKEN", "x")
    mode = stat.S_IMODE(os.stat(tmp_path / "credentials.json").st_mode)
    assert mode == 0o600


def test_unused_grant_warning(tmp_path):
    registry, store = make(tmp_path)
    store.set("WHATSAPP_API_KEY", "x")  # whatsapp not installed
    warnings = store.warnings(registry)
    assert [w["key"] for w in warnings] == ["WHATSAPP_API_KEY"]
    registry.install("integration.whatsapp")
    assert store.warnings(registry) == []


def test_missing_for_installed(tmp_path):
    registry, store = make(tmp_path)
    registry.install("integration.github")
    missing = [m["key"] for m in store.missing_for_installed(registry)]
    assert "GITHUB_TOKEN" in missing
    store.set("GITHUB_TOKEN", "x")
    missing = [m["key"] for m in store.missing_for_installed(registry)]
    assert "GITHUB_TOKEN" not in missing


def test_unknown_and_empty_rejected(tmp_path):
    _, store = make(tmp_path)
    for key, value in [("NOPE_KEY", "x"), ("GITHUB_TOKEN", "  ")]:
        try:
            store.set(key, value)
            raise AssertionError("should have raised")
        except CredentialError:
            pass


def test_env_takes_precedence(tmp_path, monkeypatch=None):
    registry, store = make(tmp_path)
    os.environ["SLACK_BOT_TOKEN"] = "from-env"
    try:
        assert store.source("SLACK_BOT_TOKEN") == "env"
    finally:
        del os.environ["SLACK_BOT_TOKEN"]
