"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { exportCertificatePdf, exportFailureDetails, type CertificateExportResult, type ExportFailureDetails } from "@/lib/certificatePdf";

/** Runs a certificate PDF export (one at a time per button) and keeps its outcome for display. */
export function useCertificateExport() {
  const [isExporting, setIsExporting] = useState(false);
  const [result, setResult] = useState<CertificateExportResult | null>(null);
  const [failure, setFailure] = useState<ExportFailureDetails | null>(null);

  async function runExport(options: Parameters<typeof exportCertificatePdf>[0]) {
    if (isExporting) return;
    setIsExporting(true);
    setResult(null);
    setFailure(null);
    try {
      setResult(await exportCertificatePdf(options));
    } catch (error) {
      setFailure(exportFailureDetails(error));
    } finally {
      setIsExporting(false);
    }
  }

  return { isExporting, result, failure, runExport };
}

/**
 * The outcome of an export: an optional success line, a warning when images had to be left out, or the failure
 * message with a collapsible line of technical details (the step that failed and the underlying error).
 */
export function CertificateExportFeedback({ result, failure, showSize = false }: {
  result: CertificateExportResult | null;
  failure: ExportFailureDetails | null;
  showSize?: boolean;
}) {
  if (!result && !failure) return null;
  return (
    <div className="flex flex-col gap-2">
      {result && showSize && <Alert tone="success">PDF downloaded ({(result.sizeBytes / 1024 / 1024).toFixed(1)} MB).</Alert>}
      {result?.warning && <Alert live="status" tone="warning">{result.warning}</Alert>}
      {failure && (
        <Alert tone="danger">
          <p>The PDF could not be generated. Please try again.</p>
          <details className="mt-1 text-code">
            <summary className="cursor-pointer rounded-sm font-semibold">Technical details</summary>
            <p className="mt-1 font-mono wrap-anywhere">Failed while {failure.stepDescription}: {failure.detail}</p>
          </details>
        </Alert>
      )}
    </div>
  );
}
