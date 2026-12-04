import type { Metadata } from "next";
import { InstitutionVerificationActivity } from "@/components/InstitutionVerificationActivity";

export const metadata: Metadata = { title: "Verification activity" };

export default function InstitutionVerificationsPage() {
  return <InstitutionVerificationActivity />;
}
