import type { Metadata } from "next";
import { EmployerVerificationHistory } from "@/components/EmployerVerificationHistory";

export const metadata: Metadata = { title: "History" };

export default function EmployerHistoryPage() {
  return <EmployerVerificationHistory />;
}
