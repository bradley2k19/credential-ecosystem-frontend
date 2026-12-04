import type { Metadata } from "next";
import { InstitutionStudentsPanel } from "@/components/InstitutionStudentsPanel";

export const metadata: Metadata = { title: "Students" };

/** Only a page of this workspace can be a "return to" target, never another site. */
function safeReturnTo(value: unknown) {
  return typeof value === "string" && value.startsWith("/institution/") && !value.startsWith("//") ? value : undefined;
}

export default async function InstitutionStudentsPage({ searchParams }: { searchParams: Promise<{ edit?: string | string[]; returnTo?: string | string[] }> }) {
  const { edit, returnTo } = await searchParams;
  const editStudentId = typeof edit === "string" ? edit : undefined;
  return (
    <InstitutionStudentsPanel
      editStudentId={editStudentId}
      key={editStudentId ?? ""}
      returnTo={safeReturnTo(returnTo)}
    />
  );
}
