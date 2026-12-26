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
from app.modules.credentials import CredentialError, get_credential_store

router = APIRouter()
registry = get_registry()
switchboard = get_switchboard()
credentials = get_credential_store()


def _view():
    return {"modules": registry.catalogue_view(credentials.configured_keys()),
            "installed_count": len(registry.installed()),
            "runtime": switchboard.status(),
            "credential_warnings": credentials.warnings(registry),
            "credentials_missing": credentials.missing_for_installed(registry)}


@router.get("")
def list_modules():
    return _view()


@router.get("/credentials")
def credential_status():
    """Write-only: status and source only, never values."""
    return {"credentials": credentials.status(registry),
            "warnings": credentials.warnings(registry),
            "missing": credentials.missing_for_installed(registry)}


class CredentialBody(BaseModel):
    value: str


@router.put("/credentials/{key}")
def set_credential(key: str, body: CredentialBody):
    try:
        credentials.set(key, body.value)
    except CredentialError as e:
        raise HTTPException(400, str(e))
    return {"key": key, "configured": True, "source": credentials.source(key)}


@router.delete("/credentials/{key}")
def delete_credential(key: str):
    removed = credentials.delete(key)
    return {"key": key, "removed_from_store": removed,
            "still_configured_via_env": credentials.source(key) == "env"}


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
