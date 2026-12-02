import { ChevronRight, ScanLine } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/AuthForm";
import { AuthSection } from "@/components/AuthSection";
import { AuthFrame, SignInPanel } from "@/components/public/AuthFrame";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <AuthFrame panel={<SignInPanel />}>
      <AuthSection subtitle="For institutions, students, employers and administrators. You will go to your own area." title="Sign in">
        <LoginForm />
        <p className="mt-4 text-code text-neutral-600">Students and staff: use the details your institution gave you. You will set your own password the first time.</p>
        <div className="mt-6 flex flex-col gap-3 border-t border-neutral-100 pt-5 text-body-sm">
          <Link className="flex items-center gap-2.5 rounded-lg border border-neutral-200 bg-white px-3.5 py-3 hover:bg-neutral-25" href="/verify">
            <ScanLine aria-hidden="true" className="size-5 shrink-0 text-brand-700" />
            <span className="flex-1"><span className="block font-semibold">Verify a certificate</span><span className="text-neutral-600">No account needed</span></span>
            <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-neutral-600" />
          </Link>
          <p className="text-neutral-600">New here? Register as an <Link className="text-link" href="/register/institution">institution</Link> or an <Link className="text-link" href="/register/employer">employer</Link>.</p>
        </div>
      </AuthSection>
    </AuthFrame>
  );
}
