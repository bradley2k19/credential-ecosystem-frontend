import type { Metadata } from "next";
import { EmployerBulkVerify } from "@/components/EmployerBulkVerify";

export const metadata: Metadata = { title: "Bulk verify" };

export default function EmployerBulkVerifyPage() {
  return <EmployerBulkVerify />;
}
