"""Phase 1 registry tests — run: python -m pytest tests/test_module_registry.py
(from repo root, after copying backend/ into place)."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from app.modules import ModuleError, ModuleRegistry  # noqa: E402


def make(tmp_path):
    return ModuleRegistry(tmp_path / "modules.json")


def test_core_always_installed(tmp_path):
    r = make(tmp_path)
    assert r.is_installed("core.projects")
    try:
        r.uninstall("core.projects")
        assert False, "core uninstall should fail"
    except ModuleError:
        pass


def test_install_pulls_dependencies(tmp_path):
    r = make(tmp_path)
    newly = r.install("workflow.issue-triage")
    assert "integration.github" in newly
    assert "agent.development" in newly
    assert r.is_installed("workflow.issue-triage")


def test_uninstall_cascades_to_dependents(tmp_path):
    r = make(tmp_path)
    r.install("workflow.issue-triage")
    removed = r.uninstall("integration.github")
    assert "workflow.issue-triage" in removed
    assert not r.is_installed("agent.development")


def test_settings_survive_uninstall(tmp_path):
    r = make(tmp_path)
    r.install("integration.slack")
    r.put_settings("integration.slack", {"channel": "#eng"})
    r.uninstall("integration.slack")
    assert r.get_settings("integration.slack") == {"channel": "#eng"}
    r.install("integration.slack")
    assert r.get_settings("integration.slack") == {"channel": "#eng"}


def test_state_persists(tmp_path):
    r = make(tmp_path)
    r.install("integration.notion")
    r2 = ModuleRegistry(tmp_path / "modules.json")
    assert r2.is_installed("integration.notion")


def test_preset(tmp_path):
    r = make(tmp_path)
    r.install_preset("solo-dev")
    assert r.is_installed("agent.development")
    assert not r.is_installed("integration.whatsapp")
