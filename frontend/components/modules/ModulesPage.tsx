"use client";

// Modules catalogue page — Phase 1 prototype.
// Ships as a NEW route (frontend/app/modules/page.tsx re-exporting this),
// so the current dashboard UI is completely untouched. Grouped cards,
// search, install toggles, dependency/credential badges, presets —
// the Vorssaint Settings pattern translated to SuperMon.

import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  GROUP_LABELS,
  PRESETS,
  ModuleInfo,
  CredentialStatus,
  deleteCredential,
  fetchCredentials,
  fetchModules,
  fetchRuntime,
  installModule,
  setCredential,
  installPreset,
  uninstallModule,
} from "@/lib/modules";
import { Aurora, Badge, Glass, IconTile, MacToggle } from "../design/ui";

const spring = { type: "spring", stiffness: 320, damping: 30 } as const;

export default function ModulesPage() {
  const [modules, setModules] = useState<ModuleInfo[]>([]);
  const [running, setRunning] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<CredentialStatus[]>([]);
  const [missing, setMissing] = useState<CredentialStatus[]>([]);
  const [credInputs, setCredInputs] = useState<Record<string, string>>({});

  function refreshCredentials() {
    fetchCredentials()
      .then((c) => { setWarnings(c.warnings); setMissing(c.missing); })
      .catch(() => {});
  }

  useEffect(() => {
    fetchModules().then(setModules).catch(() =>
      setError("Backend unreachable — is SUPERMON_MODULES=1 set?"));
    fetchRuntime().then((r) => setRunning(new Set(r.running))).catch(() => {});
    refreshCredentials();
  }, []);

  const installedCount = modules.filter((m) => m.installed).length;
  const visible = useMemo(
    () => modules.filter((m) =>
      (m.name + m.description).toLowerCase().includes(query.toLowerCase())),
    [modules, query]);

  async function toggle(m: ModuleInfo) {
    if (m.core) return;
    setBusy(m.id);
    try {
      setModules(m.installed ? await uninstallModule(m.id)
                             : await installModule(m.id));
      refreshCredentials();
    } catch {
      setError(`Could not ${m.installed ? "uninstall" : "install"} ${m.name}`);
    } finally {
      setBusy(null);
    }
  }

  return (
    <Aurora>
    <main className="mx-auto max-w-5xl p-6 pt-12">
      <header className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Modules</h1>
          <p className="text-sm opacity-70">
            Install only what you use. Uninstalled modules disappear from
            the whole app and stop loading; settings are preserved.
          </p>
        </div>
        <div className="text-sm tabular-nums">
          {installedCount}/{modules.length} installed
        </div>
      </header>

      <div className="mb-4 flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button key={p.id}
            className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[13px] backdrop-blur hover:bg-[#0A84FF]"
            onClick={async () => setModules(await installPreset(p.id))}>
            {p.name}
          </button>
        ))}
        <input value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="Search modules…"
          className="ml-auto rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-[13px] outline-none backdrop-blur" />
      </div>

      {error && <p className="mb-4 text-sm text-red-500">{error}</p>}

      {warnings.length > 0 && (
        <div className="mb-4 rounded-lg border border-amber-500/50 p-3 text-sm">
          <p className="font-medium">Unused credential grants</p>
          <p className="opacity-70">
            Configured, but no installed module needs them. Revoke to
            shrink the trust surface.
          </p>
          {warnings.map((w) => (
            <div key={w.key} className="mt-1 flex items-center gap-2">
              <code>{w.key}</code>
              <span className="opacity-60">via {w.source}</span>
              {w.source === "store" && (
                <button className="rounded border px-2 py-0.5"
                  onClick={async () => {
                    await deleteCredential(w.key);
                    refreshCredentials();
                    setModules(await fetchModules());
                  }}>
                  Revoke
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {missing.length > 0 && (
        <div className="mb-4 rounded-lg border p-3 text-sm">
          <p className="font-medium">Credentials needed by installed modules</p>
          {missing.map((m) => (
            <div key={m.key} className="mt-2 flex items-center gap-2">
              <code>{m.key}</code>
              <input type="password" autoComplete="off"
                value={credInputs[m.key] ?? ""}
                onChange={(e) =>
                  setCredInputs({ ...credInputs, [m.key]: e.target.value })}
                placeholder="paste value (write-only)"
                className="rounded border bg-transparent px-2 py-1" />
              <button className="rounded border px-2 py-1"
                onClick={async () => {
                  await setCredential(m.key, credInputs[m.key] ?? "");
                  setCredInputs({ ...credInputs, [m.key]: "" });
                  refreshCredentials();
                  setModules(await fetchModules());
                }}>
                Save
              </button>
            </div>
          ))}
        </div>
      )}

      {(Object.keys(GROUP_LABELS) as ModuleInfo["group"][]).map((group) => {
        const inGroup = visible.filter((m) => m.group === group);
        if (!inGroup.length) return null;
        return (
          <section key={group} className="mb-8">
            <h2 className="mb-3 text-sm font-medium uppercase tracking-wide opacity-60">
              {GROUP_LABELS[group]}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <AnimatePresence>
                {inGroup.map((m) => (
                  <motion.article key={m.id} layout transition={spring}
                    className="rounded-2xl border border-white/12 bg-[rgba(28,28,38,.62)] p-4 shadow-xl backdrop-blur-2xl">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex gap-3">
                        <IconTile name={m.name} group={m.group} />
                        <div>
                          <h3 className="text-[13px] font-medium">{m.name}</h3>
                          <p className="mt-0.5 text-xs leading-relaxed text-white/60">{m.description}</p>
                        </div>
                      </div>
                      <MacToggle on={m.installed} disabled={m.core || busy === m.id}
                        label={`Install ${m.name}`} onClick={() => toggle(m)} />
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1 text-[11px] opacity-70">
                      <Badge tone={m.maturity === "beta" ? "blue" : m.maturity === "simulated" ? "amber" : "green"}>{m.maturity}</Badge>
                      {m.installed && !m.core && (
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-white/70">
                          {running.has(m.id) ? "● running" : "○ stopped"}
                        </span>
                      )}
                      {m.cost_profile !== "none" &&
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-white/70">{m.cost_profile}</span>}
                      {m.credentials.map((c) => (
                        <span key={c.key} className="rounded-full bg-white/10 px-2 py-0.5 text-white/70">
                          {c.key} {c.configured ? "✓" : "— not set"}
                        </span>
                      ))}
                      {m.missing_dependencies.length > 0 && (
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-white/70">
                          needs {m.missing_dependencies.join(", ")}
                        </span>
                      )}
                    </div>
                  </motion.article>
                ))}
              </AnimatePresence>
            </div>
          </section>
        );
      })}
    </main>
    </Aurora>
  );
}
