import type { Metadata } from "next";
import { LoginForm } from "@/components/AuthForm";
import { AuthFrame, SignInPanel } from "@/components/public/AuthFrame";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return <AuthFrame panel={<SignInPanel />}><LoginForm /></AuthFrame>;
}
