"use client";

/**
 * Live activity pill — Dynamic Island pattern for SuperMon.
 * Collapsed: running-module count. Hover/click: expands to show
 * running agents, MCP connections and errors. Polls /modules/runtime.
 */
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { fetchRuntime, type RuntimeStatus } from "@/lib/modules";

export default function ActivityPill() {
  const [runtime, setRuntime] = useState<RuntimeStatus | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    const poll = () =>
      fetchRuntime().then((r) => alive && setRuntime(r)).catch(() => {});
    poll();
    const t = setInterval(poll, 5000);
    return () => { alive = false; clearInterval(t); };
  }, []);

  const running = runtime?.running.length ?? 0;
  const errors = Object.keys(runtime?.errors ?? {}).length;

  return (
    <div className="fixed left-1/2 top-3 z-50 -translate-x-1/2">
      <motion.button
        layout
        onClick={() => setOpen((v) => !v)}
        transition={{ type: "spring", stiffness: 320, damping: 28 }}
        className="rounded-full border bg-black/85 px-4 py-1.5 text-sm text-white shadow-lg backdrop-blur"
      >
        <span className={errors ? "text-red-400" : "text-emerald-400"}>●</span>{" "}
        {running} modules running
        {errors > 0 && <span className="text-red-400"> · {errors} error</span>}
      </motion.button>
      <AnimatePresence>
        {open && runtime && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="mt-2 w-80 rounded-2xl border bg-black/90 p-4 text-sm text-white shadow-xl backdrop-blur"
          >
            <p className="font-medium">Agents</p>
            <p className="opacity-80">
              {runtime.agents.map((a) => a.replace("agent.", "")).join(", ") || "none"}
            </p>
            <p className="mt-2 font-medium">MCP connections</p>
            <p className="opacity-80">
              {runtime.mcp_connections.join(", ") || "none"}
            </p>
            {errors > 0 && (
              <>
                <p className="mt-2 font-medium text-red-400">Errors</p>
                {Object.entries(runtime.errors).map(([id, err]) => (
                  <p key={id} className="opacity-80">{id}: {err}</p>
                ))}
              </>
            )}
            <a href="/modules" className="mt-3 block underline opacity-80">
              Manage modules →
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
