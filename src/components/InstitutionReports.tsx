"use client";

import { clsx } from "clsx";
import { Download } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Block, BlockHeader, Figure, Figures } from "@/components/ui/Block";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Accent, PageHeader } from "@/components/ui/PageHeader";
import { Select } from "@/components/ui/Select";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { VerdictPill } from "@/components/VerdictPill";
import { downloadInstitutionCertificatesCsv, getInstitutionReportSummary, type CertificateExportFilters, type InstitutionReportSummary } from "@/lib/api";
import { localDateStamp, saveFile } from "@/lib/csv";
import { formatNumber } from "@/lib/format";

const resultOrder = ["VALID", "REVOKED", "TAMPERED", "PENDING_CHAIN"] as const;
const resultBars = { VALID: "bg-success-600", REVOKED: "bg-danger-600", TAMPERED: "bg-danger-900", PENDING_CHAIN: "bg-warning-600" };

/** A share of a total, never rounded up to 100%. */
const share = (part: number, total: number) => (total > 0 ? `${Math.floor((part / total) * 100)}% of issued` : "none issued yet");

export function InstitutionReports() {
  const [summary, setSummary] = useState<InstitutionReportSummary | null>(null);
  const [summaryError, setSummaryError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [exportFilters, setExportFilters] = useState<CertificateExportFilters>({ status: "", from: "", to: "" });
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  useEffect(() => {
    let active = true;
    void getInstitutionReportSummary()
      .then((response) => { if (active) setSummary(response); })
      .catch((requestError: unknown) => {
        if (active) setSummaryError(requestError instanceof Error ? requestError.message : "The summary could not be loaded.");
      });
    return () => { active = false; };
  }, [attempt]);

  async function handleDownload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsDownloading(true);
    setDownloadError("");
    try {
      saveFile(await downloadInstitutionCertificatesCsv(exportFilters), `certificates-${localDateStamp()}.csv`);
    } catch (requestError) {
      setDownloadError(requestError instanceof Error ? requestError.message : "The export could not be downloaded.");
    } finally {
      setIsDownloading(false);
    }
  }

  const loading = !summary;
  const certificates = summary?.certificates;
  const verifications = summary?.verifications;
  const total = certificates?.total ?? 0;
  const needingAttention = certificates?.issueMissingOrFailed ?? 0;
  return (
    <div className="flex flex-col gap-9">
      <PageHeader description="How many certificates you have issued, and how often they are checked." lines={["Your certificates,", <Accent key="accent">in numbers.</Accent>]} />

      {summaryError && !summary ? (
        <ErrorState onRetry={() => { setSummaryError(""); setAttempt((current) => current + 1); }} title="The summary could not be loaded">{summaryError}</ErrorState>
      ) : (
        <>
          {loading && <p className="sr-only" role="status">Loading the summary</p>}
          <section aria-label="Certificates" className="flex flex-col gap-9">
            <Figures>
              <Figure hint="since you joined" label="Certificates issued" loading={loading} value={total} />
              <Figure hint={share(certificates?.active ?? 0, total)} label="Active" loading={loading} value={certificates?.active ?? 0} />
              <Figure hint={share(certificates?.revoked ?? 0, total)} label="Revoked" loading={loading} value={certificates?.revoked ?? 0} />
            </Figures>
            <Figures>
              <Figure hint={share(certificates?.issueConfirmed ?? 0, total)} label="Confirmed on-chain" loading={loading} value={certificates?.issueConfirmed ?? 0} />
              <Figure hint="waiting for the network" label="Pending on-chain" loading={loading} value={certificates?.issuePending ?? 0} />
              <Figure
                hint={needingAttention > 0 ? <Link className="text-link rounded-sm font-semibold" href="/institution/certificates">Retry the on-chain step</Link> : "nothing to do"}
                label="Needing attention"
                loading={loading}
                tone={needingAttention > 0 ? "danger" : "default"}
                value={needingAttention}
              />
            </Figures>
          </section>
          <div className="grid items-start gap-x-14 gap-y-9 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <Figures aria-label="Verifications" className="lg:grid-flow-row! lg:grid-cols-2!" role="group">
              <Figure hint="since you joined" label="Verifications" loading={loading} value={verifications?.total ?? 0} />
              <Figure hint="of your certificates" label="Last 30 days" loading={loading} value={verifications?.last30Days ?? 0} />
            </Figures>
            <Block>
              <BlockHeader title="Results of all verifications" />
              {verifications ? (
                <ul className="border-b border-line text-[15px]/[22px]">
                  {resultOrder.map((result) => {
                    const count = verifications.byResult[result] ?? 0;
                    return (
                      <li className="grid grid-cols-[8.5rem_minmax(0,1fr)_4rem] items-center gap-3 border-t border-line py-3" key={result}>
                        <span><VerdictPill audience="institution" result={result} /></span>
                        <span aria-hidden="true" className="h-2 overflow-hidden bg-paper-2"><span className={clsx("block h-full", resultBars[result], count > 0 && "min-w-1")} style={{ width: `${verifications.total > 0 ? (count / verifications.total) * 100 : 0}%` }} /></span>
                        <span className="text-right font-semibold tabular-nums">{formatNumber(count)}</span>
                      </li>
                    );
                  })}
                </ul>
              ) : <Skeleton className="h-44 w-full" />}
            </Block>
          </div>
        </>
      )}

      <Block>
        <BlockHeader description="Every certificate you issued, optionally by status and issue date. Up to 10,000 rows." title="Download certificates (CSV)" />
        <form className="flex flex-col gap-4" onSubmit={handleDownload}>
          <div className="flex flex-wrap items-end gap-3">
            <Field className="max-md:w-full md:w-48" id="export-status" label="Status">
              {(control) => (
                <Select {...control} onChange={(event) => setExportFilters((current) => ({ ...current, status: event.target.value as CertificateExportFilters["status"] }))} value={exportFilters.status}>
                  <option value="">All statuses</option>
                  <option value="ACTIVE">Active</option>
                  <option value="REVOKED">Revoked</option>
                </Select>
              )}
            </Field>
            <Field className="max-md:flex-1" id="export-from" label="Issued from">{(control) => <Input {...control} max={exportFilters.to || undefined} onChange={(event) => setExportFilters((current) => ({ ...current, from: event.target.value }))} type="date" value={exportFilters.from} />}</Field>
            <Field className="max-md:flex-1" id="export-to" label="Issued to">{(control) => <Input {...control} min={exportFilters.from || undefined} onChange={(event) => setExportFilters((current) => ({ ...current, to: event.target.value }))} type="date" value={exportFilters.to} />}</Field>
            <Button className="max-md:w-full" icon={<Download aria-hidden="true" className="size-[18px]" />} loading={isDownloading} loadingText="Preparing download…" type="submit" variant="primary">Download CSV</Button>
          </div>
          {downloadError && <Alert tone="danger">{downloadError}</Alert>}
        </form>
      </Block>
    </div>
  );
}
