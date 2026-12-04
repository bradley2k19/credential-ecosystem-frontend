import type { Metadata } from "next";
import { InstitutionReports } from "@/components/InstitutionReports";

export const metadata: Metadata = { title: "Reports" };

export default function InstitutionReportsPage() {
  return <InstitutionReports />;
}
