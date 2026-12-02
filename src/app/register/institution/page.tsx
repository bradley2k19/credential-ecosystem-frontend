import type { Metadata } from "next";
import { AuthFrame } from "@/components/public/AuthFrame";
import { RegistrationForm } from "@/components/RegistrationForm";

export const metadata: Metadata = { title: "Register an institution" };

export default function RegisterInstitutionPage() {
  return <AuthFrame><RegistrationForm type="institution" /></AuthFrame>;
}
