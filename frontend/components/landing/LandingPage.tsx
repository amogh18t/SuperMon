"use client";

/**
 * Phase 5 simulated-workspace landing page — the Vorssaint pattern:
 * the site demos instead of describes. A working miniature workspace
 * (sidebar, agent feed, activity pill) over a crawlable module
 * catalogue. Preview at /landing; current dashboard untouched.
 * Telemetry here is simulated and labelled as such.
 */
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  GROUP_LABELS,
  fetchModules,
  type ModuleInfo,
} from "@/lib/modules";
import ActivityPill from "./ActivityPill";

const FEED = [
  "Requirements Agent extracted 12 requirements from Notion specs",
  "Planning Agent created 2 epics, 9 user stories",
  "Development Agent opened PR #48 — Redis connection pooling",
  "Testing Agent generated 34 tests, all passing",
  "Communication Agent posted sprint digest to Slack",
];

export default function LandingPage() {
  const [modules, setModules] = useState<ModuleInfo[]>([]);
  const [installed, setInstalled] = useState<Set<string>>(new Set());
  const [feedIdx, setFeedIdx] = useState(0);
  const [clock, setClock] = useState("");

  useEffect(() => {
    fetchModules()
      .then((ms) => {
        setModules(ms);
        setInstalled(new Set(ms.filter((m) => m.installed).map((m) => m.id)));
      })
      .catch(() => {});
    const feed = setInterval(
      () => setFeedIdx((i) => (i + 1) % FEED.length), 2600);
    const tick = () =>
      setClock(new Date().toLocaleTimeString([], {
        hour: "2-digit", minute: "2-digit" }));
    tick();
    const clockT = setInterval(tick, 10000);
    return () => { clearInterval(feed); clearInterval(clockT); };
  }, []);

  const installedCount = installed.size;
  const groups = useMemo(
    () => (Object.keys(GROUP_LABELS) as ModuleInfo["group"][]).map((g) => ({
      group: g,
      label: GROUP_LABELS[g],
      items: modules.filter((m) => m.group === g),
    })),
    [modules],
  );

  function toggleDemo(id: string) {
    setInstalled((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  return (
    <main className="min-h-screen bg-neutral-950 text-white">
      <ActivityPill />
      <section className="mx-auto max-w-6xl px-6 pb-10 pt-20 text-center">
        <h1 className="text-4xl font-semibold">
          SuperMon — install only the SDLC you use
        </h1>
        <p className="mx-auto mt-3 max-w-2xl opacity-75">
          Agents, integrations and workflows as modules. Uninstall one and
          it disappears from the whole app, stops loading, and stops
          asking for its API keys. Settings preserved.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <a href="/shell" className="rounded-full bg-white px-4 py-2 text-sm font-medium text-black">
            Open the shell
          </a>
          <a href="/modules" className="rounded-full border border-white/40 px-4 py-2 text-sm">
            Browse modules
          </a>
        </div>
      </section>

      {/* Simulated workspace */}
      <section className="mx-auto max-w-6xl px-6" aria-label="Simulated workspace demo">
        <div className="overflow-hidden rounded-2xl border border-white/15 bg-neutral-900 shadow-2xl">
          <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2 text-xs opacity-80">
            <span className="h-3 w-3 rounded-full bg-red-500" />
            <span className="h-3 w-3 rounded-full bg-amber-400" />
            <span className="h-3 w-3 rounded-full bg-emerald-500" />
            <span className="ml-3">SuperMon workspace</span>
            <span className="ml-auto">{clock} · simulated demo</span>
          </div>
          <div className="grid sm:grid-cols-[220px_1fr]">
            <aside className="border-r border-white/10 p-4">
              <p className="text-xs uppercase tracking-wide opacity-50">
                {installedCount} modules installed
              </p>
              <ul className="mt-2 space-y-1 text-sm">
                {modules.filter((m) => installed.has(m.id)).slice(0, 9).map((m) => (
                  <li key={m.id} className="flex justify-between">
                    <span>{m.name}</span>
                    <span className="text-emerald-400">●</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs opacity-50">
                ↑ Toggle modules below — this sidebar follows. That is the
                whole idea.
              </p>
            </aside>
            <div className="p-5">
              <p className="text-xs uppercase tracking-wide opacity-50">
                Agent activity (simulated)
              </p>
              <motion.p
                key={feedIdx}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 320, damping: 28 }}
                className="mt-3 text-lg"
              >
                {FEED[feedIdx]}
              </motion.p>
              <div className="mt-6 grid grid-cols-3 gap-3 text-center">
                {[
                  [`${installedCount}/${modules.length || 20}`, "modules"],
                  ["5", "agents"],
                  ["8", "MCP integrations"],
                ].map(([v, label]) => (
                  <div key={label} className="rounded-xl border border-white/10 p-3">
                    <p className="text-2xl font-semibold">{v}</p>
                    <p className="text-xs opacity-60">{label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Crawlable catalogue */}
      <section className="mx-auto max-w-6xl px-6 py-14">
        <h2 className="text-2xl font-semibold">Module catalogue</h2>
        <p className="mt-1 text-sm opacity-70">
          Try the toggles — this demo state is local to the page.
        </p>
        {groups.map(({ group, label, items }) => (
          <div key={group} className="mt-8">
            <h3 className="text-sm font-medium uppercase tracking-wide opacity-60">
              {label}
            </h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((m) => (
                <article key={m.id}
                  className="rounded-xl border border-white/12 bg-white/5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-medium">{m.name}</h4>
                    <button
                      disabled={m.core}
                      onClick={() => toggleDemo(m.id)}
                      className="rounded-full border border-white/30 px-2 py-0.5 text-xs disabled:opacity-40"
                    >
                      {m.core ? "core" : installed.has(m.id) ? "installed" : "install"}
                    </button>
                  </div>
                  <p className="mt-1 text-sm opacity-75">{m.description}</p>
                  <p className="mt-2 text-xs opacity-50">
                    {m.maturity} · {m.cost_profile}
                    {m.credentials.length > 0 &&
                      ` · needs ${m.credentials.map((c) => c.key).join(", ")}`}
                  </p>
                </article>
              ))}
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}
