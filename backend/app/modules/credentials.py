"""Phase 4 credentials: write-only, per-module, unused-grant warnings.

Rules (the Vorssaint permission pattern, applied to API keys):
- A module only ever asks for its own credentials, and only when installed.
- Values are write-only: the API returns configured/not-configured and
  where the value came from (env or store), never the value itself.
- Stored values live in data/credentials.json with 0600 permissions,
  outside git. Environment variables take precedence over the store.
- Unused-grant warning: a credential is configured while every module
  that needs it is uninstalled — surface it so it can be revoked.
"""
from __future__ import annotations

import json
import os
import stat
from pathlib import Path
from typing import Optional

from .catalogue import BY_ID
from .registry import ModuleRegistry


class CredentialError(ValueError):
    pass


def credential_owners() -> dict[str, list[str]]:
    owners: dict[str, list[str]] = {}
    for spec in BY_ID.values():
        for key in spec.credentials:
            owners.setdefault(key, []).append(spec.id)
    return owners


class CredentialStore:
    def __init__(self, path: str | Path = "data/credentials.json"):
        self.path = Path(path)
        self._values: dict[str, str] = {}
        if self.path.exists():
            try:
                self._values = json.loads(self.path.read_text())
            except (json.JSONDecodeError, OSError):
                self._values = {}

    def _save(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        tmp = self.path.with_suffix(".tmp")
        tmp.write_text(json.dumps(self._values))
        tmp.chmod(stat.S_IRUSR | stat.S_IWUSR)  # 0600, owner only
        tmp.replace(self.path)

    def set(self, key: str, value: str) -> None:
        if key not in credential_owners():
            raise CredentialError(f"unknown credential: {key}")
        if not value or not value.strip():
            raise CredentialError("empty credential value")
        self._values[key] = value.strip()
        self._save()

    def delete(self, key: str) -> bool:
        existed = self._values.pop(key, None) is not None
        if existed:
            self._save()
        return existed

    def source(self, key: str) -> Optional[str]:
        if os.environ.get(key):
            return "env"
        if key in self._values:
            return "store"
        return None

    def configured_keys(self) -> set[str]:
        return {k for k in credential_owners() if self.source(k)}

    def status(self, registry: ModuleRegistry) -> list[dict]:
        out = []
        for key, owners in sorted(credential_owners().items()):
            installed_owners = [o for o in owners if registry.is_installed(o)]
            out.append({
                "key": key,
                "configured": self.source(key) is not None,
                "source": self.source(key),
                "owners": owners,
                "installed_owners": installed_owners,
                "unused_grant": self.source(key) is not None
                                and not installed_owners,
                "needed_by_installed": bool(installed_owners),
            })
        return out

    def warnings(self, registry: ModuleRegistry) -> list[dict]:
        return [s for s in self.status(registry) if s["unused_grant"]]

    def missing_for_installed(self, registry: ModuleRegistry) -> list[dict]:
        return [s for s in self.status(registry)
                if s["needed_by_installed"] and not s["configured"]]


_store: Optional[CredentialStore] = None


def get_credential_store() -> CredentialStore:
    global _store
    if _store is None:
        _store = CredentialStore(
            os.environ.get("SUPERMON_CREDENTIALS", "data/credentials.json"))
    return _store
