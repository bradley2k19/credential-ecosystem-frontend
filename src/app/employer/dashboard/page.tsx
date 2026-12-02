import type { Metadata } from "next";
import { EmployerVerifyPanel } from "@/components/EmployerVerifyPanel";

export const metadata: Metadata = { title: "Verify a certificate" };

export default async function EmployerVerifyPage({ searchParams }: { searchParams: Promise<{ id?: string | string[] }> }) {
  const { id } = await searchParams;
  // ?id=<certificate ID> (from the history) fills in the field. Nothing is checked until Verify is pressed.
  const initialUid = typeof id === "string" ? id : "";
  return <EmployerVerifyPanel initialUid={initialUid} key={initialUid} />;
}
