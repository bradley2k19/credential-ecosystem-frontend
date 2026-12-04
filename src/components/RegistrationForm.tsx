"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import type { RegistrationField, RegistrationFieldGroup } from "@/components/registrationFields";
import { Button } from "@/components/ui/Button";
import { ErrorSummary } from "@/components/ui/ErrorSummary";
import { Field, Input } from "@/components/ui/Field";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Textarea } from "@/components/ui/Textarea";
import { registerEmployer, registerInstitution } from "@/lib/api";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The same rules as ever: every field is needed, and an email address has to look like one. */
function problemsOf(fields: RegistrationField[], values: Record<string, string>) {
  return fields.flatMap((field) => {
    const value = (values[field.name] ?? "").trim();
    if (field.type === "password" ? !values.password : !value) return [{ fieldId: field.name, message: field.missing }];
    if (field.type === "email" && !emailPattern.test(value)) return [{ fieldId: field.name, message: "Enter a valid email address, like name@example.ac.mu." }];
    return [];
  });
}

/**
 * The registration form, and what replaces it once the account exists. Everything it says comes from the page: `groups`
 * are the fields, `doneTop` and `doneNext` go above and below "Welcome" at the end.
 */
export function RegistrationForm({ type, groups, declaration, submitLabel, doneTop, doneNext }: {
  type: "institution" | "employer";
  groups: RegistrationFieldGroup[];
  declaration?: string;
  submitLabel: string;
  doneTop: ReactNode;
  doneNext: ReactNode;
}) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [problems, setProblems] = useState<{ fieldId: string; message: string }[]>([]);
  const [formError, setFormError] = useState("");
  // Counts the failed attempts, so the summary is read out again each time.
  const [attempt, setAttempt] = useState(0);
  const [registeredName, setRegisteredName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function show(next: { fieldId: string; message: string }[]) {
    setProblems(next);
    setAttempt((current) => current + 1);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const found = problemsOf(groups.flatMap((group) => group.fields), values);
    if (found.length > 0) return show(found);

    setProblems([]);
    setIsSubmitting(true);
    try {
      if (type === "institution") await registerInstitution(values as never);
      else await registerEmployer(values as never);
      setRegisteredName((type === "institution" ? values.name : values.companyName).trim());
    } catch (submissionError) {
      const message = submissionError instanceof Error ? submissionError.message : "";
      if (/email already registered/i.test(message)) show([{ fieldId: "email", message: "This email address already has an account. Sign in, or use another one." }]);
      else if (/failed to register institution/i.test(message)) {
        // The server gives the same answer for a registration number that is taken and for a fault of its own.
        setFormError("The institution could not be registered. This happens when its registration number is already registered: if it is yours, sign in instead. Otherwise check the number, or try again in a few minutes.");
      } else setFormError(message || "The registration could not be completed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (registeredName) {
    return <div className="flex flex-col items-start gap-5 pt-4 lg:pt-10" data-registered={type}>{doneTop}<Welcome name={registeredName} />{doneNext}</div>;
  }

  const row = (field: RegistrationField) => {
    const error = problems.find((problem) => problem.fieldId === field.name)?.message;
    const input = {
      name: field.name,
      autoComplete: field.autoComplete ?? "off",
      disabled: isSubmitting,
      value: values[field.name] ?? "",
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setValues((current) => ({ ...current, [field.name]: event.target.value }));
        if (error) setProblems((current) => current.filter((problem) => problem.fieldId !== field.name));
      },
    };
    return (
      <Field className={field.half ? "" : "sm:col-span-2"} error={error} hint={field.hint} id={field.name} key={field.name} label={field.label}>
        {(control) => field.type === "password" ? <PasswordInput {...control} {...input} className="min-h-12 text-body!" />
          : field.type === "address" ? <Textarea {...control} {...input} className="min-h-[68px] text-body!" rows={2} />
          : <Input {...control} {...input} className="min-h-12 text-body!" mono={field.mono} type={field.type === "email" ? "email" : "text"} />}
      </Field>
    );
  };

  return (
    <form className="flex flex-col gap-8" noValidate onSubmit={handleSubmit}>
      {problems.length > 0 && <ErrorSummary attempt={attempt} problems={problems} subject="your registration" />}
      {formError && <p className="rounded-lg border-2 border-danger-700 bg-white px-4 py-3.5 text-[15px]/[22px] text-danger-900" role="alert">{formError}</p>}
      {groups.map((group) => (
        <fieldset className="min-w-0" key={group.legend}>
          <legend className="mb-3 eyebrow-public text-brass-dark">{group.legend}</legend>
          <div className="grid gap-x-[18px] gap-y-5 sm:grid-cols-2">{group.fields.map(row)}</div>
        </fieldset>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-neutral-100 pt-5">
        <p className="max-w-[340px] flex-1 basis-56 text-code text-neutral-600">{declaration}</p>
        <Button className="max-sm:w-full" loading={isSubmitting} loadingText="Creating your account…" size="xl" type="submit" variant="primary">{submitLabel}</Button>
      </div>
    </form>
  );
}

/** The form is gone: this brings the person (and their screen reader) to what replaced it. */
function Welcome({ name }: { name: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0 });
    ref.current?.focus({ preventScroll: true });
  }, []);
  return <h1 className="-mt-2.5 font-serif text-[34px]/[40px] font-semibold wrap-anywhere focus:outline-none" ref={ref} tabIndex={-1}>Welcome, {name}.</h1>;
}
