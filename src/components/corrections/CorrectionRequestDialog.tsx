"use client";

import { useId, useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field } from "@/components/ui/Field";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { CORRECTION_DETAILS_MAX, CORRECTION_DETAILS_MIN, requestCertificateCorrection, type CorrectionRequest } from "@/lib/api";

interface CorrectableCertificate {
  id: string;
  certificateType: string;
  programName: string;
}

/** Asks the institution to correct a certificate, in the student's own words. With several certificates, one is chosen first. */
export function CorrectionRequestDialog({ certificates, onClose, onCreated }: {
  certificates: CorrectableCertificate[];
  onClose: () => void;
  onCreated: (request: CorrectionRequest) => void;
}) {
  const formId = useId();
  const [certificateId, setCertificateId] = useState(certificates[0].id);
  const [details, setDetails] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const length = details.trim().length;
  const tooShort = length < CORRECTION_DETAILS_MIN;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (tooShort) {
      setError(`Describe the correction in at least ${CORRECTION_DETAILS_MIN} characters.`);
      return;
    }
    setIsSubmitting(true);
    setError("");
    try {
      onCreated(await requestCertificateCorrection(certificateId, details.trim()));
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Your request could not be sent.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog
      description={certificates.length === 1 ? `For ${certificates[0].certificateType}, ${certificates[0].programName}` : undefined}
      footer={(
        <>
          <Button disabled={isSubmitting} onClick={onClose}>Cancel</Button>
          <Button disabled={tooShort} form={formId} loading={isSubmitting} loadingText="Sending…" type="submit" variant="primary">Send request</Button>
        </>
      )}
      isBusy={isSubmitting}
      onClose={onClose}
      testId="correction-request-dialog"
      title="Request a correction"
    >
      <form className="flex flex-col gap-4" id={formId} noValidate onSubmit={handleSubmit}>
        <p className="text-body-sm text-neutral-700">Your institution reviews the request. If it agrees, it issues a corrected certificate and revokes this one. This certificate does not change in the meantime.</p>
        {certificates.length > 1 && (
          <Field label="Certificate">
            {(control) => (
              <Select {...control} disabled={isSubmitting} onChange={(event) => setCertificateId(event.target.value)} value={certificateId}>
                {certificates.map((certificate) => <option key={certificate.id} value={certificate.id}>{certificate.certificateType}, {certificate.programName}</option>)}
              </Select>
            )}
          </Field>
        )}
        <Field
          hint={(
            <span className="flex flex-wrap justify-between gap-x-4 gap-y-1">
              <span>Describe what is wrong and what it should say.</span>
              <span className="tabular-nums" data-character-count="">{length} / {CORRECTION_DETAILS_MAX}{tooShort ? ` (at least ${CORRECTION_DETAILS_MIN})` : ""}</span>
            </span>
          )}
          label="What needs correcting"
        >
          {(control) => <Textarea {...control} className="min-h-32! max-md:min-h-32!" disabled={isSubmitting} maxLength={CORRECTION_DETAILS_MAX} onChange={(event) => { setDetails(event.target.value); setError(""); }} value={details} />}
        </Field>
        {error && <Alert tone="danger">{error}</Alert>}
      </form>
    </Dialog>
  );
}
