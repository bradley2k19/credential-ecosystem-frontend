"use client";

import { useRouter } from "next/navigation";
import { lazy, Suspense, useState, type ReactNode } from "react";
import { scannedResultPath } from "@/lib/verification";

// Loaded when somebody scans, not with the page.
const QrScannerDialog = lazy(() => import("@/components/QrScannerDialog").then((module) => ({ default: module.QrScannerDialog })));

/**
 * A button that opens the scanner, and then the public result page of the scanned certificate, or `onScan` with its ID. It
 * is a plain button with the look of `buttonStyles()`, so that a server page can use it without shipping `Button` and its
 * icons.
 */
export function QrScanButton({ className, disabled, onScan, children }: { className: string; disabled?: boolean; onScan?: (certificateUid: string) => void; children: ReactNode }) {
  const router = useRouter();
  const [isScanning, setIsScanning] = useState(false);
  return (
    <>
      <button className={className} disabled={disabled} onClick={() => setIsScanning(true)} type="button">{children}</button>
      {isScanning && (
        <Suspense>
          <QrScannerDialog
            onClose={() => setIsScanning(false)}
            onScan={(uid) => {
              setIsScanning(false);
              if (onScan) onScan(uid);
              else router.push(scannedResultPath(uid));
            }}
          />
        </Suspense>
      )}
    </>
  );
}
