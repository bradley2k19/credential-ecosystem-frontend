import type { Metadata } from "next";
import { EmployerReports } from "@/components/EmployerReports";

export const metadata: Metadata = { title: "Reports" };

export default function EmployerReportsPage() {
  return <EmployerReports />;
}
