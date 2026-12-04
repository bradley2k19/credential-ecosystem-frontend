import type { Metadata } from "next";
import { InstitutionProfilePage } from "@/components/InstitutionProfilePage";

export const metadata: Metadata = { title: "Profile" };

export default function InstitutionProfileRoute() {
  return <InstitutionProfilePage />;
}
