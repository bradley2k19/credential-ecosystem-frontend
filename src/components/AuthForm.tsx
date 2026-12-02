"use client";

import { CircleAlert, Timer } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { ApiError, login as loginRequest } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { ROLE_HOME } from "@/lib/roleHome";

interface LoginError {
  message: string;
  /** The server refused because of too many attempts: the message says how long to wait. */
  rateLimited: boolean;
}

/** The sign-in form alone: the text and links around it are on the page, so they are not shipped as JavaScript. */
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

  const ErrorIcon = error?.rateLimited ? Timer : CircleAlert;
  return (
    <form className="flex flex-col gap-[18px]" onSubmit={handleSubmit}>
      {/* Looks like Alert, without its other tones and icons: this page has almost nothing left of its budget. */}
      {error && (
        <div className="flex items-start gap-2.5 rounded-lg border border-danger-100 bg-danger-50 px-3.5 py-3 text-body-sm text-danger-900" role="alert">
          <ErrorIcon aria-hidden="true" className="mt-px size-[18px] shrink-0 text-danger-700" />
          <p className="min-w-0 wrap-anywhere"><LeadingSentence text={error.message} /></p>
        </div>
      )}
      <Field id="email" label="Email">
        {(control) => <Input {...control} autoComplete="username" className="min-h-11 text-body!" name="email" onChange={(event) => { setEmail(event.target.value); setWaitSeconds(0); }} required type="email" value={email} />}
      </Field>
      <Field id="password" label="Password">
        {(control) => <PasswordInput {...control} autoComplete="current-password" className="min-h-11 text-body!" name="password" onChange={(event) => setPassword(event.target.value)} required value={password} />}
      </Field>
      <Button disabled={waitSeconds > 0} fullWidth loading={isSubmitting} loadingText="Signing in…" size="lg" type="submit" variant="primary">Sign in</Button>
    </form>
  );
}

/** "Too many attempts. Please try again in about 12 minutes.": the first sentence in bold. */
function LeadingSentence({ text }: { text: string }) {
  const end = text.indexOf(". ");
  if (end < 0) return text;
  return <><strong className="font-semibold">{text.slice(0, end + 1)}</strong>{text.slice(end + 1)}</>;
}
