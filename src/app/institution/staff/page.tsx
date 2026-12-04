import type { Metadata } from "next";
import { InstitutionStaffPanel } from "@/components/InstitutionStaffPanel";

export const metadata: Metadata = { title: "Staff" };

export default function InstitutionStaffPage() {
  return <InstitutionStaffPanel />;
}
