"use client";

import { ScanLine } from "lucide-react";
import { QrScanButton } from "@/components/public/QrScanButton";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { certificateIdInput, useCertificateIdForm } from "@/lib/useCertificateIdForm";

/**
 * Enter another certificate ID or scan its QR code, on a result page that has no verdict to show. Calm, with one control
 * per line. `onSameUid` is called instead of navigating when the ID that is already on the page is submitted again.
 */
export function PublicVerifyForm({ initialUid, onSameUid }: { initialUid?: string; onSameUid?: () => void }) {
  const form = useCertificateIdForm({ initialUid, onSameUid });
  return (
    <form className="flex flex-col gap-3" noValidate onSubmit={form.onSubmit}>
      <Field error={form.error} id="public-certificate-uid" label="Certificate ID">
        {(control) => <Input {...control} {...certificateIdInput} className="min-h-12 text-body!" mono onChange={form.onChange} placeholder="3f2b8c1e-5a6d-4e7f-9a0b-1c2d3e4f5a6b" value={form.value} />}
      </Field>
      <Button size="lg" type="submit" variant="primary">Verify</Button>
      <QrScanButton className={buttonStyles({ size: "lg" })}><ScanLine aria-hidden="true" className="size-[18px]" />Scan the QR code</QrScanButton>
    </form>
  );
}
