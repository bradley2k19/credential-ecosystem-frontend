"use client";

import { ChevronRight, ScanLine } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { AuthSection } from "@/components/AuthSection";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Field, Input, PasswordInput } from "@/components/ui/Field";
import { ApiError, login as loginRequest } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { ROLE_HOME } from "@/lib/roleHome";

interface LoginError {
  message: string;
  /** The server refused because of too many attempts: the message says how long to wait. */
  rateLimited: boolean;
}

export function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<LoginError | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Seconds the server asked to wait. The button comes back after them, or when another account is entered.
  const [waitSeconds, setWaitSeconds] = useState(0);

  useEffect(() => {
    if (!waitSeconds) return;
    const timer = window.setTimeout(() => { setWaitSeconds(0); setError(null); }, waitSeconds * 1000);
    return () => window.clearTimeout(timer);
  }, [waitSeconds]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(null); setWaitSeconds(0); setIsSubmitting(true);
    try {
      const formData = new FormData(event.currentTarget);
      const submittedEmail = String(formData.get("email") ?? "");
      const submittedPassword = String(formData.get("password") ?? "");
      const response = await loginRequest(submittedEmail, submittedPassword);
      const data = response.data ?? response;
      const role = (data.user?.role ?? data.role)?.toLowerCase();
      const home = ROLE_HOME[role as keyof typeof ROLE_HOME];
      if (!home) throw new Error("Your account role could not be identified.");
      login(response);
      // A temporary password must be replaced before anything else.
      router.push(data.user?.mustChangePassword === true ? "/change-password" : home);
    } catch (submissionError) {
      const rateLimited = submissionError instanceof ApiError && submissionError.isRateLimited;
      setError({ message: submissionError instanceof Error ? submissionError.message : "Invalid credentials", rateLimited });
      if (rateLimited) setWaitSeconds(submissionError.retryAfterSeconds ?? 0);
    } finally { setIsSubmitting(false); }
  }

  return (
    <AuthSection subtitle="For institutions, students, employers and administrators. You will go to your own area." title="Sign in">
      <form className="flex flex-col gap-[18px]" onSubmit={handleSubmit}>
        {error && <Alert timer={error.rateLimited} tone="danger"><LeadingSentence text={error.message} /></Alert>}
        <Field id="email" label="Email">
          {(control) => <Input {...control} autoComplete="username" className="min-h-11 text-body" name="email" onChange={(event) => { setEmail(event.target.value); setWaitSeconds(0); }} required type="email" value={email} />}
        </Field>
        <Field id="password" label="Password">
          {(control) => <PasswordInput {...control} autoComplete="current-password" className="min-h-11 text-body" name="password" onChange={(event) => setPassword(event.target.value)} required value={password} />}
        </Field>
        <Button disabled={waitSeconds > 0} fullWidth loading={isSubmitting} loadingText="Signing in…" size="lg" type="submit" variant="primary">Sign in</Button>
        <p className="text-code text-neutral-600">Students and staff: use the details your institution gave you. You will set your own password the first time.</p>
      </form>
      <div className="mt-6 flex flex-col gap-3 border-t border-neutral-100 pt-5 text-body-sm">
        <Link className="flex items-center gap-2.5 rounded-lg border border-neutral-200 bg-white px-3.5 py-3 hover:bg-neutral-25" href="/verify">
          <ScanLine aria-hidden="true" className="size-5 shrink-0 text-brand-700" />
          <span className="flex-1"><span className="block font-semibold">Verify a certificate</span><span className="text-neutral-600">No account needed</span></span>
          <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-neutral-600" />
        </Link>
        <p className="text-neutral-600">New here? Register as an <Link className="text-link" href="/register/institution">institution</Link> or an <Link className="text-link" href="/register/employer">employer</Link>.</p>
      </div>
    </AuthSection>
  );
}

/** "Too many attempts. Please try again in about 12 minutes.": the first sentence in bold. */
function LeadingSentence({ text }: { text: string }) {
  const end = text.indexOf(". ");
  if (end < 0) return text;
  return <><strong className="font-semibold">{text.slice(0, end + 1)}</strong>{text.slice(end + 1)}</>;
}
