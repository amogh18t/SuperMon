"""Module registry: installed state, dependency resolution, lifecycle.

Phase 1 prototype. State persists to a JSON file (data/modules.json by
default); Phase 2 moves this to database tables. Settings are preserved
across uninstall, matching the Vorssaint pattern.

The registry is inert unless SUPERMON_MODULES=1 — existing startup paths
(AgentManager/MCPManager) are untouched until Phase 2 wires the switchboard.
"""
from __future__ import annotations

import json
import os
import threading
from pathlib import Path
from typing import Any, Callable

from .catalogue import BY_ID, CATALOGUE, PRESETS, ModuleSpec

FEATURE_FLAG = "SUPERMON_MODULES"


def modules_enabled() -> bool:
    return os.environ.get(FEATURE_FLAG) == "1"


class ModuleError(Exception):
    pass


class ModuleRegistry:
    def __init__(self, state_path: str | Path = "data/modules.json"):
        self.state_path = Path(state_path)
        self._lock = threading.Lock()
        self._installed: set[str] = {m.id for m in CATALOGUE if m.core}
        self._settings: dict[str, dict[str, Any]] = {}
        self._hooks: dict[str, dict[str, Callable[[], None]]] = {}
        self._load()

    # --- persistence -------------------------------------------------
    def _load(self) -> None:
        if self.state_path.exists():
            data = json.loads(self.state_path.read_text())
            self._installed |= {i for i in data.get("installed", []) if i in BY_ID}
            self._settings = data.get("settings", {})

    def _save(self) -> None:
        self.state_path.parent.mkdir(parents=True, exist_ok=True)
        tmp = self.state_path.with_suffix(".tmp")
        tmp.write_text(json.dumps(
            {"installed": sorted(self._installed), "settings": self._settings},
            indent=2))
        tmp.replace(self.state_path)  # atomic

    # --- queries -----------------------------------------------------
    def is_installed(self, module_id: str) -> bool:
        return module_id in self._installed

    def installed(self) -> list[ModuleSpec]:
        return [m for m in CATALOGUE if m.id in self._installed]

    def catalogue_view(self, configured_credentials: set[str] | None = None) -> list[dict]:
        configured = configured_credentials or set()
        view = []
        for m in CATALOGUE:
            view.append({
                "id": m.id, "name": m.name, "group": m.group.value,
                "description": m.description, "icon": m.icon,
                "version": m.version, "maturity": m.maturity.value,
                "core": m.core, "installed": self.is_installed(m.id),
                "dependencies": list(m.dependencies),
                "missing_dependencies": [d for d in m.dependencies
                                         if not self.is_installed(d)],
                "credentials": [{"key": k, "configured": k in configured}
                                for k in m.credentials],
                "cost_profile": m.cost_profile, "nav_path": m.nav_path,
            })
        return view

    # --- lifecycle ---------------------------------------------------
    def register_hook(self, module_id: str, event: str,
                      fn: Callable[[], None]) -> None:
        """event: 'start' | 'stop'. Phase 2 wires Agent/MCP managers here."""
        self._hooks.setdefault(module_id, {})[event] = fn

    def _run_hook(self, module_id: str, event: str) -> None:
        fn = self._hooks.get(module_id, {}).get(event)
        if fn:
            fn()

    def install(self, module_id: str, *, with_dependencies: bool = True) -> list[str]:
        """Install a module (and its dependencies). Returns newly installed ids."""
        if module_id not in BY_ID:
            raise ModuleError(f"unknown module: {module_id}")
        newly: list[str] = []
        with self._lock:
            order = self._resolve(module_id) if with_dependencies else [module_id]
            missing = [d for d in BY_ID[module_id].dependencies
                       if d not in self._installed and d not in order]
            if missing:
                raise ModuleError(f"missing dependencies: {', '.join(missing)}")
            for mid in order:
                if mid not in self._installed:
                    self._installed.add(mid)
                    newly.append(mid)
            if newly:
                self._save()
        for mid in newly:  # hooks outside the lock
            self._run_hook(mid, "start")
        return newly

    def uninstall(self, module_id: str) -> list[str]:
        """Uninstall a module and anything depending on it. Settings preserved."""
        if module_id not in BY_ID:
            raise ModuleError(f"unknown module: {module_id}")
        if BY_ID[module_id].core:
            raise ModuleError(f"core module cannot be uninstalled: {module_id}")
        removed: list[str] = []
        with self._lock:
            for mid in self._dependents_first(module_id):
                if mid in self._installed and not BY_ID[mid].core:
                    self._installed.discard(mid)
                    removed.append(mid)
            if removed:
                self._save()
        for mid in removed:
            self._run_hook(mid, "stop")
        return removed

    def install_preset(self, preset: str) -> list[str]:
        if preset not in PRESETS:
            raise ModuleError(f"unknown preset: {preset}")
        newly: list[str] = []
        for mid in PRESETS[preset]:
            newly += self.install(mid)
        return newly

    # --- settings (preserved across uninstall) -----------------------
    def get_settings(self, module_id: str) -> dict[str, Any]:
        return dict(self._settings.get(module_id, {}))

    def put_settings(self, module_id: str, settings: dict[str, Any]) -> None:
        if module_id not in BY_ID:
            raise ModuleError(f"unknown module: {module_id}")
        with self._lock:
            self._settings[module_id] = settings
            self._save()

    # --- dependency graph --------------------------------------------
    def _resolve(self, module_id: str, seen: set[str] | None = None) -> list[str]:
        """Dependencies-first install order, cycle-safe."""
        seen = seen if seen is not None else set()
        if module_id in seen:
            return []
        seen.add(module_id)
        order: list[str] = []
        for dep in BY_ID[module_id].dependencies:
            order += self._resolve(dep, seen)
        order.append(module_id)
        return order

    def _dependents_first(self, module_id: str) -> list[str]:
        """Module plus installed dependents, dependents first."""
        result: list[str] = []
        queue = [module_id]
        while queue:
            current = queue.pop()
            result.append(current)
            queue += [m.id for m in CATALOGUE
                      if current in m.dependencies and m.id in self._installed]
        return list(reversed(result))
