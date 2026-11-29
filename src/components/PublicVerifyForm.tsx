"use client";

import { QrCode } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { QrScannerDialog } from "@/components/QrScannerDialog";
import { validateCertificateUid } from "@/lib/verification";

export function PublicVerifyForm() {
  const router = useRouter();
  const [certificateUid, setCertificateUid] = useState("");
  const [validationError, setValidationError] = useState("");
  const [isScanning, setIsScanning] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const uid = certificateUid.trim();
    const invalidReason = validateCertificateUid(uid);
    if (invalidReason) {
      setValidationError(invalidReason);
      return;
    }
    router.push(`/verify/${encodeURIComponent(uid)}`);
  }

  /** A scanned code opens this app's own verification page for that ID, recorded as a QR scan. */
  function handleScan(uid: string) {
    setIsScanning(false);
    router.push(`/verify/${encodeURIComponent(uid)}?m=qr`);
  }

  return (
    <>
      <form className="space-y-2" noValidate onSubmit={handleSubmit}>
        <label className="block text-sm font-medium text-slate-700" htmlFor="public-certificate-uid">Certificate ID</label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            aria-describedby={validationError ? "public-certificate-uid-error" : undefined}
            aria-invalid={validationError ? true : undefined}
            autoComplete="off"
            className={`min-w-0 flex-1 rounded-md border bg-white px-4 py-3 font-mono text-base text-slate-950 outline-none focus:ring-2 ${validationError ? "border-red-500 focus:border-red-600 focus:ring-red-100" : "border-slate-300 focus:border-teal-600 focus:ring-teal-100"}`}
            id="public-certificate-uid"
            onChange={(event) => { setCertificateUid(event.target.value); setValidationError(""); }}
            placeholder="e.g. 3f2b8c1e-5a6d-4e7f-9a0b-1c2d3e4f5a6b"
            spellCheck={false}
            value={certificateUid}
          />
          <button className="rounded-md bg-teal-700 px-6 py-3 text-sm font-semibold text-white hover:bg-teal-800" type="submit">Verify</button>
          <button
            className="inline-flex items-center justify-center gap-2 rounded-md border border-teal-700 px-5 py-3 text-sm font-semibold text-teal-800 hover:bg-teal-50"
            onClick={() => setIsScanning(true)}
            type="button"
          >
            <QrCode aria-hidden="true" className="h-4 w-4" />
            Scan QR code
          </button>
        </div>
        {validationError && <p className="text-sm text-red-700" id="public-certificate-uid-error" role="alert">{validationError}</p>}
      </form>
      {isScanning && <QrScannerDialog onClose={() => setIsScanning(false)} onScan={handleScan} />}
    </>
  );
}
