"""Modules API — Phase 1, behind SUPERMON_MODULES=1.

Wire-up (additive, in backend/app/api/v1/api.py):
    from app.modules import modules_enabled
    if modules_enabled():
        from app.api.v1.endpoints import modules
        api_router.include_router(modules.router, prefix="/modules", tags=["modules"])

With the flag off, nothing here is mounted and behaviour is unchanged.
"""
from __future__ import annotations

import os

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.modules import ModuleError, ModuleRegistry

router = APIRouter()
registry = ModuleRegistry(os.environ.get("SUPERMON_MODULES_STATE", "data/modules.json"))


def _configured_credentials() -> set[str]:
    keys = {"GEMINI_API_KEY", "GITHUB_TOKEN", "NOTION_API_KEY", "SLACK_BOT_TOKEN",
            "WHATSAPP_API_KEY", "DATABASE_URL", "REDIS_URL",
            "WEBEX_ACCESS_TOKEN", "TLDV_API_KEY"}
    return {k for k in keys if os.environ.get(k)}


@router.get("")
def list_modules():
    return {"modules": registry.catalogue_view(_configured_credentials()),
            "installed_count": len(registry.installed())}


@router.post("/{module_id}/install")
def install_module(module_id: str):
    try:
        newly = registry.install(module_id)
    except ModuleError as e:
        raise HTTPException(400, str(e))
    return {"installed": newly, "modules": registry.catalogue_view(_configured_credentials())}


@router.post("/{module_id}/uninstall")
def uninstall_module(module_id: str):
    try:
        removed = registry.uninstall(module_id)
    except ModuleError as e:
        raise HTTPException(400, str(e))
    return {"uninstalled": removed, "modules": registry.catalogue_view(_configured_credentials())}


@router.post("/presets/{preset}/install")
def install_preset(preset: str):
    try:
        newly = registry.install_preset(preset)
    except ModuleError as e:
        raise HTTPException(400, str(e))
    return {"installed": newly, "modules": registry.catalogue_view(_configured_credentials())}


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
