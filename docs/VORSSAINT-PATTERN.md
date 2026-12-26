# SuperMon × Vorssaint Pattern — Architecture Plan

## Goal

Rebuild SuperMon around a **module catalogue with true install/uninstall**, following the pattern used by Vorssaint (patterns only, clean-room implementation; Vorssaint is GPL-3.0, so no code is copied). A module that isn't installed does not appear in the UI, does not initialise at runtime, does not open connections, and does not ask for credentials — but its settings survive for reinstall.

## Current state

- Backend: FastAPI; `AgentManager` initialises all 5 agents unconditionally; `MCPManager` probes all endpoints on startup; all routers always mounted.
- Frontend: Next.js 14 + Tailwind + framer-motion; `page.tsx` hardcodes tabs and seeds state from `INITIAL_*` constants.
- Keep: SQLite zero-Docker dev mode (`dev.sh`), simulated MCP mode, modular `scripts/`, seed data.
- Gap: nothing is optional. Every user pays the startup, credential, and UI cost of every feature.

## Preservation rule (do not lose the current UI)

1. All Phase 1 work happens on a branch: `feat/module-catalogue`. `master` stays untouched and deployable.
2. Phase 1 is **additive only**: new files, no edits to `frontend/app/page.tsx` or existing components. The current UI remains the default.
3. The new module system sits behind a feature flag (`SUPERMON_MODULES=1` backend, `NEXT_PUBLIC_SUPERMON_MODULES=1` frontend). Flag off = today's behaviour, byte for byte.
4. The Modules page ships as a new route (`/modules`), not a replacement dashboard. Only after it proves out does the shell become registry-driven (Phase 3), and even then the old page is kept until parity is verified.
5. Rollback at any point = unset the flag, or delete the branch. No data migration is destructive: module state lives in its own table/file.

## Target architecture

- **Catalogue layer** — single source of truth. Each module declares: `id`, name, group, description, icon, version, maturity (stable/beta/simulated), dependencies, required credentials, cost profile, lifecycle hooks.
- **Runtime layer** — a switchboard binding only installed modules. `AgentManager`/`MCPManager` become registries activated per installed module. Uninstalled module routes return a clean "module not installed" response.
- **Shell layer** — sidebar, settings, command bar, dashboard widgets rendered from the catalogue filtered by installed state.

## Module catalogue

- **Core (always installed):** Projects, Epics, User Stories, Command Bar, Settings.
- **Agents:** Requirements, Planning, Development, Testing, Communication.
- **Integrations:** GitHub, Notion, Slack, WhatsApp, PostgreSQL, Redis. (Webex, Docker, Tl;dv, filesystem: declared, maturity=simulated.)
- **Workflows:** PRD → Epics, Meeting → Action Items, Issue Triage, Docs Sync — with declared dependencies resolved at install time.

## Install/uninstall semantics

- Install: check dependencies → request only that module's credentials → start hook → UI surfaces appear.
- Uninstall: stop hook, connections close, polling stops, UI surfaces disappear, settings/data preserved. Separate explicit "erase data".
- Presets: Solo Dev, Team Lead, Docs-Heavy, Everything — named install lists in the catalogue.
- Unused-grant warnings: credential configured but module uninstalled → flagged in Settings.

## Data model

- `modules` (catalogue mirror + installed state + version), `module_settings` (per-module JSON, preserved across uninstall), `credentials` (per-module, encrypted at rest, write-only via API).
- Existing tables unchanged. Phase 1 prototype uses a JSON state file; move to tables in Phase 2.

## API surface (new)

- `GET /api/v1/modules` — catalogue + installed/dependency/credential status (never credential values).
- `POST /api/v1/modules/{id}/install` · `POST /api/v1/modules/{id}/uninstall`
- `GET/PUT /api/v1/modules/{id}/settings`
- `POST /api/v1/modules/{id}/credentials` (write-only)
- `GET /api/v1/modules/{id}/health`

## Frontend plan

- Modules page: grouped cards, search/filter, install toggles, dependency/credential badges, presets, installed count.
- Registry-driven shell (Phase 3): sidebar/command bar generated from installed modules.
- Motion: framer-motion springs, grouped cards, blur panels, one accent colour.
- Live activity pill: Dynamic-Island-style expanding pill for running agent tasks.
- Landing page: simulated SuperMon workspace over a crawlable module catalogue.

## Phases

1. **Catalogue + registry (backend)** + Modules page prototype behind flag. Acceptance: uninstalling WhatsApp = zero WhatsApp connections at startup; current UI untouched with flag off.
2. **Module guard + health API.** Acceptance: clean not-installed responses; faster startup with fewer modules.
3. **Registry-driven shell.** Acceptance: install/uninstall updates every surface without reload; old UI kept until parity.
4. **Credentials + unused-grant warnings.** Acceptance: fresh install asks for zero API keys until first module install.
5. **Landing page + activity pill.**
6. **Distribution:** one-command dev mode headline, versioned releases, changelog cadence.

## Risks

- Scope creep / maintenance backlog — cap catalogue at what one maintainer can support; depth over count.
- Simulated vs real — label module maturity honestly in the catalogue.
- Credential consolidation is the trust surface — encrypt at rest, write-only API, never log values.
- GPL boundary — patterns yes, Vorssaint code no.
