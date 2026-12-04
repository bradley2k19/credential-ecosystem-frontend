import type { Metadata } from "next";
import { AdminInstitutions } from "@/components/AdminInstitutions";

export const metadata: Metadata = { title: "Institutions" };

export default async function AdminInstitutionsPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  // Lets the overview link straight to a filtered list, e.g. /admin/institutions?verified=false.
  const { verified } = await searchParams;
  const initialVerified = verified === "true" || verified === "false" ? verified : "";
  // The key remounts the list when the URL filter changes, e.g. sidebar link vs. the overview's filtered link.
  return <AdminInstitutions initialVerified={initialVerified} key={initialVerified} />;
}
