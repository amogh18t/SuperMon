"use client";
/** Simulated-desktop landing: menu bar, Dynamic Island, notification,
 *  Settings window with grouped rows + mac toggles, Dock, crawlable
 *  catalogue. Demo toggles drive the desktop. Simulated telemetry
 *  labelled. Original clean-room design from observed patterns. */
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GROUP_LABELS, fetchModules, type ModuleInfo } from "@/lib/modules";
import { Aurora, Badge, EqBars, Glass, IconTile, MacToggle, TrafficLights, spring } from "../design/ui";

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
  const [showNote, setShowNote] = useState(true);
  const [cpu, setCpu] = useState(19);

  useEffect(() => {
    fetchModules().then((ms) => {
      setModules(ms);
      setInstalled(new Set(ms.filter((m) => m.installed).map((m) => m.id)));
    }).catch(() => {});
    const feed = setInterval(() => setFeedIdx((i) => (i + 1) % FEED.length), 2800);
    const tick = () => setClock(new Date().toLocaleString([], {
      weekday: "short", month: "short", day: "numeric",
      hour: "numeric", minute: "2-digit" }));
    tick();
    const clockT = setInterval(tick, 10000);
    const cpuT = setInterval(() => setCpu(17 + Math.round(Math.random() * 7)), 2000);
    return () => { clearInterval(feed); clearInterval(clockT); clearInterval(cpuT); };
  }, []);

  const groups = useMemo(
    () => (Object.keys(GROUP_LABELS) as ModuleInfo["group"][]).map((g) => ({
      group: g, label: GROUP_LABELS[g],
      items: modules.filter((m) => m.group === g),
    })), [modules]);

  function toggleDemo(m: ModuleInfo) {
    if (m.core) return;
    setInstalled((prev) => {
      const next = new Set(prev);
      if (next.has(m.id)) next.delete(m.id); else next.add(m.id);
      return next;
    });
  }

  return (
    <Aurora>
      <header className="flex h-8 items-center gap-5 border-b border-white/10 bg-black/30 px-4 text-[13px] backdrop-blur-xl">
        <span className="font-semibold">◆ SuperMon</span>
        <span className="hidden opacity-80 sm:inline">File</span>
        <span className="hidden opacity-80 sm:inline">Modules</span>
        <span className="hidden opacity-80 sm:inline">Agents</span>
        <span className="hidden opacity-80 sm:inline">Window</span>
        <span className="ml-auto flex items-center gap-4">
          <span className="hidden opacity-70 md:inline">CPU {cpu}% · simulated</span>
          <span>{clock}</span>
        </span>
      </header>

      <div className="pointer-events-none absolute left-1/2 top-10 z-40 -translate-x-1/2">
        <motion.div layout transition={spring}
          className="flex items-center gap-3 rounded-full bg-black px-4 py-2 text-[13px] shadow-2xl">
          <EqBars />
          <span className="max-w-[46vw] truncate">{FEED[feedIdx]}</span>
          <span className="text-emerald-400">●</span>
        </motion.div>
      </div>

      <section className="mx-auto max-w-6xl px-6 pb-8 pt-24 text-center">
        <h1 className="text-5xl font-semibold tracking-tight">
          Install only the SDLC you use.
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-[15px] leading-relaxed text-white/75">
          SuperMon is a modular SDLC platform: agents, integrations and
          workflows you install one by one. Uninstall one and it disappears
          from the whole app, stops loading, and stops asking for its keys.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <a href="/shell" className="rounded-full bg-[#0A84FF] px-5 py-2.5 text-sm font-medium shadow-lg shadow-[#0A84FF]/40">
            Open the shell
          </a>
          <a href="/modules" className="rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-sm backdrop-blur">
            Module catalogue
          </a>
        </div>
      </section>

      <section className="relative mx-auto max-w-6xl px-6" aria-label="Live demo desktop">
        <AnimatePresence>
          {showNote && (
            <motion.aside initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 40 }} transition={spring}
              className="absolute -top-2 right-8 z-30 w-80">
              <Glass className="p-4">
                <div className="flex gap-3">
                  <IconTile name="SuperMon" group="core" />
                  <div className="text-[13px]">
                    <p className="font-semibold">SuperMon is running</p>
                    <p className="mt-0.5 leading-snug text-white/70">
                      This desktop is a live demo. Toggle modules in Settings
                      and watch the whole system change.
                    </p>
                    <button onClick={() => setShowNote(false)}
                      className="mt-2 rounded-md bg-white/15 px-2.5 py-1 text-xs">
                      Got it
                    </button>
                  </div>
                </div>
              </Glass>
            </motion.aside>
          )}
        </AnimatePresence>

        <Glass className="overflow-hidden">
          <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
            <TrafficLights />
            <span className="text-[13px] font-medium">SuperMon Settings</span>
            <span className="ml-auto text-xs text-white/50">
              {installed.size}/{modules.length || 20} installed
            </span>
          </div>
          <div className="grid md:grid-cols-[210px_1fr]">
            <aside className="border-r border-white/10 p-3">
              {groups.map(({ group, label, items }) => (
                <div key={group} className="mb-3">
                  <p className="px-2 text-[11px] font-semibold uppercase tracking-wide text-white/45">{label}</p>
                  <ul className="mt-1">
                    {items.filter((m) => installed.has(m.id)).map((m) => (
                      <motion.li key={m.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                        className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] hover:bg-white/10">
                        <IconTile name={m.name} group={m.group} size={22} />
                        <span className="truncate">{m.name}</span>
                      </motion.li>
                    ))}
                  </ul>
                </div>
              ))}
            </aside>
            <div className="max-h-[520px] overflow-auto p-4">
              {groups.map(({ group, label, items }) => (
                <div key={group} className="mb-5">
                  <h3 className="mb-2 px-1 text-[13px] font-semibold">{label}</h3>
                  <div className="divide-y divide-white/10 overflow-hidden rounded-xl border border-white/10 bg-white/[.04]">
                    {items.map((m) => (
                      <div key={m.id} className="flex items-center gap-3 px-3.5 py-2.5">
                        <IconTile name={m.name} group={m.group} />
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-2 text-[13px] font-medium">
                            {m.name}
                            {m.maturity !== "stable" && (
                              <Badge tone={m.maturity === "beta" ? "blue" : "amber"}>{m.maturity}</Badge>
                            )}
                          </p>
                          <p className="truncate text-xs text-white/55">{m.description}</p>
                        </div>
                        <MacToggle on={installed.has(m.id)} disabled={m.core}
                          label={`Install ${m.name}`} onClick={() => toggleDemo(m)} />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Glass>

        <div className="mt-5 flex justify-center pb-4">
          <Glass className="flex items-end gap-2 rounded-[22px] px-3 py-2">
            {([["Settings", "/modules", "core"], ["Shell", "/shell", "agents"],
               ["Agents", "/shell", "workflows"], ["Catalogue", "/landing", "integrations"]] as const)
              .map(([name, href, group]) => (
                <a key={name} href={href} title={name} className="flex flex-col items-center gap-1">
                  <motion.span whileHover={{ scale: 1.22, y: -6 }} transition={spring}>
                    <IconTile name={name} group={group} size={46} />
                  </motion.span>
                  <span className="h-1 w-1 rounded-full bg-white/70" />
                </a>
              ))}
          </Glass>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-14">
        <h2 className="text-3xl font-semibold tracking-tight">Module catalogue</h2>
        <p className="mt-2 text-sm text-white/65">
          Install only what you use. Whatever you uninstall disappears from
          the whole app and stops loading.
        </p>
        {groups.map(({ group, label, items }) => (
          <div key={group} className="mt-9">
            <h3 className="text-lg font-semibold">{label}</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((m) => (
                <article key={m.id}>
                  <Glass className="h-full p-4">
                    <div className="flex items-center gap-3">
                      <IconTile name={m.name} group={m.group} />
                      <h4 className="font-medium">{m.name}</h4>
                      {m.maturity !== "stable" && (
                        <Badge tone={m.maturity === "beta" ? "blue" : "amber"}>{m.maturity}</Badge>
                      )}
                    </div>
                    <p className="mt-2.5 text-[13px] leading-relaxed text-white/70">{m.description}</p>
                    <p className="mt-2 text-xs text-white/45">
                      {m.cost_profile}
                      {m.credentials.length > 0 &&
                        ` · needs ${m.credentials.map((c) => c.key).join(", ")}`}
                    </p>
                  </Glass>
                </article>
              ))}
            </div>
          </div>
        ))}
      </section>
    </Aurora>
  );
}
