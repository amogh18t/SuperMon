"use client";
/**
 * Root route: desktop shell when the modules flag is on,
 * legacy dashboard otherwise. Legacy UI is preserved untouched
 * in components/legacy/LegacyDashboard.tsx (moved by applier).
 */
import LandingPage from "@/components/landing/LandingPage";
import LegacyDashboard from "@/components/legacy/LegacyDashboard";

export default function Page() {
  if (process.env.NEXT_PUBLIC_SUPERMON_MODULES === "1") {
    return <LandingPage />;
  }
  return <LegacyDashboard />;
}
