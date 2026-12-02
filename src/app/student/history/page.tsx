import type { Metadata } from "next";
import { StudentVerificationHistory } from "@/components/StudentVerificationHistory";

export const metadata: Metadata = { title: "Verification history" };

export default function StudentHistoryPage() {
  return <StudentVerificationHistory />;
}
