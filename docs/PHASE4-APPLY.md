# Applying Phase 4 — credentials + unused-grant warnings

Prerequisite: Phase 1–3 on `feat/module-catalogue`. Current UI untouched;
credential UI appears on the existing /modules page.

## What changes
- `backend/app/modules/credentials.py` (new): write-only credential store
  (`data/credentials.json`, 0600, gitignored), env precedence,
  unused-grant + missing-for-installed detection.
- API: `GET /api/v1/modules/credentials`,
  `PUT /api/v1/modules/credentials/{key}` (write-only),
  `DELETE /api/v1/modules/credentials/{key}`.
  Module list now includes `credential_warnings` + `credentials_missing`.
- /modules page: amber unused-grant banner with Revoke, and
  paste-value forms only for credentials installed modules need.

## Verify
```bash
SUPERMON_MODULES=1 NEXT_PUBLIC_SUPERMON_MODULES=1 ./dev.sh
curl -s localhost:8000/api/v1/modules/credentials
curl -s -X PUT localhost:8000/api/v1/modules/credentials/WHATSAPP_API_KEY \
  -H 'Content-Type: application/json' -d '{"value":"test123"}'
curl -s localhost:8000/api/v1/modules/credentials   # warning if WhatsApp uninstalled
curl -s -X DELETE localhost:8000/api/v1/modules/credentials/WHATSAPP_API_KEY
```
Values are never returned by any endpoint.
