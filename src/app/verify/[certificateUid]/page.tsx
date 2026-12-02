import type { Metadata } from "next";
import { PublicVerification } from "@/components/PublicVerification";

// A result belongs to whoever opened it: search engines should not list it.
export const metadata: Metadata = { title: "Verification result", robots: { index: false } };

export default async function PublicVerifyResultPage({
  params,
  searchParams,
}: {
  params: Promise<{ certificateUid: string }>;
  searchParams: Promise<{ m?: string | string[] }>;
}) {
  const { certificateUid } = await params;
  const { m } = await searchParams;
  const uid = decodeURIComponent(certificateUid);
  // QR codes link here with ?m=qr so the check is recorded as a scan rather than a typed ID.
  const method = m === "qr" ? "qr" : "manual_id";
  // The key starts a new check for another ID instead of keeping the previous verdict on the page meanwhile.
  return <PublicVerification certificateUid={uid} key={`${uid}|${method}`} method={method} />;
}
