# Applying Phase 2 — the switchboard

Prerequisite: Phase 1 applied on `feat/module-catalogue`.
Current UI remains untouched; everything still sits behind
`SUPERMON_MODULES=1`. Flag off = legacy startup, exactly as before.

## What changes

- `backend/app/modules/switchboard.py` (new): starts only installed
  agents/integrations; install/uninstall at runtime starts/stops services;
  `require_module()` route guard; per-module health.
- `backend/app/modules/__init__.py` (updated exports).
- `backend/app/api/v1/endpoints/modules.py` (replaces Phase 1 version):
  shared registry/switchboard singletons, `/runtime` and `/{id}/health`.
- Frontend: running/stopped badge on module cards.
- `tests/test_switchboard.py` (new).

## The one manual edit: backend/app/main.py lifespan

Replace the MCP/Agent initialisation block with the flag-gated version:

```python
    from app.modules import get_switchboard, modules_enabled

    if modules_enabled():
        # Phase 2: only installed modules start.
        app.state.switchboard = get_switchboard()
        app.state.mcp_manager = app.state.switchboard.mcp_manager
        results = await app.state.switchboard.start_installed()
        print(f"✅ Switchboard started installed modules: {results}")
        app.state.agent_manager = None  # agents live in the switchboard
    else:
        # Legacy path — unchanged behaviour.
        app.state.mcp_manager = MCPManager()
        try:
            await app.state.mcp_manager.initialize()
        except Exception as e:
            print(f"⚠️ MCP Manager init warning: {e}")
        app.state.agent_manager = AgentManager(mcp_manager=app.state.mcp_manager)
        try:
            await app.state.agent_manager.initialize()
        except Exception as e:
            print(f"⚠️ Agent Manager init warning: {e}")
```

And in shutdown, before the existing cleanup:

```python
    if getattr(app.state, "switchboard", None) is not None:
        await app.state.switchboard.shutdown()
```

Note: endpoints using `get_agent_manager` dependency still work on the
legacy path. On the switchboard path they receive `None` — Phase 3
migrates those endpoints to `require_module(...)` guards + switchboard
agents. Until then, keep the flag on for /modules + runtime behaviour,
and expect agent-execution endpoints to need the legacy path.

## Optional route guards (Phase 2.5, per router)

```python
from fastapi import Depends
from app.modules import require_module
router = APIRouter(dependencies=[Depends(require_module("agent.planning"))])
```
No-op when the flag is off.

## Verify

```bash
python -m pytest tests/test_module_registry.py tests/test_switchboard.py
SUPERMON_MODULES=1 NEXT_PUBLIC_SUPERMON_MODULES=1 ./dev.sh
curl localhost:8000/api/v1/modules/runtime
```
Install Solo Dev on /modules → runtime shows github + development agent
running; WhatsApp never probed. Uninstall GitHub → dependents stop too.
