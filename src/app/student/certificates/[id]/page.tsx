import type { Metadata } from "next";
import { StudentCertificateDetail } from "@/components/StudentCertificateDetail";

export const metadata: Metadata = { title: "Certificate" };

export default async function StudentCertificatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // The key starts again for another certificate, such as the corrected one, instead of keeping this one on the page.
  return <StudentCertificateDetail certificateId={id} key={id} />;
}
