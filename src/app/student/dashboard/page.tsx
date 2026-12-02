import type { Metadata } from "next";
import { StudentCertificates } from "@/components/StudentCertificates";

export const metadata: Metadata = { title: "My certificates" };

export default function StudentCertificatesPage() {
  return <StudentCertificates />;
}
