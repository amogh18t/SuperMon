"use client";
/**
 * SuperMon desktop — full-screen, no scroll. Menu bar with the
 * Dynamic Island merged into its top edge (notch style), status
 * icons + clock, desktop icons, Dock, and app windows that open
 * over the desktop. Clean-room original implementation.
 */
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GROUP_LABELS, fetchModules, type ModuleInfo } from "@/lib/modules";
import { Badge, EqBars, Glass, IconTile, MacToggle, TrafficLights, spring } from "../design/ui";

const FEED = [
  "Requirements Agent · extracting specs",
  "Planning Agent · creating epics",
  "Development Agent · PR #48 open",
  "Testing Agent · 34 tests passing",
  "Communication Agent · digest sent",
];

type Win = "settings" | "about" | "catalogue" | null;

function Wallpaper() {
  return (
    <svg aria-hidden className="absolute inset-0 h-full w-full"
      viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="g1" cx="18%" cy="12%" r="55%">
          <stop offset="0%" stopColor="#5E3DF0" stopOpacity=".85" />
          <stop offset="100%" stopColor="#05060f" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="g2" cx="88%" cy="8%" r="50%">
          <stop offset="0%" stopColor="#0A5CFF" stopOpacity=".8" />
          <stop offset="100%" stopColor="#05060f" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="g3" cx="78%" cy="92%" r="55%">
          <stop offset="0%" stopColor="#B5179E" stopOpacity=".75" />
          <stop offset="100%" stopColor="#05060f" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="g4" cx="8%" cy="95%" r="50%">
          <stop offset="0%" stopColor="#0E7C86" stopOpacity=".7" />
          <stop offset="100%" stopColor="#05060f" stopOpacity="0" />
        </radialGradient>
        <filter id="soft"><feGaussianBlur stdDeviation="1.6" /></filter>
      </defs>
      <rect width="1600" height="1000" fill="#05060f" />
      <rect width="1600" height="1000" fill="url(#g1)" />
      <rect width="1600" height="1000" fill="url(#g2)" />
      <rect width="1600" height="1000" fill="url(#g3)" />
      <rect width="1600" height="1000" fill="url(#g4)" />
      <g fill="none" stroke="rgba(190,200,255,.55)" strokeWidth="2" filter="url(#soft)">
        <path d="M-50 300 C 350 180, 700 420, 1100 300 S 1550 180, 1700 240" />
        <path d="M-50 470 C 300 360, 650 640, 1050 520 S 1500 330, 1700 400" />
        <path d="M-50 560 C 350 450, 700 760, 1150 610 S 1550 430, 1700 500" />
        <path d="M-50 820 C 400 700, 800 950, 1250 800 S 1600 660, 1700 720" opacity=".5" />
      </g>
    </svg>
  );
}

export default function LandingPage() {
  const [modules, setModules] = useState<ModuleInfo[]>([]);
  const [installed, setInstalled] = useState<Set<string>>(new Set());
  const [feedIdx, setFeedIdx] = useState(0);
  const [clock, setClock] = useState("");
  const [win, setWin] = useState<Win>(null);
  const [noteOpen, setNoteOpen] = useState(true);
  const [islandOpen, setIslandOpen] = useState(false);

  useEffect(() => {
    fetchModules().then((ms) => {
      setModules(ms);
      setInstalled(new Set(ms.filter((m) => m.installed).map((m) => m.id)));
    }).catch(() => {});
    const feed = setInterval(() => setFeedIdx((i) => (i + 1) % FEED.length), 3000);
    const tick = () => setClock(new Date().toLocaleString([], {
      weekday: "short", month: "short", day: "numeric",
      hour: "numeric", minute: "2-digit" }));
    tick();
    const clockT = setInterval(tick, 10000);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setWin(null); setIslandOpen(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearInterval(feed); clearInterval(clockT);
      window.removeEventListener("keydown", onKey);
    };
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

  const dock: { name: string; group: string; action?: () => void; href?: string }[] = [
    { name: "Settings", group: "core", action: () => setWin("settings") },
    { name: "Catalogue", group: "integrations", action: () => setWin("catalogue") },
    { name: "Shell", group: "agents", href: "/shell" },
    { name: "About", group: "workflows", action: () => setWin("about") },
    { name: "GitHub", group: "core", href: "https://github.com/amogh18t/SuperMon" },
  ];

  return (
    <main className="relative h-screen overflow-hidden bg-[#05060f] text-white"
      style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', Inter, sans-serif" }}>
      <Wallpaper />

      {/* Menu bar — island merges into this bar, notch style */}
      <header className="absolute inset-x-0 top-0 z-40 flex h-7 items-center gap-5 bg-black/20 px-4 text-[13px] backdrop-blur-2xl">
        <span aria-hidden className="text-[15px] leading-none"></span>
        <button onClick={() => setWin("about")} className="font-semibold">SuperMon</button>
        <button onClick={() => setWin("settings")} className="opacity-85 hover:opacity-100">Modules</button>
        <a href="/shell" className="opacity-85 hover:opacity-100">Agents</a>
        <button onClick={() => setWin("catalogue")} className="opacity-85 hover:opacity-100">Catalogue</button>
        <span className="ml-auto flex items-center gap-4 text-[13px]">
          <span aria-hidden title="Wi-Fi">⌁</span>
          <span aria-hidden title="Battery">▭</span>
          <span aria-hidden title="Spotlight">⌕</span>
          <span aria-hidden title="Control Centre">⚙</span>
          <span>{clock}</span>
        </span>
      </header>

      {/* Dynamic Island — flush with top edge, inside menu bar height */}
      <div className="absolute left-1/2 top-0 z-50 -translate-x-1/2">
        <motion.button layout transition={spring}
          onClick={() => setIslandOpen((v) => !v)}
          className="flex h-7 items-center gap-2.5 rounded-b-[18px] bg-black px-4 text-[12.5px] shadow-2xl"
          aria-label="Dynamic Island — agent activity">
          <span className="flex h-4 w-4 items-center justify-center rounded-[5px] bg-gradient-to-br from-pink-500 to-rose-600 text-[9px]">♪</span>
          <AnimatePresence mode="wait">
            <motion.span key={feedIdx} initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -3 }}
              className="max-w-[40vw] truncate">
              {FEED[feedIdx]}
            </motion.span>
          </AnimatePresence>
          <EqBars />
        </motion.button>
        <AnimatePresence>
          {islandOpen && (
            <motion.div initial={{ opacity: 0, y: -8, scale: .97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: .97 }} transition={spring}
              className="mx-auto mt-2 w-80 rounded-[26px] bg-black p-4 text-[13px] shadow-2xl">
              <p className="font-semibold">Agent activity</p>
              <p className="mt-1 text-white/70">
                {installed.size} modules installed. Open Settings to install
                or remove modules and watch this desktop change.
              </p>
              <button onClick={() => { setWin("settings"); setIslandOpen(false); }}
                className="mt-3 rounded-full bg-[#0A84FF] px-3.5 py-1.5 text-xs font-medium">
                Open Settings
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Notification */}
      <AnimatePresence>
        {noteOpen && !win && (
          <motion.aside initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 60 }} transition={spring}
            className="absolute right-4 top-10 z-40 w-[340px]">
            <Glass className="p-3.5">
              <div className="flex gap-3">
                <IconTile name="SuperMon" group="core" />
                <div className="flex-1 text-[13px]">
                  <p className="font-semibold">SuperMon is running</p>
                  <p className="mt-0.5 leading-snug text-white/70">
                    This desktop is a live demo. Open Settings to install
                    or remove modules and watch the whole system change.
                  </p>
                </div>
                <button onClick={() => { setWin("settings"); setNoteOpen(false); }}
                  className="h-fit shrink-0 rounded-full bg-white/15 px-3 py-1 text-xs">
                  Open Settings
                </button>
              </div>
            </Glass>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Desktop icons */}
      <div className="absolute right-5 top-44 z-30 flex flex-col items-center gap-6 text-center">
        <button onClick={() => setWin("settings")} className="group w-20">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-[12px] bg-gradient-to-b from-[#3aa0ff] to-[#0A5CFF] text-xl shadow-lg transition group-hover:scale-105">↓</span>
          <span className="mt-1 block text-xs drop-shadow">SuperMon Settings</span>
        </button>
        <button onClick={() => setWin("catalogue")} className="group w-20">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-[12px] bg-gradient-to-b from-[#bf5af2] to-[#7d2ae8] text-xl shadow-lg transition group-hover:scale-105">▦</span>
          <span className="mt-1 block text-xs drop-shadow">Catalogue</span>
        </button>
        <a href="https://github.com/amogh18t/SuperMon" className="group w-20">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-[12px] bg-neutral-900 text-lg shadow-lg ring-1 ring-white/20 transition group-hover:scale-105">◆</span>
          <span className="mt-1 block text-xs drop-shadow">GitHub</span>
        </a>
      </div>

      {/* Headline widget */}
      {!win && (
        <div className="absolute left-8 top-24 z-20 max-w-md">
          <h1 className="text-4xl font-semibold leading-tight tracking-tight drop-shadow-lg">
            Install only the SDLC you use.
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-white/80 drop-shadow">
            Agents, integrations and workflows as modules. Uninstall one
            and it disappears from the whole app and stops loading.
          </p>
          <button onClick={() => setWin("settings")}
            className="mt-5 rounded-full bg-[#0A84FF] px-5 py-2.5 text-sm font-medium shadow-lg shadow-[#0A84FF]/40">
            Open Settings
          </button>
        </div>
      )}

      {/* App windows */}
      <AnimatePresence>
        {win && (
          <motion.div key={win} initial={{ opacity: 0, scale: .94, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: .96, y: 16 }} transition={spring}
            className="absolute inset-x-4 bottom-24 top-12 z-40 mx-auto max-w-4xl sm:inset-x-8">
            <Glass className="flex h-full flex-col overflow-hidden">
              <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
                <button onClick={() => setWin(null)} aria-label="Close window">
                  <TrafficLights />
                </button>
                <span className="text-[13px] font-medium">
                  {win === "settings" && "SuperMon Settings"}
                  {win === "catalogue" && "Module Catalogue"}
                  {win === "about" && "About SuperMon"}
                </span>
                <span className="ml-auto text-xs text-white/50">
                  {installed.size}/{modules.length || 20} installed
                </span>
              </div>

              {win === "settings" && (
                <div className="grid min-h-0 flex-1 md:grid-cols-[210px_1fr]">
                  <aside className="hidden overflow-auto border-r border-white/10 p-3 md:block">
                    {groups.map(({ group, label, items }) => (
                      <div key={group} className="mb-3">
                        <p className="px-2 text-[11px] font-semibold uppercase tracking-wide text-white/45">{label}</p>
                        <ul className="mt-1">
                          <AnimatePresence>
                            {items.filter((m) => installed.has(m.id)).map((m) => (
                              <motion.li key={m.id} layout
                                initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -8 }}
                                className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] hover:bg-white/10">
                                <IconTile name={m.name} group={m.group} size={22} />
                                <span className="truncate">{m.name}</span>
                              </motion.li>
                            ))}
                          </AnimatePresence>
                        </ul>
                      </div>
                    ))}
                  </aside>
                  <div className="overflow-auto p-4">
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
              )}

              {win === "catalogue" && (
                <div className="overflow-auto p-5">
                  {groups.map(({ group, label, items }) => (
                    <div key={group} className="mb-7">
                      <h3 className="text-base font-semibold">{label}</h3>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        {items.map((m) => (
                          <article key={m.id} className="rounded-xl border border-white/10 bg-white/[.04] p-4">
                            <div className="flex items-center gap-3">
                              <IconTile name={m.name} group={m.group} />
                              <h4 className="text-[13px] font-medium">{m.name}</h4>
                              {m.maturity !== "stable" && (
                                <Badge tone={m.maturity === "beta" ? "blue" : "amber"}>{m.maturity}</Badge>
                              )}
                              <span className="ml-auto">
                                <MacToggle on={installed.has(m.id)} disabled={m.core}
                                  label={`Install ${m.name}`} onClick={() => toggleDemo(m)} />
                              </span>
                            </div>
                            <p className="mt-2 text-[13px] leading-relaxed text-white/70">{m.description}</p>
                            <p className="mt-1.5 text-xs text-white/45">
                              {m.cost_profile}
                              {m.credentials.length > 0 &&
                                ` · needs ${m.credentials.map((c) => c.key).join(", ")}`}
                            </p>
                          </article>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {win === "about" && (
                <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                  <IconTile name="SuperMon" group="core" size={84} />
                  <h2 className="mt-4 text-2xl font-semibold">SuperMon</h2>
                  <p className="mt-1 text-sm text-white/60">
                    The modular SDLC platform · MIT licensed
                  </p>
                  <p className="mt-4 max-w-md text-[13px] leading-relaxed text-white/75">
                    Agents, integrations and workflows as installable modules.
                    Only installed modules load, appear in the UI, or ask for
                    credentials. Settings are preserved across uninstall.
                  </p>
                  <div className="mt-6 flex gap-3">
                    <button onClick={() => setWin("settings")}
                      className="rounded-full bg-[#0A84FF] px-4 py-2 text-sm font-medium">
                      Open Settings
                    </button>
                    <a href="/shell"
                      className="rounded-full border border-white/25 bg-white/10 px-4 py-2 text-sm">
                      Open the shell
                    </a>
                  </div>
                </div>
              )}
            </Glass>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dock */}
      <div className="absolute bottom-3 left-1/2 z-40 -translate-x-1/2">
        <Glass className="flex items-end gap-2 rounded-[22px] px-2.5 py-2">
          {dock.map((d) => {
            const active =
              (d.name === "Settings" && win === "settings") ||
              (d.name === "Catalogue" && win === "catalogue") ||
              (d.name === "About" && win === "about");
            const inner = (
              <>
                <motion.span whileHover={{ scale: 1.25, y: -8 }} transition={spring} className="block">
                  <IconTile name={d.name} group={d.group} size={48} />
                </motion.span>
                <span className={`mx-auto mt-1 block h-1 w-1 rounded-full ${active ? "bg-white" : "bg-white/40"}`} />
              </>
            );
            return d.href ? (
              <a key={d.name} href={d.href} title={d.name}>{inner}</a>
            ) : (
              <button key={d.name} title={d.name} onClick={d.action}>{inner}</button>
            );
          })}
        </Glass>
      </div>
    </main>
  );
}
