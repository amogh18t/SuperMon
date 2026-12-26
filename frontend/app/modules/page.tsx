import ModulesPage from "@/components/modules/ModulesPage";
import { MODULES_ENABLED } from "@/lib/modules";
import { notFound } from "next/navigation";

export default function Page() {
  if (!MODULES_ENABLED) notFound();
  return <ModulesPage />;
}
