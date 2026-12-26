# Applying Phase 5 — landing page + activity pill

Prerequisite: Phase 1–4 on `feat/module-catalogue`. Current dashboard
untouched; landing previews at /landing, flag-gated.

## What changes
- `frontend/components/landing/LandingPage.tsx` (new): simulated
  workspace demo (live clock, agent feed, sidebar that follows demo
  install toggles) over a crawlable module catalogue. Simulated
  telemetry is labelled simulated.
- `frontend/components/landing/ActivityPill.tsx` (new): Dynamic-Island
  style pill polling /modules/runtime every 5s; click to expand
  agents / MCP connections / errors. Also added to /shell.
- Applier creates `frontend/app/landing/page.tsx` (flag-gated).

## Verify
```bash
SUPERMON_MODULES=1 NEXT_PUBLIC_SUPERMON_MODULES=1 ./dev.sh
# open localhost:3000/landing — toggle modules, watch demo sidebar
# open localhost:3000/shell — pill at top centre, click to expand
curl -s localhost:8000/api/v1/modules/runtime
```
