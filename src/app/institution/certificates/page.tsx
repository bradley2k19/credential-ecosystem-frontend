import type { Metadata } from "next";
import { InstitutionCertificates } from "@/components/InstitutionCertificates";

export const metadata: Metadata = { title: "Certificates" };

export default async function InstitutionCertificatesPage({ searchParams }: { searchParams: Promise<{ correct?: string | string[]; preview?: string | string[] }> }) {
  const { correct, preview } = await searchParams;
  // ?correct=<requestId> reissues an approved correction request; ?preview=<certificateId> opens one certificate.
  const correctRequestId = typeof correct === "string" ? correct : undefined;
  const initialPreviewId = typeof preview === "string" ? preview : undefined;
  return <InstitutionCertificates correctRequestId={correctRequestId} initialPreviewId={initialPreviewId} key={`${correctRequestId ?? ""}|${initialPreviewId ?? ""}`} />;
}
