import { notFound } from "next/navigation";
import ShellPage from "../../components/shell/ShellPage";

export default function Page() {
  if (process.env.NEXT_PUBLIC_SUPERMON_MODULES !== "1") notFound();
  return <ShellPage />;
}
