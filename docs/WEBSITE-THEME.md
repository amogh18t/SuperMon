# Website theme — landing design language on the full website

Clarification applied: root `/` stays the fully-fledged website
(overview/projects/agents/mcp/comms, kanban, terminal, command bar).
It is NOT replaced by the desktop. Instead it gets the /landing
design language: aurora wallpaper, glass materials, SF type,
macOS blue accent, pill buttons, glass inputs/scrollbars.
- If desktop v7 was applied, applier restores legacy dashboard
  to app/page.tsx first.
- Theme lives in app/supermon-theme.css, imported from globals.css.
  Remove the @import line to revert instantly.
