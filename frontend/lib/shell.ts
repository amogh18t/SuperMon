import type { ModuleInfo } from "./modules";

export interface NavSection {
  group: string;
  label: string;
  items: ModuleInfo[];
}

const GROUP_LABELS: Record<string, string> = {
  core: "Core",
  agents: "Agents",
  integrations: "Integrations",
  workflows: "Workflows",
};

/** Registry-driven nav: only installed modules appear. Uninstall a
 *  module and it vanishes from the shell — the Vorssaint rule. */
export function buildNav(modules: ModuleInfo[]): NavSection[] {
  return Object.keys(GROUP_LABELS)
    .map((group) => ({
      group,
      label: GROUP_LABELS[group],
      items: modules.filter((m) => m.group === group && m.installed),
    }))
    .filter((s) => s.items.length > 0);
}

export function searchModules(modules: ModuleInfo[], query: string): ModuleInfo[] {
  const q = query.trim().toLowerCase();
  const installed = modules.filter((m) => m.installed);
  if (!q) return installed;
  return installed.filter(
    (m) =>
      m.name.toLowerCase().includes(q) ||
      m.description.toLowerCase().includes(q) ||
      m.id.toLowerCase().includes(q),
  );
}

export async function executeAgent(
  moduleId: string,
  prompt: string,
): Promise<unknown> {
  const res = await fetch(
    `http://localhost:8000/api/v1/modules/agents/${moduleId}/execute`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
    },
  );
  if (!res.ok) throw new Error(`execute failed: ${res.status}`);
  return res.json();
}
