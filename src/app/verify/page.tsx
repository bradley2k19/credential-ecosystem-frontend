import type { Metadata } from "next";
import { PublicVerifyForm } from "@/components/PublicVerifyForm";
import { Card, PageHeader } from "@/components/ui/Card";

export const metadata: Metadata = { title: "Verify a certificate" };

export default function PublicVerifyPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <PageHeader description="Enter the ID printed on the certificate, or scan its QR code, to check that it is genuine. No account is needed." title="Verify a certificate" />
      <Card className="p-4 md:p-6"><PublicVerifyForm /></Card>
    </div>
  );
}
