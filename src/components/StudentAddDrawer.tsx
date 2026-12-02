"use client";

import { useId, useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Drawer } from "@/components/ui/Dialog";
import { Field, Input } from "@/components/ui/Field";
import { createInstitutionStudent, type CreateStudentResponse } from "@/lib/api";

export const emptyStudentDraft = { fullName: "", studentNumber: "", dateOfBirth: "", email: "", programName: "", enrollmentYear: "" };
export type StudentDraft = typeof emptyStudentDraft;
type FieldName = keyof StudentDraft;
type FieldErrors = Partial<Record<FieldName, string>>;

/** In the order they appear, to move to the first one with a problem. */
const fieldOrder: FieldName[] = ["fullName", "studentNumber", "dateOfBirth", "email", "programName", "enrollmentYear"];
const inputId = (name: FieldName) => `student-${name}`;

function validate(draft: StudentDraft, emailIsMalformed: boolean): FieldErrors {
  const errors: FieldErrors = {};
  if (!draft.fullName.trim()) errors.fullName = "Enter the student’s full name.";
  if (!draft.studentNumber.trim()) errors.studentNumber = "Enter the student number.";
  if (!draft.email.trim()) errors.email = "Enter the email address they will sign in with.";
  else if (emailIsMalformed) errors.email = "Enter a valid email address, like name@example.ac.mu.";
  if (!draft.programName.trim()) errors.programName = "Enter the programme.";
  if (!draft.enrollmentYear || !Number.isInteger(Number(draft.enrollmentYear))) errors.enrollmentYear = "Enter the enrolment year, for example 2026.";
  return errors;
}

/** The server's "already in use" messages, under the field they are about. */
function fieldErrorsFrom(message: string): FieldErrors {
  return {
    ...(/email is already registered/i.test(message) ? { email: "This email is already registered." } : {}),
    ...(/student number is already in use/i.test(message) ? { studentNumber: "This student number is already in use at your institution." } : {}),
  };
}

/** The form for a new student, beside the list. What was typed is kept by the parent, so closing by mistake loses nothing. */
export function StudentAddDrawer({ draft, onDraftChange, onClose, onCreated }: {
  draft: StudentDraft;
  onDraftChange: (draft: StudentDraft) => void;
  onClose: () => void;
  onCreated: (created: CreateStudentResponse) => void;
}) {
  const formId = useId();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function showErrors(next: FieldErrors) {
    setErrors(next);
    const first = fieldOrder.find((name) => next[name]);
    if (first) document.getElementById(inputId(first))?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const email = event.currentTarget.elements.namedItem("email");
    const problems = validate(draft, email instanceof HTMLInputElement && email.validity.typeMismatch);
    showErrors(problems);
    if (Object.keys(problems).length > 0) return;

    setIsSubmitting(true);
    try {
      onCreated(await createInstitutionStudent({
        fullName: draft.fullName.trim(),
        studentNumber: draft.studentNumber.trim(),
        dateOfBirth: draft.dateOfBirth || undefined,
        programName: draft.programName.trim(),
        enrollmentYear: Number(draft.enrollmentYear),
        email: draft.email.trim(),
      }));
    } catch (submissionError) {
      const message = submissionError instanceof Error ? submissionError.message : "Please try again.";
      const mapped = fieldErrorsFrom(message);
      setIsSubmitting(false);
      if (Object.keys(mapped).length > 0) showErrors(mapped);
      else setFormError(message);
    }
  }

  const field = (name: FieldName) => ({
    id: inputId(name),
    error: errors[name],
  });
  const input = (name: FieldName) => ({
    name,
    value: draft[name],
    disabled: isSubmitting,
    onChange: (event: { target: { value: string } }) => {
      onDraftChange({ ...draft, [name]: event.target.value });
      if (errors[name]) setErrors({ ...errors, [name]: undefined });
    },
  });

  return (
    <Drawer
      footer={(
        <>
          <Button disabled={isSubmitting} onClick={onClose}>Cancel</Button>
          <Button form={formId} loading={isSubmitting} loadingText="Adding student…" type="submit" variant="primary">Add student</Button>
        </>
      )}
      isBusy={isSubmitting}
      onClose={onClose}
      testId="student-add-drawer"
      title="Add a student"
    >
      <form className="flex flex-col gap-4" id={formId} noValidate onSubmit={handleSubmit}>
        {formError && <Alert tone="danger"><strong className="font-semibold">The student was not added.</strong> {formError}</Alert>}
        <Field hint="As it should appear on certificates." label="Full name" {...field("fullName")}>
          {(control) => <Input {...control} {...input("fullName")} autoComplete="off" />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Student number" {...field("studentNumber")}>
            {(control) => <Input {...control} {...input("studentNumber")} autoComplete="off" mono />}
          </Field>
          <Field label="Date of birth" optional {...field("dateOfBirth")}>
            {(control) => <Input {...control} {...input("dateOfBirth")} type="date" />}
          </Field>
        </div>
        <Field hint="They sign in with this. We create a temporary password." label="Login email" {...field("email")}>
          {(control) => <Input {...control} {...input("email")} autoComplete="off" type="email" />}
        </Field>
        <Field label="Programme" {...field("programName")}>
          {(control) => <Input {...control} {...input("programName")} autoComplete="off" />}
        </Field>
        <Field label="Enrolment year" {...field("enrollmentYear")}>
          {(control) => <Input {...control} {...input("enrollmentYear")} inputMode="numeric" type="number" />}
        </Field>
      </form>
    </Drawer>
  );
}
