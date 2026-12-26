"""Modules API — Phase 2: shared registry + switchboard status/health.

Replaces the Phase 1 endpoint file. Still mounted only when
SUPERMON_MODULES=1 (see api.py wire-up from Phase 1).
Install/uninstall now start/stop live services via switchboard hooks.
"""
from __future__ import annotations

import os

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.modules import ModuleError, get_registry, get_switchboard

router = APIRouter()
registry = get_registry()
switchboard = get_switchboard()


def _configured_credentials() -> set[str]:
    keys = {"GEMINI_API_KEY", "GITHUB_TOKEN", "NOTION_API_KEY", "SLACK_BOT_TOKEN",
            "WHATSAPP_API_KEY", "DATABASE_URL", "REDIS_URL",
            "WEBEX_ACCESS_TOKEN", "TLDV_API_KEY"}
    return {k for k in keys if os.environ.get(k)}


def _view():
    return {"modules": registry.catalogue_view(_configured_credentials()),
            "installed_count": len(registry.installed()),
            "runtime": switchboard.status()}


@router.get("")
def list_modules():
    return _view()


@router.get("/runtime")
def runtime_status():
    return switchboard.status()


@router.get("/{module_id}/health")
def module_health(module_id: str):
    return switchboard.health(module_id)


@router.post("/{module_id}/install")
def install_module(module_id: str):
    try:
        newly = registry.install(module_id)  # hooks start services
    except ModuleError as e:
        raise HTTPException(400, str(e))
    return {"installed": newly, **_view()}


@router.post("/{module_id}/uninstall")
def uninstall_module(module_id: str):
    try:
        removed = registry.uninstall(module_id)  # hooks stop services
    except ModuleError as e:
        raise HTTPException(400, str(e))
    return {"uninstalled": removed, **_view()}


@router.post("/presets/{preset}/install")
def install_preset(preset: str):
    try:
        newly = registry.install_preset(preset)
    except ModuleError as e:
        raise HTTPException(400, str(e))
    return {"installed": newly, **_view()}


class ExecuteBody(BaseModel):
    prompt: str
    project_id: str | None = None


@router.post("/agents/{module_id}/execute")
async def execute_agent(module_id: str, body: ExecuteBody):
    """Phase 3: agent execution via switchboard, no legacy AgentManager."""
    try:
        return await switchboard.execute_agent(module_id, body.prompt,
                                               body.project_id)
    except LookupError as e:
        raise HTTPException(404, {"error": "module_not_installed",
                                  "module": module_id})
    except ValueError as e:
        raise HTTPException(400, str(e))
    except RuntimeError as e:
        raise HTTPException(502, str(e))


class SettingsBody(BaseModel):
    settings: dict


@router.get("/{module_id}/settings")
def get_settings(module_id: str):
    return {"settings": registry.get_settings(module_id)}


@router.put("/{module_id}/settings")
def put_settings(module_id: str, body: SettingsBody):
    try:
        registry.put_settings(module_id, body.settings)
    except ModuleError as e:
        raise HTTPException(400, str(e))
    return {"settings": registry.get_settings(module_id)}
