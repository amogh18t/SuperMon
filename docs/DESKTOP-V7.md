# Desktop v7 — desktop becomes the app root

- `/` (localhost:3000) now renders the desktop shell when
  NEXT_PUBLIC_SUPERMON_MODULES=1. Flag off = legacy dashboard,
  preserved untouched at components/legacy/LegacyDashboard.tsx
  (applier moves the old app/page.tsx there; nothing deleted).
- /landing still works (same desktop).
- Polish: windows are draggable, Cmd+K opens Spotlight search,
  Esc closes windows/popovers/island.
