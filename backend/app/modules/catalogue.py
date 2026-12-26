"""SuperMon module catalogue — single source of truth.

Phase 1 (Vorssaint pattern): every agent, integration and workflow is
declared once here. Backend runtime and frontend shell both read this
catalogue; neither hardcodes module lists.

Additive only: importing this file changes no existing behaviour.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum


class ModuleGroup(str, Enum):
    CORE = "core"
    AGENTS = "agents"
    INTEGRATIONS = "integrations"
    WORKFLOWS = "workflows"


class Maturity(str, Enum):
    STABLE = "stable"
    BETA = "beta"
    SIMULATED = "simulated"


@dataclass(frozen=True)
class ModuleSpec:
    id: str
    name: str
    group: ModuleGroup
    description: str
    icon: str = "box"
    version: str = "1.0.0"
    maturity: Maturity = Maturity.BETA
    core: bool = False  # core modules cannot be uninstalled
    dependencies: tuple[str, ...] = ()
    credentials: tuple[str, ...] = ()  # env/credential keys requested on install
    cost_profile: str = "none"  # e.g. "llm-tokens", "polling", "external-api"
    nav_path: str | None = None  # frontend route surfaced when installed


CATALOGUE: tuple[ModuleSpec, ...] = (
    # --- Core (always installed) ---
    ModuleSpec("core.projects", "Projects", ModuleGroup.CORE,
               "Project workspace, epics and user stories.", "folder-kanban",
               maturity=Maturity.STABLE, core=True, nav_path="/"),
    ModuleSpec("core.command-bar", "Command Bar", ModuleGroup.CORE,
               "Keyboard-first command palette.", "command",
               maturity=Maturity.STABLE, core=True),
    ModuleSpec("core.settings", "Settings", ModuleGroup.CORE,
               "Module catalogue, presets and credentials.", "settings",
               maturity=Maturity.STABLE, core=True, nav_path="/modules"),
    # --- Agents ---
    ModuleSpec("agent.requirements", "Requirements Agent", ModuleGroup.AGENTS,
               "Extracts and prioritises requirements from conversations.",
               "file-search", credentials=("GEMINI_API_KEY",),
               cost_profile="llm-tokens", nav_path="/?tab=agents"),
    ModuleSpec("agent.planning", "Planning Agent", ModuleGroup.AGENTS,
               "Creates epics, user stories and estimates.", "map",
               credentials=("GEMINI_API_KEY",), cost_profile="llm-tokens",
               nav_path="/?tab=agents"),
    ModuleSpec("agent.development", "Development Agent", ModuleGroup.AGENTS,
               "Repository management, issues and code review assistance.",
               "code", dependencies=("integration.github",),
               credentials=("GEMINI_API_KEY",), cost_profile="llm-tokens",
               nav_path="/?tab=agents"),
    ModuleSpec("agent.testing", "Testing Agent", ModuleGroup.AGENTS,
               "Test planning and quality assurance.", "flask-conical",
               credentials=("GEMINI_API_KEY",), cost_profile="llm-tokens",
               nav_path="/?tab=agents"),
    ModuleSpec("agent.communication", "Communication Agent", ModuleGroup.AGENTS,
               "Stakeholder updates across channels.", "messages-square",
               credentials=("GEMINI_API_KEY",), cost_profile="llm-tokens",
               nav_path="/?tab=comms"),
    # --- Integrations (MCP servers) ---
    ModuleSpec("integration.github", "GitHub", ModuleGroup.INTEGRATIONS,
               "Repository and issue management via MCP.", "github",
               credentials=("GITHUB_TOKEN",), cost_profile="external-api",
               nav_path="/?tab=mcp"),
    ModuleSpec("integration.notion", "Notion", ModuleGroup.INTEGRATIONS,
               "Documentation and knowledge base via MCP.", "notebook",
               credentials=("NOTION_API_KEY",), cost_profile="external-api",
               nav_path="/?tab=mcp"),
    ModuleSpec("integration.slack", "Slack", ModuleGroup.INTEGRATIONS,
               "Team messaging and notifications via MCP.", "slack",
               credentials=("SLACK_BOT_TOKEN",), cost_profile="external-api",
               nav_path="/?tab=comms"),
    ModuleSpec("integration.whatsapp", "WhatsApp", ModuleGroup.INTEGRATIONS,
               "Stakeholder updates via WhatsApp MCP.", "message-circle",
               credentials=("WHATSAPP_API_KEY",), cost_profile="external-api",
               nav_path="/?tab=comms"),
    ModuleSpec("integration.postgresql", "PostgreSQL", ModuleGroup.INTEGRATIONS,
               "Database management via MCP.", "database",
               credentials=("DATABASE_URL",), nav_path="/?tab=mcp"),
    ModuleSpec("integration.redis", "Redis", ModuleGroup.INTEGRATIONS,
               "Caching and sessions via MCP.", "zap",
               credentials=("REDIS_URL",), nav_path="/?tab=mcp"),
    ModuleSpec("integration.webex", "Webex", ModuleGroup.INTEGRATIONS,
               "Video conferencing and meetings via MCP.", "video",
               maturity=Maturity.SIMULATED, credentials=("WEBEX_ACCESS_TOKEN",),
               cost_profile="external-api"),
    ModuleSpec("integration.tldv", "Tl;dv", ModuleGroup.INTEGRATIONS,
               "Meeting recording and transcription via MCP.", "clapperboard",
               maturity=Maturity.SIMULATED, credentials=("TLDV_API_KEY",),
               cost_profile="external-api"),
    # --- Workflows (depend on agents/integrations) ---
    ModuleSpec("workflow.prd-to-epics", "PRD → Epics", ModuleGroup.WORKFLOWS,
               "Turn a PRD into epics and user stories.", "workflow",
               dependencies=("agent.requirements", "agent.planning"),
               cost_profile="llm-tokens"),
    ModuleSpec("workflow.meeting-actions", "Meeting → Action Items",
               ModuleGroup.WORKFLOWS,
               "Extract action items from meetings into stories.", "list-checks",
               dependencies=("agent.planning", "agent.communication"),
               cost_profile="llm-tokens"),
    ModuleSpec("workflow.issue-triage", "Issue Triage", ModuleGroup.WORKFLOWS,
               "Label, prioritise and route GitHub issues.", "inbox",
               dependencies=("agent.development", "integration.github"),
               cost_profile="llm-tokens"),
    ModuleSpec("workflow.docs-sync", "Docs Sync", ModuleGroup.WORKFLOWS,
               "Keep Notion docs in sync with project state.", "refresh-ccw",
               dependencies=("integration.notion",), cost_profile="external-api"),
)

PRESETS: dict[str, tuple[str, ...]] = {
    "solo-dev": ("agent.development", "integration.github",
                 "workflow.issue-triage"),
    "team-lead": ("agent.planning", "agent.communication",
                  "integration.slack", "workflow.meeting-actions"),
    "docs-heavy": ("agent.requirements", "integration.notion",
                   "workflow.docs-sync", "workflow.prd-to-epics"),
    "everything": tuple(m.id for m in CATALOGUE if not m.core),
}

BY_ID: dict[str, ModuleSpec] = {m.id: m for m in CATALOGUE}
