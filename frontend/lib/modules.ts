// SuperMon module catalogue client — Phase 1, behind a feature flag.
// Additive only: nothing existing imports this yet. The current UI is
// untouched until NEXT_PUBLIC_SUPERMON_MODULES=1 and the /modules route
// is added.

export const MODULES_ENABLED =
  process.env.NEXT_PUBLIC_SUPERMON_MODULES === "1";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export type ModuleGroup = "core" | "agents" | "integrations" | "workflows";
export type Maturity = "stable" | "beta" | "simulated";

export interface ModuleInfo {
  id: string;
  name: string;
  group: ModuleGroup;
  description: string;
  icon: string;
  version: string;
  maturity: Maturity;
  core: boolean;
  installed: boolean;
  dependencies: string[];
  missing_dependencies: string[];
  credentials: { key: string; configured: boolean }[];
  cost_profile: string;
  nav_path: string | null;
}

export const GROUP_LABELS: Record<ModuleGroup, string> = {
  core: "Core",
  agents: "Agents",
  integrations: "Integrations",
  workflows: "Workflows",
};

export const PRESETS = [
  { id: "solo-dev", name: "Solo Dev" },
  { id: "team-lead", name: "Team Lead" },
  { id: "docs-heavy", name: "Docs-Heavy" },
  { id: "everything", name: "Everything" },
] as const;

async function call(path: string, init?: RequestInit) {
  const res = await fetch(`${API_BASE}/api/v1/modules${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) throw new Error(`modules API ${res.status}`);
  return res.json();
}

export interface RuntimeStatus {
  running: string[];
  errors: Record<string, string>;
  agents: string[];
  mcp_connections: string[];
}

export async function fetchModules(): Promise<ModuleInfo[]> {
  return (await call("")).modules;
}

export async function fetchRuntime(): Promise<RuntimeStatus> {
  return call("/runtime");
}

export async function installModule(id: string): Promise<ModuleInfo[]> {
  return (await call(`/${id}/install`, { method: "POST" })).modules;
}

export async function uninstallModule(id: string): Promise<ModuleInfo[]> {
  return (await call(`/${id}/uninstall`, { method: "POST" })).modules;
}

export async function installPreset(preset: string): Promise<ModuleInfo[]> {
  return (await call(`/presets/${preset}/install`, { method: "POST" })).modules;
}

export interface CredentialStatus {
  key: string;
  configured: boolean;
  source: "env" | "store" | null;
  owners: string[];
  installed_owners: string[];
  unused_grant: boolean;
  needed_by_installed: boolean;
}

export async function fetchCredentials(): Promise<{
  credentials: CredentialStatus[];
  warnings: CredentialStatus[];
  missing: CredentialStatus[];
}> {
  return call("/credentials");
}

/** Write-only: value goes in, only status comes back. */
export async function setCredential(key: string, value: string) {
  return call(`/credentials/${key}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ value }),
  });
}

export async function deleteCredential(key: string) {
  return call(`/credentials/${key}`, { method: "DELETE" });
}
