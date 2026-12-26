"use client";

/**
 * Phase 3 registry-driven shell — preview at /shell.
 * Sidebar + command bar are generated from installed modules only.
 * The existing dashboard at / is untouched; this becomes the shell
 * only when it reaches parity and you choose to switch.
 */
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  fetchModules,
  fetchRuntime,
  type ModuleInfo,
} from "../../lib/modules";
import { buildNav, searchModules, executeAgent } from "../../lib/shell";
import ActivityPill from "../landing/ActivityPill";

export default function ShellPage() {
  const [modules, setModules] = useState<ModuleInfo[]>([]);
  const [running, setRunning] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<ModuleInfo | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [prompt, setPrompt] = useState("");
  const [output, setOutput] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchModules().then(setModules).catch(() =>
      setError("Backend unreachable — is SUPERMON_MODULES=1 set?"));
    fetchRuntime().then((r) => setRunning(new Set(r.running))).catch(() => {});
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
      if (e.key === "Escape") setPaletteOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const nav = useMemo(() => buildNav(modules), [modules]);
  const results = useMemo(() => searchModules(modules, query), [modules, query]);

  async function runAgent() {
    if (!selected || !prompt.trim()) return;
    setOutput("Running…");
    try {
      const res = await executeAgent(selected.id, prompt);
      setOutput(JSON.stringify(res, null, 2));
    } catch (e) {
      setOutput(String(e));
    }
  }

  return (
    <div className="flex min-h-screen">
      <ActivityPill />
      {/* Registry-driven sidebar */}
      <aside className="w-64 shrink-0 border-r p-4 space-y-6">
        <div>
          <h1 className="text-lg font-semibold">SuperMon</h1>
          <button
            onClick={() => setPaletteOpen(true)}
            className="mt-2 w-full rounded border px-2 py-1 text-left text-sm opacity-70"
          >
            Search modules… ⌘K
          </button>
        </div>
        {nav.map((section) => (
          <div key={section.group}>
            <h2 className="text-xs uppercase tracking-wide opacity-60">
              {section.label}
            </h2>
            <ul className="mt-1 space-y-0.5">
              {section.items.map((m) => (
                <li key={m.id}>
                  <button
                    onClick={() => setSelected(m)}
                    className={`w-full rounded px-2 py-1 text-left text-sm ${
                      selected?.id === m.id ? "bg-black/10 dark:bg-white/10" : ""
                    }`}
                  >
                    {m.name}
                    {!m.core && (
                      <span className="float-right text-xs opacity-60">
                        {running.has(m.id) ? "●" : "○"}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <a href="/modules" className="block text-sm underline">
          Manage modules →
        </a>
        <a href="/" className="block text-sm underline opacity-70">
          ← Current dashboard
        </a>
      </aside>

      {/* Main panel */}
      <main className="flex-1 p-6">
        {error && <p className="text-red-500">{error}</p>}
        {!selected && (
          <p className="opacity-70">
            Pick a module from the sidebar. Only installed modules appear
            here — uninstall one on /modules and it vanishes from this shell.
          </p>
        )}
        {selected && (
          <motion.div
            key={selected.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
          >
            <h2 className="text-2xl font-semibold">{selected.name}</h2>
            <p className="mt-1 opacity-80">{selected.description}</p>
            <p className="mt-2 text-sm opacity-60">
              {selected.id} · {selected.maturity} · {selected.cost_profile}
              {selected.nav_path && (
                <>
                  {" · "}
                  <a className="underline" href={selected.nav_path}>
                    open in current dashboard
                  </a>
                </>
              )}
            </p>
            {selected.group === "agents" && (
              <div className="mt-6 max-w-xl">
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={`Ask the ${selected.name}…`}
                  className="w-full rounded border p-2"
                  rows={3}
                />
                <button
                  onClick={runAgent}
                  className="mt-2 rounded border px-3 py-1"
                >
                  Run via switchboard
                </button>
                {output && (
                  <pre className="mt-3 overflow-auto rounded border p-3 text-xs">
                    {output}
                  </pre>
                )}
              </div>
            )}
          </motion.div>
        )}
      </main>

      {/* Command palette */}
      <AnimatePresence>
        {paletteOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 pt-24"
            onClick={() => setPaletteOpen(false)}
          >
            <div
              className="w-full max-w-lg rounded-xl border bg-white p-3 dark:bg-neutral-900"
              onClick={(e) => e.stopPropagation()}
            >
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to an installed module…"
                className="w-full rounded border px-2 py-1"
              />
              <ul className="mt-2 max-h-72 overflow-auto">
                {results.map((m) => (
                  <li key={m.id}>
                    <button
                      className="w-full rounded px-2 py-1 text-left text-sm hover:bg-black/5 dark:hover:bg-white/10"
                      onClick={() => {
                        setSelected(m);
                        setPaletteOpen(false);
                        setQuery("");
                      }}
                    >
                      {m.name}
                      <span className="float-right text-xs opacity-50">
                        {m.group}
                      </span>
                    </button>
                  </li>
                ))}
                {results.length === 0 && (
                  <li className="px-2 py-1 text-sm opacity-60">
                    No installed module matches.
                  </li>
                )}
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
