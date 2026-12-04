"use client";

import { clsx } from "clsx";
import { Check, Minus } from "lucide-react";
import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { changePassword } from "@/lib/api";

export const MIN_PASSWORD_LENGTH = 8;

type FieldName = "currentPassword" | "newPassword" | "confirmPassword";

function readPasswords(form: HTMLFormElement) {
  const data = new FormData(form);
  const read = (name: FieldName) => String(data.get(name) ?? "");
  return { current: read("currentPassword"), next: read("newPassword"), confirmation: read("confirmPassword") };
}

const rulesMet = (current: string, next: string) => ({ long: next.length >= MIN_PASSWORD_LENGTH, different: next !== "" && next !== current });

/**
 * Current password, new password and confirmation, checked here first (at least 8 characters, different from the
 * current one, matching the confirmation), then by the server. Passwords are read straight from the form and never
 * kept in component state: only whether each rule is met is. `onChanged` receives the server's answer (with a new session
 * token when a temporary password was replaced); return a message to show, or nothing.
 */
export function ChangePasswordForm({ onChanged, submitLabel = "Change password", temporary = false }: {
  onChanged: (response: { message: string; token?: string }) => string | void | Promise<string | void>;
  submitLabel?: string;
  /** The current password is a temporary one, on the page that asks for nothing else: larger controls, one wide button. */
  temporary?: boolean;
}) {
  const idPrefix = useId();
  const [problem, setProblem] = useState<{ field: FieldName | null; text: string } | null>(null);
  const [rules, setRules] = useState({ long: false, different: false });
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const currentName = temporary ? "temporary password" : "current password";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProblem(null);
    setMessage("");
    const form = event.currentTarget;
    const refuse = (field: FieldName, text: string) => {
      setProblem({ field, text });
      form.querySelector<HTMLInputElement>(`[name=${field}]`)?.focus();
    };

    const { current, next, confirmation } = readPasswords(form);
    if (!current) return refuse("currentPassword", `Enter your ${currentName}.`);
    if (next.length < MIN_PASSWORD_LENGTH) return refuse("newPassword", `Your new password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
    if (next === current) return refuse("newPassword", `Your new password must be different from your ${currentName}.`);
    if (next !== confirmation) return refuse("confirmPassword", "The new password and its confirmation do not match.");

    setIsSubmitting(true);
    try {
      const response = await changePassword(current, next);
      form.reset();
      setRules({ long: false, different: false });
      const shown = await onChanged(response);
      if (shown) setMessage(shown);
    } catch (requestError) {
      const text = requestError instanceof Error ? requestError.message : "Your password could not be changed.";
      if (/current password is incorrect/i.test(text)) refuse("currentPassword", `This is not your ${currentName}.`);
      else setProblem({ field: null, text });
    } finally {
      setIsSubmitting(false);
    }
  }

  const errorOf = (field: FieldName) => problem?.field === field && <span role="alert">{problem.text}</span>;
  const inputSize = temporary ? "min-h-12 text-body!" : undefined;
  const rulesId = `${idPrefix}-rules`;
  return (
    <form
      className={clsx("flex flex-col gap-[18px]", !temporary && "max-w-md")}
      noValidate
      onChange={(event) => {
        const { current, next } = readPasswords(event.currentTarget);
        const met = rulesMet(current, next);
        if (met.long !== rules.long || met.different !== rules.different) setRules(met);
      }}
      onSubmit={handleSubmit}
    >
      <Field error={errorOf("currentPassword")} id={`${idPrefix}-current`} label={temporary ? "Temporary password" : "Current password"}>
        {(control) => <PasswordInput {...control} autoComplete="current-password" className={inputSize} name="currentPassword" what={currentName} />}
      </Field>
      <Field error={errorOf("newPassword")} id={`${idPrefix}-new`} label="New password">
        {(control) => (
          <>
            <PasswordInput {...control} aria-describedby={clsx(control["aria-describedby"], rulesId)} autoComplete="new-password" className={inputSize} name="newPassword" what="new password" />
            <ul className="flex flex-col gap-1 text-body-sm" id={rulesId}>
              <Rule met={rules.long}>At least {MIN_PASSWORD_LENGTH} characters</Rule>
              <Rule met={rules.different}>Different from the {currentName}</Rule>
            </ul>
          </>
        )}
      </Field>
      <Field error={errorOf("confirmPassword")} id={`${idPrefix}-confirm`} label="Confirm new password">
        {(control) => <PasswordInput {...control} autoComplete="new-password" className={inputSize} name="confirmPassword" what="confirmation" />}
      </Field>
      {problem?.field === null && <Alert tone="danger">{problem.text}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}
      <Button
        className={clsx(!temporary && "self-start max-md:w-full")}
        loading={isSubmitting}
        loadingText={temporary ? "Saving…" : "Changing password…"}
        size={temporary ? "xl" : "md"}
        type="submit"
        variant={temporary ? "primary" : "secondary"}
      >
        {submitLabel}
      </Button>
    </form>
  );
}

/** One rule of the new password, ticked while typing. Read out when it becomes met. */
function Rule({ met, children }: { met: boolean; children: ReactNode }) {
  const Icon = met ? Check : Minus;
  return (
    <li aria-atomic="true" aria-live="polite" className={clsx("flex items-center gap-1.5", met ? "text-success-700" : "text-neutral-600")}>
      <Icon aria-hidden="true" className="size-4 shrink-0" strokeWidth={2.5} />
      <span>{children}{met && <span className="sr-only">: done</span>}</span>
    </li>
  );
}
