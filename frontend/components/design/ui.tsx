"use client";

/**
 * SuperMon design system — original implementation of the patterns
 * observed on vorssaint.com (dark aurora desktop, translucent grouped
 * cards, macOS blue accent, tinted icon tiles, spring motion).
 * No Vorssaint code or assets used; clean-room from observed design.
 */
import { motion } from "framer-motion";
import type { ReactNode } from "react";

export const ACCENT = "#0A84FF";
export const spring = { type: "spring", stiffness: 320, damping: 28 } as const;

const GROUP_GRADIENTS: Record<string, string> = {
  core: "linear-gradient(135deg,#0A84FF,#5E5CE6)",
  agents: "linear-gradient(135deg,#BF5AF2,#FF375F)",
  integrations: "linear-gradient(135deg,#30D158,#64D2FF)",
  workflows: "linear-gradient(135deg,#FF9F0A,#FFD60A)",
};

export function Aurora({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#05060f] text-white"
      style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', Inter, sans-serif" }}>
      <div aria-hidden className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(60% 50% at 20% 10%, rgba(94,92,230,.55), transparent 60%)," +
            "radial-gradient(50% 45% at 85% 20%, rgba(10,132,255,.45), transparent 60%)," +
            "radial-gradient(55% 50% at 70% 90%, rgba(191,90,242,.40), transparent 60%)," +
            "radial-gradient(45% 40% at 10% 85%, rgba(48,209,88,.28), transparent 60%)," +
            "linear-gradient(160deg,#070818 0%,#05060f 55%,#0a0618 100%)",
        }} />
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background:
            "repeating-linear-gradient(115deg, transparent 0 140px, rgba(255,255,255,.035) 140px 141px, transparent 141px 300px)",
        }} />
      <div className="relative">{children}</div>
    </div>
  );
}

export function Glass({ children, className = "" }: {
  children: ReactNode; className?: string;
}) {
  return (
    <div className={`rounded-2xl border border-white/12 shadow-[0_24px_60px_rgba(0,0,0,.5)] backdrop-blur-2xl ${className}`}
      style={{ background: "rgba(28,28,38,.62)" }}>
      {children}
    </div>
  );
}

export function IconTile({ name, group, size = 34 }: {
  name: string; group: string; size?: number;
}) {
  return (
    <div aria-hidden
      className="flex shrink-0 items-center justify-center rounded-[9px] font-semibold text-white shadow-inner"
      style={{
        width: size, height: size, fontSize: size * 0.42,
        background: GROUP_GRADIENTS[group] ?? GROUP_GRADIENTS.core,
      }}>
      {name.replace(/[^A-Za-z]/g, "").slice(0, 1).toUpperCase()}
    </div>
  );
}

export function MacToggle({ on, disabled, onClick, label }: {
  on: boolean; disabled?: boolean; onClick?: () => void; label: string;
}) {
  return (
    <button role="switch" aria-checked={on} aria-label={label}
      disabled={disabled} onClick={onClick}
      className="relative h-[26px] w-[46px] shrink-0 rounded-full transition-colors disabled:opacity-40"
      style={{ background: on ? "#30D158" : "rgba(255,255,255,.22)" }}>
      <motion.span layout transition={spring}
        className="absolute top-[2px] h-[22px] w-[22px] rounded-full bg-white shadow"
        style={{ left: on ? 22 : 2 }} />
    </button>
  );
}

export function Badge({ children, tone = "grey" }: {
  children: ReactNode; tone?: "grey" | "amber" | "green" | "blue";
}) {
  const colors = {
    grey: "bg-white/10 text-white/70",
    amber: "bg-amber-400/20 text-amber-300",
    green: "bg-emerald-400/20 text-emerald-300",
    blue: "bg-[#0A84FF]/25 text-[#7cc0ff]",
  }[tone];
  return (
    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${colors}`}>
      {children}
    </span>
  );
}

export function TrafficLights() {
  return (
    <span className="flex gap-2" aria-hidden>
      <span className="h-3 w-3 rounded-full bg-[#FF5F57]" />
      <span className="h-3 w-3 rounded-full bg-[#FEBC2E]" />
      <span className="h-3 w-3 rounded-full bg-[#28C840]" />
    </span>
  );
}

export function EqBars() {
  return (
    <span className="flex items-end gap-[2.5px]" aria-hidden>
      {[0.9, 0.5, 1, 0.65].map((h, i) => (
        <motion.span key={i}
          animate={{ height: [4, 12 * h, 6, 11 * h, 4] }}
          transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.13 }}
          className="w-[3px] rounded-full bg-pink-400" />
      ))}
    </span>
  );
}
