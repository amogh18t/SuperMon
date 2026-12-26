"use client";
/** Thin-stroke SF-style icons, original SVG paths. */
const base = {
  fill: "none", stroke: "currentColor", strokeWidth: 1.6,
  strokeLinecap: "round" as const, strokeLinejoin: "round" as const,
  viewBox: "0 0 24 24", width: 18, height: 18, "aria-hidden": true,
};

export const WifiIcon = () => (
  <svg {...base}><path d="M2.5 9a15 15 0 0 1 19 0M5.5 12.5a10.5 10.5 0 0 1 13 0M8.6 16a6 6 0 0 1 6.8 0" /><circle cx="12" cy="19.2" r="1" fill="currentColor" stroke="none" /></svg>
);
export const BatteryIcon = () => (
  <svg {...base} width={26}><rect x="2" y="8" width="18" height="9" rx="3" opacity=".55" /><rect x="3.6" y="9.6" width="12.5" height="5.8" rx="1.6" fill="currentColor" stroke="none" /><path d="M22.2 11v3" opacity=".55" /></svg>
);
export const SearchIcon = () => (
  <svg {...base}><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg>
);
export const SlidersIcon = () => (
  <svg {...base}><path d="M5 7h9M18 7h1M5 17h3M12 17h7" /><circle cx="16" cy="7" r="2.2" /><circle cx="10" cy="17" r="2.2" /></svg>
);
export const GearIcon = ({ size = 24 }: { size?: number }) => (
  <svg {...base} width={size} height={size}><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1" /></svg>
);
export const GridIcon = ({ size = 24 }: { size?: number }) => (
  <svg {...base} width={size} height={size}><rect x="3.5" y="3.5" width="7" height="7" rx="2" /><rect x="13.5" y="3.5" width="7" height="7" rx="2" /><rect x="3.5" y="13.5" width="7" height="7" rx="2" /><rect x="13.5" y="13.5" width="7" height="7" rx="2" /></svg>
);
export const BotIcon = ({ size = 24 }: { size?: number }) => (
  <svg {...base} width={size} height={size}><rect x="4" y="8" width="16" height="11" rx="3" /><path d="M12 8V4.5M8.5 13.5h.01M15.5 13.5h.01M9 16.8h6" strokeWidth={2} /></svg>
);
export const PulseIcon = ({ size = 24 }: { size?: number }) => (
  <svg {...base} width={size} height={size}><path d="M3 12h4l2.5-6 4 12 2.5-6h5" /></svg>
);
export const TerminalIcon = ({ size = 24 }: { size?: number }) => (
  <svg {...base} width={size} height={size}><rect x="3" y="4.5" width="18" height="15" rx="3" /><path d="m7 9.5 3 3-3 3M12.5 15.5H17" /></svg>
);
export const InfoIcon = ({ size = 24 }: { size?: number }) => (
  <svg {...base} width={size} height={size}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 7.8h.01" strokeWidth={2.2} /></svg>
);
export const DownloadIcon = ({ size = 24 }: { size?: number }) => (
  <svg {...base} width={size} height={size}><path d="M12 4v11m0 0 4.5-4.5M12 15 7.5 10.5M4.5 19.5h15" /></svg>
);
export const LockIcon = () => (
  <svg {...base} width={12} height={12}><rect x="5" y="10.5" width="14" height="9.5" rx="2" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></svg>
);
export const CheckIcon = () => (
  <svg {...base} width={14} height={14}><path d="m4.5 12.5 5 5 10-11" /></svg>
);
export const BluetoothIcon = ({ size = 18 }: { size?: number }) => (
  <svg {...base} width={size} height={size}><path d="m7 7 10 10-5 5V2l5 5L7 17" /></svg>
);
export const MoonIcon = ({ size = 18 }: { size?: number }) => (
  <svg {...base} width={size} height={size}><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z" /></svg>
);
export const SunIcon = ({ size = 18 }: { size?: number }) => (
  <svg {...base} width={size} height={size}><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5 5l1.8 1.8M17.2 17.2 19 19M19 5l-1.8 1.8M6.8 17.2 5 19" /></svg>
);
export const MusicIcon = () => (
  <svg {...base} width={11} height={11}><path d="M9 18V6l10-2v11" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="16.5" cy="15" r="2.5" /></svg>
);
