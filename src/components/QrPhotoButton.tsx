"use client";

import { clsx } from "clsx";
import { useState, type ChangeEvent, type ReactNode } from "react";

/** Reads a certificate's QR code from a photo, on this device: the photo is never uploaded. `className` is its button look. */
export function QrPhotoButton({ className, disabled = false, onScan, onProblem, children }: {
  className: string;
  disabled?: boolean;
  onScan: (certificateUid: string) => void;
  /** Why there is no ID in the photo; empty when another one is being read. */
  onProblem: (problem: string) => void;
  children: ReactNode;
}) {
  const [isReading, setIsReading] = useState(false);

  async function handlePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Allows choosing the same photo again.
    event.target.value = "";
    if (!file) return;
    onProblem("");
    setIsReading(true);
    try {
      const { readCertificatePhoto } = await import("@/lib/qrScanner");
      const { certificateUid, refusal } = await readCertificatePhoto(file);
      if (certificateUid) onScan(certificateUid);
      else onProblem(refusal ?? "");
    } catch {
      onProblem("The photo reader couldn't be loaded. Check your connection and try again.");
    } finally {
      setIsReading(false);
    }
  }

  // `relative` holds the hidden input in place; without it the input can stretch the page sideways.
  return (
    <label className={clsx(className, "relative cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2", (isReading || disabled) && "pointer-events-none opacity-60")}>
      {isReading ? "Reading the photo…" : children}
      <input accept="image/*" className="sr-only" disabled={isReading || disabled} onChange={handlePhoto} type="file" />
    </label>
  );
}
