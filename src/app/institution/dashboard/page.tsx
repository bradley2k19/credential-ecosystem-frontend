import type { Metadata } from "next";
import { InstitutionOverview } from "@/components/InstitutionOverview";

export const metadata: Metadata = { title: "Overview" };

export default function InstitutionOverviewPage() {
  return <InstitutionOverview />;
}
