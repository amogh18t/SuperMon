"""Phase 2 switchboard tests — fake agents/MCP, no real services.
Run: python -m pytest tests/test_switchboard.py"""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from app.modules import ModuleRegistry, Switchboard  # noqa: E402


class FakeAgent:
    def __init__(self):
        self.initialized = False
        self.cleaned = False

    async def initialize(self):
        self.initialized = True

    async def cleanup(self):
        self.cleaned = True

    async def create_epics(self, project_id, requirements):
        return [{"project_id": project_id, "title": requirements[0]["title"]}]


class FakeMCP:
    def __init__(self):
        self.endpoints = {"github": "http://x", "whatsapp": "http://y",
                          "slack": "http://z"}
        self.connections = {}
        self.is_initialized = False

    async def initialize(self):
        self.is_initialized = True
        self.connections = {k: {"status": "simulated"} for k in self.endpoints}


def make(tmp_path):
    registry = ModuleRegistry(tmp_path / "modules.json")
    created = {}

    def factory(module_id, mcp):
        created[module_id] = FakeAgent()
        return created[module_id]

    board = Switchboard(registry, agent_factory=factory, mcp_manager=FakeMCP())
    board.bind_registry_hooks()
    return registry, board, created


def test_only_installed_agents_start(tmp_path):
    registry, board, created = make(tmp_path)
    registry.install("agent.planning")
    asyncio.run(board.start_installed())
    assert set(created) == {"agent.planning"}
    assert created["agent.planning"].initialized


def test_uninstalled_integration_never_probed(tmp_path):
    registry, board, _ = make(tmp_path)
    registry.install("integration.github")
    asyncio.run(board.start_installed())
    assert set(board.mcp_manager.endpoints) == {"github"}
    assert "whatsapp" not in board.mcp_manager.connections


def test_runtime_install_uninstall_starts_and_stops(tmp_path):
    registry, board, created = make(tmp_path)

    async def scenario():
        registry.install("agent.testing")   # hook schedules start
        await asyncio.sleep(0.05)
        assert board.health("agent.testing")["running"]
        registry.uninstall("agent.testing")  # hook schedules stop
        await asyncio.sleep(0.05)
        assert not board.health("agent.testing")["running"]
        assert created["agent.testing"].cleaned

    asyncio.run(scenario())


def test_reinstall_reconnects_integration(tmp_path):
    registry, board, _ = make(tmp_path)

    async def scenario():
        registry.install("integration.whatsapp")
        await asyncio.sleep(0.05)
        assert "whatsapp" in board.mcp_manager.connections
        registry.uninstall("integration.whatsapp")
        await asyncio.sleep(0.05)
        assert "whatsapp" not in board.mcp_manager.connections
        registry.install("integration.whatsapp")
        await asyncio.sleep(0.05)
        assert "whatsapp" in board.mcp_manager.connections

    asyncio.run(scenario())


def test_execute_agent_via_switchboard(tmp_path):
    registry, board, _ = make(tmp_path)
    registry.install("agent.planning")
    out = asyncio.run(board.execute_agent("agent.planning", "plan sprint"))
    assert out["method"] == "create_epics"
    assert out["result"] == [{"project_id": 1, "title": "plan sprint"}]


def test_execute_uninstalled_agent_rejected(tmp_path):
    registry, board, _ = make(tmp_path)
    try:
        asyncio.run(board.execute_agent("agent.planning", "hi"))
        raise AssertionError("should have raised")
    except LookupError:
        pass


def test_bad_module_does_not_kill_startup(tmp_path):
    registry = ModuleRegistry(tmp_path / "modules.json")

    def exploding_factory(module_id, mcp):
        raise RuntimeError("boom")

    board = Switchboard(registry, agent_factory=exploding_factory,
                        mcp_manager=FakeMCP())
    registry.install("agent.planning")
    results = asyncio.run(board.start_installed())
    assert results["agent.planning"].startswith("error")
    assert board.health("agent.planning")["error"] == "boom"
