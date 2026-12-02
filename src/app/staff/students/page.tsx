import type { Metadata } from "next";
import { InstitutionStudentsPanel } from "@/components/InstitutionStudentsPanel";

export const metadata: Metadata = { title: "Students" };

/** The same student list, add and edit as the owner's Students page, with the same API. */
export default function StaffStudentsPage() {
  return <InstitutionStudentsPanel description="Add and update student accounts for your institution." />;
}
