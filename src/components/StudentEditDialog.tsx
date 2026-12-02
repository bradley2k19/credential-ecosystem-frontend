"use client";

import { useId, useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field, Input } from "@/components/ui/Field";
import { updateInstitutionStudent, type StudentRecord } from "@/lib/api";

const FUTURE_ONLY_NOTE = "Changes affect only certificates you issue from now on. Certificates already issued keep the details they were issued with. To correct an issued certificate, use the correction requests.";

type FieldErrors = { fullName?: string; programName?: string; enrollmentYear?: string };

/** Edits a student's record (the student number cannot change). Issued certificates are never affected. */
export function StudentEditDialog({ student, onClose, onSaved }: { student: StudentRecord; onClose: () => void; onSaved: (student: StudentRecord) => void }) {
  const formId = useId();
  const [fullName, setFullName] = useState(student.fullName);
  const [programName, setProgramName] = useState(student.programName);
  const [enrollmentYear, setEnrollmentYear] = useState(String(student.enrollmentYear));
  const [dateOfBirth, setDateOfBirth] = useState(student.dateOfBirth ? student.dateOfBirth.slice(0, 10) : "");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const year = Number(enrollmentYear);
    const problems: FieldErrors = {};
    if (!fullName.trim()) problems.fullName = "Enter the student’s full name.";
    if (!programName.trim()) problems.programName = "Enter the programme.";
    if (!Number.isInteger(year) || year < 1900 || year > 2100) problems.enrollmentYear = "Enter the enrolment year as a four-digit year.";
    setFieldErrors(problems);
    setError("");
    const first = (["fullName", "programName", "enrollmentYear"] as const).find((name) => problems[name]);
    if (first) {
      document.getElementById(`edit-${first}`)?.focus();
      return;
    }

    setIsSaving(true);
    try {
      const saved = await updateInstitutionStudent(student.id, {
        fullName: fullName.trim(),
        programName: programName.trim(),
        enrollmentYear: year,
        dateOfBirth: dateOfBirth || null,
      });
      onSaved({ ...student, ...saved });
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Please try again.");
      setIsSaving(false);
    }
  }

  return (
    <Dialog
      description={`${student.fullName} · ${student.studentNumber}`}
      footer={(
        <>
          <Button disabled={isSaving} onClick={onClose}>Cancel</Button>
          <Button form={formId} loading={isSaving} loadingText="Saving…" type="submit" variant="primary">Save changes</Button>
        </>
      )}
      isBusy={isSaving}
      onClose={onClose}
      testId="student-edit-dialog"
      title="Edit student"
    >
      <form className="flex flex-col gap-4" id={formId} noValidate onSubmit={handleSubmit}>
        <Alert data-future-only-note="">{FUTURE_ONLY_NOTE}</Alert>
        {error && <Alert tone="danger"><strong className="font-semibold">The changes were not saved.</strong> {error}</Alert>}
        <Field error={fieldErrors.fullName} id="edit-fullName" label="Full name">
          {(control) => <Input {...control} autoComplete="off" onChange={(event) => setFullName(event.target.value)} value={fullName} />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field hint="It cannot be changed." id="edit-studentNumber" label="Student number">
            {(control) => <Input {...control} mono readOnly value={student.studentNumber} />}
          </Field>
          <Field id="edit-dateOfBirth" label="Date of birth" optional>
            {(control) => <Input {...control} onChange={(event) => setDateOfBirth(event.target.value)} type="date" value={dateOfBirth} />}
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field error={fieldErrors.programName} id="edit-programName" label="Programme">
            {(control) => <Input {...control} autoComplete="off" onChange={(event) => setProgramName(event.target.value)} value={programName} />}
          </Field>
          <Field error={fieldErrors.enrollmentYear} id="edit-enrollmentYear" label="Enrolment year">
            {(control) => <Input {...control} inputMode="numeric" onChange={(event) => setEnrollmentYear(event.target.value)} type="number" value={enrollmentYear} />}
          </Field>
        </div>
      </form>
    </Dialog>
  );
}
