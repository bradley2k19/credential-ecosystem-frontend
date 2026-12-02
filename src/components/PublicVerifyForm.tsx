"use client";

import { clsx } from "clsx";
import { ScanLine } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { validateCertificateUid } from "@/lib/verification";

// Loaded when somebody scans, not with the page.
const QrScannerDialog = dynamic(() => import("@/components/QrScannerDialog").then((module) => module.QrScannerDialog), { ssr: false });

/** Enter a certificate ID or scan its QR code; both open the result page. No account is needed. */
export function PublicVerifyForm({ initialUid = "", onSameUid, stacked = false }: {
  initialUid?: string;
  /** Called instead of navigating when the ID that is already on the page is submitted again. */
  onSameUid?: () => void;
  /** One control per line, for narrow places. */
  stacked?: boolean;
}) {
  const router = useRouter();
  const [certificateUid, setCertificateUid] = useState(initialUid);
  const [validationError, setValidationError] = useState("");
  const [isScanning, setIsScanning] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const uid = certificateUid.trim();
    const invalidReason = validateCertificateUid(uid);
    if (invalidReason) {
      setValidationError(invalidReason);
      document.getElementById("public-certificate-uid")?.focus();
      return;
    }
    if (onSameUid && uid === initialUid) onSameUid();
    else router.push(`/verify/${encodeURIComponent(uid)}`);
  }

  /** A scanned code opens this app's own verification page for that ID, recorded as a QR scan. */
  function handleScan(uid: string) {
    setIsScanning(false);
    router.push(`/verify/${encodeURIComponent(uid)}?m=qr`);
  }

  return (
    <>
      <form className="flex flex-col gap-3" noValidate onSubmit={handleSubmit}>
        <Field error={validationError} hint={stacked ? undefined : "It is printed under the QR code on the certificate."} id="public-certificate-uid" label="Certificate ID">
          {(control) => (
            <Input
              {...control}
              autoComplete="off"
              className="min-h-12 text-body"
              mono
              onChange={(event) => { setCertificateUid(event.target.value); setValidationError(""); }}
              placeholder="3f2b8c1e-5a6d-4e7f-9a0b-1c2d3e4f5a6b"
              spellCheck={false}
              value={certificateUid}
            />
          )}
        </Field>
        <div className={clsx("flex flex-col gap-3", !stacked && "sm:flex-row")}>
          <Button className={clsx(!stacked && "sm:min-w-32")} size="lg" type="submit" variant="primary">Verify</Button>
          <Button icon={<ScanLine aria-hidden="true" className="size-[18px]" />} onClick={() => setIsScanning(true)} size="lg">Scan QR code</Button>
        </div>
      </form>
      {isScanning && <QrScannerDialog onClose={() => setIsScanning(false)} onScan={handleScan} />}
    </>
  );
}
