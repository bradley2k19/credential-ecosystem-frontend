"use client";

import { clsx } from "clsx";
import { ArrowRight, Image as ImageIcon, ScanLine } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type ReactNode } from "react";
import { QrScanButton } from "@/components/public/QrScanButton";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { certificateIdInput, useCertificateIdForm } from "@/lib/useCertificateIdForm";
import { scannedResultPath } from "@/lib/verification";

function Divider({ className, children }: { className?: string; children: ReactNode }) {
  return <p className={clsx("flex items-center gap-3.5 text-body-sm text-neutral-600 before:h-px before:flex-1 before:bg-neutral-100 after:h-px after:flex-1 after:bg-neutral-100", className)}>{children}</p>;
}

/**
 * The three ways into a check on /verify: the ID, the camera, and a photo. On phones the camera comes first, and the photo
 * is inside the scanner.
 */
export function VerifyEntryForm() {
  const router = useRouter();
  const form = useCertificateIdForm();
  const [photoProblem, setPhotoProblem] = useState("");
  const [isReadingPhoto, setIsReadingPhoto] = useState(false);

  async function handlePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Allows choosing the same photo again.
    event.target.value = "";
    if (!file) return;
    setPhotoProblem("");
    setIsReadingPhoto(true);
    try {
      // Read on this device; the photo is never uploaded.
      const { readCertificatePhoto } = await import("@/lib/qrScanner");
      const { certificateUid, refusal } = await readCertificatePhoto(file);
      if (certificateUid) router.push(scannedResultPath(certificateUid));
      else setPhotoProblem(refusal ?? "");
    } catch {
      setPhotoProblem("The photo reader couldn't be loaded. Check your connection and try again.");
    } finally {
      setIsReadingPhoto(false);
    }
  }

  return (
    <form className="flex flex-col gap-4 rounded-xl border-t-4 border-brass bg-white p-5 shadow-md md:gap-5 md:p-8" noValidate onSubmit={form.onSubmit}>
      <div className="flex flex-col gap-4 md:hidden">
        <QrScanButton className={buttonStyles({ size: "xl", variant: "navy" })}><ScanLine aria-hidden="true" className="size-5" />Scan the QR code</QrScanButton>
        <Divider>or type the ID</Divider>
      </div>

      <Field error={form.error} id="public-certificate-uid" label={<span className="text-body">Certificate ID</span>}>
        {(control) => (
          <div className="flex flex-col gap-3 md:flex-row md:gap-2.5">
            <Input {...control} {...certificateIdInput} className="min-h-14! border-2! px-3.5 text-[17px]! md:flex-1 lg:text-[19px]!" mono onChange={form.onChange} placeholder="3f2b8c1e-5a6d-4e7f-9a0b-1c2d3e4f5a6b" value={form.value} />
            {/* On phones the scanner above is the main action, so this one is quieter there. */}
            <Button className="max-md:border-neutral-200! max-md:bg-white! max-md:text-neutral-900!" size="xl" type="submit" variant="navy">Verify<ArrowRight aria-hidden="true" className="size-5 max-md:hidden" /></Button>
          </div>
        )}
      </Field>

      <div className="flex flex-col gap-5 max-md:hidden">
        <Divider>or</Divider>
        <div className="grid grid-cols-2 gap-3">
          <QrScanButton className={buttonStyles({ size: "xl" })}><ScanLine aria-hidden="true" className="size-5" />Scan the QR code</QrScanButton>
          <label className={clsx(buttonStyles({ size: "xl" }), "relative cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2", isReadingPhoto && "pointer-events-none opacity-60")}>
            <ImageIcon aria-hidden="true" className="size-5" />
            {isReadingPhoto ? "Reading the photo…" : "Upload a photo of it"}
            <input accept="image/*" className="sr-only" disabled={isReadingPhoto} onChange={handlePhoto} type="file" />
          </label>
        </div>
        {photoProblem && <p className="rounded-lg border border-warning-100 bg-warning-50 px-3.5 py-3 text-body-sm text-warning-900" role="alert">{photoProblem}</p>}
      </div>
    </form>
  );
}
