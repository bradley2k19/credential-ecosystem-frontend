import type { Metadata } from "next";
import { AuthFrame } from "@/components/public/AuthFrame";
import { RegistrationForm } from "@/components/RegistrationForm";

export const metadata: Metadata = { title: "Register as an employer" };

export default function RegisterEmployerPage() {
  return <AuthFrame><RegistrationForm type="employer" /></AuthFrame>;
}
