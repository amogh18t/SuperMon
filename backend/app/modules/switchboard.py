"""Phase 2 switchboard: only installed modules ever start.

With SUPERMON_MODULES=1, main.py's lifespan uses this instead of
initialising every agent and probing every MCP endpoint:

- Agents are constructed lazily, only for installed agent.* modules.
- MCP connections are opened only for installed integration.* modules.
- Install/uninstall at runtime starts/stops the corresponding service
  via registry hooks.
- require_module() guards API routes for uninstalled modules.

With the flag off, none of this is imported by the startup path and
behaviour is exactly as before. Current UI untouched.
"""
from __future__ import annotations

import asyncio
import logging
import os
from typing import Any, Callable, Optional

from .catalogue import BY_ID
from .registry import ModuleRegistry

logger = logging.getLogger(__name__)

# module id -> (agent class import path, AgentType value)
AGENT_MODULES: dict[str, tuple[str, str]] = {
    "agent.requirements": ("app.services.agents.requirements_agent.RequirementsAgent", "requirements"),
    "agent.planning": ("app.services.agents.planning_agent.PlanningAgent", "planning"),
    "agent.development": ("app.services.agents.development_agent.DevelopmentAgent", "development"),
    "agent.testing": ("app.services.agents.testing_agent.TestingAgent", "testing"),
    "agent.communication": ("app.services.agents.communication_agent.CommunicationAgent", "communication"),
}

# module id -> MCPManager endpoint key
INTEGRATION_MODULES: dict[str, str] = {
    "integration.github": "github",
    "integration.notion": "notion",
    "integration.slack": "slack",
    "integration.whatsapp": "whatsapp",
    "integration.postgresql": "postgresql",
    "integration.redis": "redis",
    "integration.webex": "webex",
    "integration.tldv": "tldv",
}


def _load_class(path: str):
    module_path, _, cls_name = path.rpartition(".")
    import importlib
    return getattr(importlib.import_module(module_path), cls_name)


class Switchboard:
    """Owns live services for installed modules only."""

    def __init__(self, registry: ModuleRegistry,
                 agent_factory: Optional[Callable[[str, Any], Any]] = None,
                 mcp_manager: Any = None):
        self.registry = registry
        self.agents: dict[str, Any] = {}          # module id -> agent instance
        self.mcp_manager = mcp_manager            # shared MCPManager or None
        self._agent_factory = agent_factory       # injectable for tests
        self._started: set[str] = set()
        self._errors: dict[str, str] = {}

    # --- lifecycle ---------------------------------------------------
    async def start_installed(self) -> dict[str, str]:
        """Start every installed non-core module. Returns id -> status."""
        results = {}
        for spec in self.registry.installed():
            if spec.core:
                continue
            results[spec.id] = await self.start_module(spec.id)
        return results

    async def start_module(self, module_id: str) -> str:
        if module_id in self._started:
            return "already-running"
        try:
            if module_id in AGENT_MODULES:
                agent = self._make_agent(module_id)
                await agent.initialize()
                self.agents[module_id] = agent
            elif module_id in INTEGRATION_MODULES:
                await self._connect_integration(module_id)
            # workflows/core: no process of their own; deps do the work
            self._started.add(module_id)
            self._errors.pop(module_id, None)
            logger.info("▶ module started: %s", module_id)
            return "started"
        except Exception as e:  # one bad module must not kill startup
            self._errors[module_id] = str(e)
            logger.warning("module %s failed to start: %s", module_id, e)
            return f"error: {e}"

    async def stop_module(self, module_id: str) -> str:
        if module_id not in self._started:
            return "not-running"
        try:
            agent = self.agents.pop(module_id, None)
            if agent is not None:
                await agent.cleanup()
            if module_id in INTEGRATION_MODULES and self.mcp_manager is not None:
                key = INTEGRATION_MODULES[module_id]
                self.mcp_manager.connections.pop(key, None)
        finally:
            self._started.discard(module_id)
        logger.info("■ module stopped: %s", module_id)
        return "stopped"

    async def shutdown(self) -> None:
        for module_id in list(self._started):
            await self.stop_module(module_id)

    # --- install/uninstall hooks (sync registry -> async runtime) ----
    def bind_registry_hooks(self) -> None:
        """Runtime install/uninstall starts/stops services immediately."""
        for module_id in BY_ID:
            self.registry.register_hook(
                module_id, "start",
                lambda mid=module_id: self._schedule(self.start_module(mid)))
            self.registry.register_hook(
                module_id, "stop",
                lambda mid=module_id: self._schedule(self.stop_module(mid)))

    @staticmethod
    def _schedule(coro) -> None:
        try:
            asyncio.get_running_loop().create_task(coro)
        except RuntimeError:
            asyncio.run(coro)

    # --- construction --------------------------------------------------
    def _make_agent(self, module_id: str):
        if self._agent_factory is not None:
            return self._agent_factory(module_id, self.mcp_manager)
        path, _ = AGENT_MODULES[module_id]
        return _load_class(path)(self.mcp_manager)

    async def _connect_integration(self, module_id: str) -> None:
        key = INTEGRATION_MODULES[module_id]
        if self.mcp_manager is None:
            from app.services.mcp_manager import MCPManager
            self.mcp_manager = MCPManager()
        # Scope the manager to installed integrations only: uninstalled
        # endpoints are never probed.
        installed_keys = {INTEGRATION_MODULES[m.id]
                          for m in self.registry.installed()
                          if m.id in INTEGRATION_MODULES}
        self.mcp_manager.endpoints = {
            k: v for k, v in self.mcp_manager.endpoints.items()
            if k in installed_keys}
        # (Re)connect when first starting OR when this integration was
        # previously stopped and its connection was dropped.
        if (not self.mcp_manager.is_initialized
                or key not in (self.mcp_manager.connections or {})):
            # MCPManager.initialize() may early-return when already
            # initialized; clear the flag so a reinstalled integration
            # actually reconnects.
            self.mcp_manager.is_initialized = False
            await self.mcp_manager.initialize()

    async def execute_agent(self, module_id: str, prompt: str,
                            project_id: Optional[str] = None) -> dict[str, Any]:
        """Run a task on an installed agent — the Phase 3 replacement for
        endpoints that depended on the legacy AgentManager."""
        if module_id not in AGENT_MODULES:
            raise ValueError(f"{module_id} is not an agent module")
        if not self.registry.is_installed(module_id):
            raise LookupError(f"module_not_installed: {module_id}")
        if module_id not in self.agents:
            await self.start_module(module_id)
        agent = self.agents.get(module_id)
        if agent is None:
            raise RuntimeError(self._errors.get(module_id, "agent failed to start"))
        # SuperMon agents expose domain methods, not a generic execute().
        # Map each agent to its primary method with prompt-shaped args.
        pid = int(project_id) if str(project_id or "").isdigit() else 1
        calls = {
            "agent.requirements": ("execute_task", ({"prompt": prompt,
                "project_id": pid,
                "conversations": [{"content": prompt}]},)),
            "agent.planning": ("create_epics", (pid,
                [{"title": prompt, "description": prompt}])),
            "agent.development": ("generate_code", (pid,
                {"title": prompt, "description": prompt})),
            "agent.testing": ("generate_tests", (pid,
                {"title": prompt, "description": prompt})),
            "agent.communication": ("generate_report",
                ("summary", {"prompt": prompt})),
        }
        method, args = calls[module_id]
        fn = getattr(agent, method, None)
        if not callable(fn):
            for fallback in ("process_task", "execute_task", "execute", "run"):
                fn = getattr(agent, fallback, None)
                if callable(fn):
                    method, args = fallback, ({"prompt": prompt,
                                                "project_id": pid},)
                    break
        if not callable(fn):
            return {"module": module_id, "method": None,
                    "result": {"status": "agent has no execution method",
                               "prompt_received": prompt}}
        result = fn(*args)
        if asyncio.iscoroutine(result):
            result = await result
        return {"module": module_id, "method": method, "result": result}

    # --- status --------------------------------------------------------
    def status(self) -> dict[str, Any]:
        return {
            "running": sorted(self._started),
            "errors": dict(self._errors),
            "agents": sorted(self.agents),
            "mcp_connections": sorted(
                getattr(self.mcp_manager, "connections", {}) or {}),
        }

    def health(self, module_id: str) -> dict[str, Any]:
        return {
            "id": module_id,
            "installed": self.registry.is_installed(module_id),
            "running": module_id in self._started,
            "error": self._errors.get(module_id),
        }


# --- shared singletons -------------------------------------------------
_registry: Optional[ModuleRegistry] = None
_switchboard: Optional[Switchboard] = None


def get_registry() -> ModuleRegistry:
    global _registry
    if _registry is None:
        _registry = ModuleRegistry(
            os.environ.get("SUPERMON_MODULES_STATE", "data/modules.json"))
    return _registry


def get_switchboard() -> Switchboard:
    global _switchboard
    if _switchboard is None:
        _switchboard = Switchboard(get_registry())
        _switchboard.bind_registry_hooks()
    return _switchboard


def require_module(module_id: str):
    """FastAPI dependency: 404 cleanly when the module isn't installed.

    Usage:  router = APIRouter(dependencies=[Depends(require_module("agent.planning"))])
    Only enforced when SUPERMON_MODULES=1; otherwise a no-op so existing
    routes behave exactly as today.
    """
    from fastapi import HTTPException
    from .registry import modules_enabled

    def _guard():
        if modules_enabled() and not get_registry().is_installed(module_id):
            raise HTTPException(404, {
                "error": "module_not_installed", "module": module_id,
                "hint": f"Install it from /modules or POST /api/v1/modules/{module_id}/install"})
    return _guard
