import { notFound } from "next/navigation";
import LandingPage from "../../components/landing/LandingPage";

export default function Page() {
  if (process.env.NEXT_PUBLIC_SUPERMON_MODULES !== "1") notFound();
  return <LandingPage />;
}
