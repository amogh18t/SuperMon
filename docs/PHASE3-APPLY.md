# Applying Phase 3 — registry-driven shell

Prerequisite: Phase 1+2 applied on `feat/module-catalogue`.
Current dashboard at `/` untouched. New shell previews at `/shell`,
flag-gated. Rollback: delete `frontend/app/shell/` or run without flags.

## What changes
- `frontend/lib/shell.ts` (new): nav builder + search over installed
  modules only; agent execute client.
- `frontend/components/shell/ShellPage.tsx` (new): sidebar generated from
  registry, ⌘K command palette, module panel, agent run box.
- `backend/app/modules/switchboard.py`: `execute_agent()` — agent
  execution without legacy AgentManager.
- `backend/app/api/v1/endpoints/modules.py`:
  `POST /api/v1/modules/agents/{module_id}/execute` (404 if uninstalled).
- Applier creates `frontend/app/shell/page.tsx` (flag-gated route).

## Verify
```bash
python3 -m pytest tests/ -q
SUPERMON_MODULES=1 NEXT_PUBLIC_SUPERMON_MODULES=1 ./dev.sh
# open localhost:3000/shell — sidebar shows installed modules only
# uninstall WhatsApp on /modules, refresh /shell — it's gone
curl -s -X POST localhost:8000/api/v1/modules/agents/agent.planning/execute \
  -H 'Content-Type: application/json' -d '{"prompt":"plan the sprint"}'
# planning not installed -> 404 module_not_installed (correct)
```
