"use client";

import { Download } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import {
  downloadEmployerVerificationsCsv,
  getEmployerReportSummary,
  type EmployerReportResult,
  type EmployerReportSummary,
} from "@/lib/api";
import { localDateStamp, saveFile } from "@/lib/csv";
import { verificationResultClasses, verificationResultLabels } from "@/lib/verification";

const MAX_DAYS = 90;
const DEFAULT_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const resultOrder: EmployerReportResult[] = ["VALID", "REVOKED", "TAMPERED", "PENDING_CHAIN", "NOT_FOUND"];

interface Range {
  from: string;
  to: string;
}

function defaultRange(): Range {
  const today = new Date();
  return { from: localDateStamp(new Date(today.getTime() - (DEFAULT_DAYS - 1) * DAY_MS)), to: localDateStamp(today) };
}

/** Whole days from `from` to `to`, both included. */
function daysIn({ from, to }: Range) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS) + 1;
}

function rangeProblem(range: Range) {
  if (!range.from || !range.to) return "Choose both a start and an end date.";
  if (range.from > range.to) return "The start date must be on or before the end date.";
  if (daysIn(range) > MAX_DAYS) return `Choose a range of at most ${MAX_DAYS} days.`;
  return "";
}

const keyOf = (range: Range) => `${range.from}|${range.to}`;

function formatDay(day: string) {
  return new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
}

export function EmployerReports() {
  const [draft, setDraft] = useState<Range>(defaultRange);
  const [applied, setApplied] = useState<Range>(defaultRange);
  const [loaded, setLoaded] = useState<{ key: string; summary?: EmployerReportSummary; error?: string } | null>(null);
  const [draftError, setDraftError] = useState("");
  const [downloadResult, setDownloadResult] = useState<EmployerReportResult | "">("");
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  useEffect(() => {
    let active = true;
    const key = keyOf(applied);
    void getEmployerReportSummary(applied)
      .then((summary) => { if (active) setLoaded({ key, summary }); })
      .catch((requestError: unknown) => {
        if (active) setLoaded({ key, error: requestError instanceof Error ? requestError.message : "The report could not be loaded." });
      });
    return () => { active = false; };
  }, [applied]);

  const isLoading = loaded?.key !== keyOf(applied);
  const summary = isLoading ? null : loaded?.summary ?? null;
  const summaryError = isLoading ? "" : loaded?.error ?? "";

  function handleApply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problem = rangeProblem(draft);
    setDraftError(problem);
    if (!problem) setApplied({ ...draft });
  }

  async function handleDownload() {
    const problem = rangeProblem(draft);
    setDownloadError(problem);
    if (problem) return;
    setIsDownloading(true);
    try {
      const blob = await downloadEmployerVerificationsCsv({ ...draft, result: downloadResult });
      saveFile(blob, `verification-report-${localDateStamp()}.csv`);
    } catch (requestError) {
      setDownloadError(requestError instanceof Error ? requestError.message : "The report could not be downloaded.");
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <section>
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-700">Employer workspace</p>
        <h1 className="mt-2 text-3xl font-semibold text-slate-950">Reports</h1>
        <p className="mt-2 text-slate-600">How often your organisation verified certificates, and what it found. Only your own checks are included.</p>
      </div>

      <form className="mt-6 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end" noValidate onSubmit={handleApply}>
        <label className="block text-sm font-medium text-slate-700" htmlFor="report-from">
          From
          <input className="field" id="report-from" max={draft.to || undefined} onChange={(event) => setDraft((current) => ({ ...current, from: event.target.value }))} type="date" value={draft.from} />
        </label>
        <label className="block text-sm font-medium text-slate-700" htmlFor="report-to">
          To
          <input className="field" id="report-to" min={draft.from || undefined} onChange={(event) => setDraft((current) => ({ ...current, to: event.target.value }))} type="date" value={draft.to} />
        </label>
        <button className="rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800" type="submit">Show report</button>
      </form>
      <p className="mt-2 text-xs text-slate-500">Up to {MAX_DAYS} days. Days are counted in UTC.</p>
      {draftError && <p className="mt-3 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{draftError}</p>}

      {summaryError && <p className="mt-6 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{summaryError}</p>}
      {isLoading && <p className="mt-6 text-sm text-slate-600">Loading report...</p>}
      {summary && <ReportSummary summary={summary} />}

      <div className="mt-10 border-t border-slate-200 pt-6">
        <h2 className="text-lg font-semibold text-slate-950">Download verifications (CSV)</h2>
        <p className="mt-1 text-sm text-slate-600">One row per verification in the dates above, newest first. Up to 10,000 rows.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,16rem)_auto] sm:items-end">
          <label className="block text-sm font-medium text-slate-700" htmlFor="report-result">
            Result
            <select className="field" id="report-result" onChange={(event) => setDownloadResult(event.target.value as EmployerReportResult | "")} value={downloadResult}>
              <option value="">All results</option>
              {resultOrder.map((result) => <option key={result} value={result}>{verificationResultLabels[result]}</option>)}
            </select>
          </label>
          <button
            className="inline-flex items-center justify-center gap-2 rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isDownloading}
            onClick={() => void handleDownload()}
            type="button"
          >
            <Download aria-hidden="true" className="h-4 w-4" />
            {isDownloading ? "Preparing download..." : "Download CSV"}
          </button>
        </div>
        {downloadError && <p className="mt-4 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{downloadError}</p>}
      </div>
    </section>
  );
}

function ReportSummary({ summary }: { summary: EmployerReportSummary }) {
  const { totals, byResult, byMethod, topInstitutions, perDay, range } = summary;
  return (
    <div data-testid="employer-report-summary">
      <h2 className="mt-8 text-lg font-semibold text-slate-950">
        {formatDay(range.from)} to {formatDay(range.to)} <span className="text-sm font-normal text-slate-500">({range.days} {range.days === 1 ? "day" : "days"})</span>
      </h2>
      {totals.verifications === 0 ? (
        <p className="mt-3 rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-sm text-slate-600">
          No verifications in these dates. Verify a certificate, or choose other dates.
        </p>
      ) : (
        <>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryCard label="Verifications" value={totals.verifications} />
            <SummaryCard hint="Different certificate IDs checked" label="Certificates" value={totals.distinctCertificates} />
            <SummaryCard label="By QR code" value={byMethod.QR} />
            <SummaryCard label="By certificate ID" value={byMethod.MANUAL_ID} />
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <div className="rounded-md border border-slate-200 bg-white p-4">
              <p className="text-sm font-medium text-slate-600">By result</p>
              <ul className="mt-3 space-y-2 text-sm">
                {resultOrder.map((result) => (
                  <li className="flex items-center justify-between gap-3" key={result}>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${verificationResultClasses[result]}`}>{verificationResultLabels[result]}</span>
                    <span className="font-semibold text-slate-900">{byResult[result] ?? 0}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-md border border-slate-200 bg-white p-4 lg:col-span-2">
              <p className="text-sm font-medium text-slate-600">Top institutions</p>
              {topInstitutions.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">No verified certificates in these dates.</p>
              ) : (
                <ol className="mt-3 space-y-2 text-sm">
                  {topInstitutions.map((institution) => (
                    <li className="flex items-center justify-between gap-3" key={institution.name}>
                      <span className="min-w-0 truncate text-slate-900" title={institution.name}>{institution.name}</span>
                      <span className="shrink-0 text-slate-600">{institution.certificates} {institution.certificates === 1 ? "certificate" : "certificates"}</span>
                    </li>
                  ))}
                </ol>
              )}
              <p className="mt-3 text-xs text-slate-500">Valid, revoked and pending certificates you checked, by issuing institution.</p>
            </div>
          </div>
          <DailyChart perDay={perDay} />
        </>
      )}
    </div>
  );
}

/** One column per day, drawn with plain HTML. Hover shows the day's count; the table below has every value. */
function DailyChart({ perDay }: { perDay: EmployerReportSummary["perDay"] }) {
  const max = Math.max(...perDay.map((day) => day.count), 0);
  const busiest = perDay.reduce((best, day) => (day.count > best.count ? day : best), perDay[0]);
  const ticks = max > 0 ? [max, Math.round(max / 2)].filter((tick, index, all) => tick > 0 && all.indexOf(tick) === index) : [];
  return (
    <div className="mt-4 rounded-md border border-slate-200 bg-white p-4">
      <p className="text-sm font-medium text-slate-600">Verifications per day</p>
      <div className="mt-7 flex gap-2">
        <div aria-hidden="true" className="relative h-40 w-6 shrink-0 text-right text-[11px] text-slate-400">
          {ticks.map((tick) => (
            <span className="absolute right-0 -translate-y-1/2" key={tick} style={{ bottom: `${(tick / max) * 100}%` }}>{tick}</span>
          ))}
          <span className="absolute right-0 bottom-0 translate-y-1/2">0</span>
        </div>
        <div className="min-w-0 flex-1">
          <div
            aria-label={max > 0 ? `Verifications per day. The busiest day was ${formatDay(busiest.date)} with ${busiest.count}.` : "No verifications on any day."}
            className="relative flex h-40 items-end gap-[2px] border-b border-slate-300"
            data-testid="daily-chart"
            role="img"
          >
            {ticks.map((tick) => (
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 border-t border-dashed border-slate-100" key={tick} style={{ bottom: `${(tick / max) * 100}%` }} />
            ))}
            {perDay.map((day) => (
              <div className="group relative flex h-full min-w-0 flex-1 items-end justify-center" data-count={day.count} data-date={day.date} key={day.date}>
                <div
                  className="w-full max-w-6 rounded-t bg-teal-600 group-hover:bg-teal-700"
                  style={{ height: day.count > 0 ? `max(${(day.count / max) * 100}%, 3px)` : "0" }}
                />
                <span className="pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded bg-slate-900 px-2 py-1 text-xs text-white shadow group-hover:block">
                  {formatDay(day.date)}: {day.count}
                </span>
              </div>
            ))}
          </div>
          <div aria-hidden="true" className="mt-1 flex justify-between text-[11px] text-slate-500">
            <span>{formatDay(perDay[0].date)}</span>
            <span>{formatDay(perDay[perDay.length - 1].date)}</span>
          </div>
        </div>
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-teal-700 hover:text-teal-900">Show as a table</summary>
        <div className="mt-2 max-h-64 overflow-y-auto">
          <table className="w-full text-left">
            <thead className="text-xs uppercase tracking-wide text-slate-500">
              <tr><th className="py-1 pr-4" scope="col">Day</th><th className="py-1" scope="col">Verifications</th></tr>
            </thead>
            <tbody>
              {perDay.map((day) => (
                <tr className="border-t border-slate-100" key={day.date}><td className="py-1 pr-4">{formatDay(day.date)}</td><td className="py-1">{day.count}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

function SummaryCard({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="rounded-md border border-slate-200 bg-white p-4">
      <p className="text-sm font-medium text-slate-600">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-slate-950">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
