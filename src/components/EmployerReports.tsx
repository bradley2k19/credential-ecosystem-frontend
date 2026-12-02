"use client";

import { clsx } from "clsx";
import { Download } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Card, CardHeader, PageHeader, StatCard } from "@/components/ui/Card";
import { Field, Input } from "@/components/ui/Field";
import { Select } from "@/components/ui/Select";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { VerdictPill, verdictLabels } from "@/components/VerdictPill";
import {
  downloadEmployerVerificationsCsv,
  getEmployerReportSummary,
  type EmployerReportResult,
  type EmployerReportSummary,
} from "@/lib/api";
import { localDateStamp, saveFile } from "@/lib/csv";
import { formatCount, formatDate, formatDayMonth, formatNumber } from "@/lib/format";
import { verdictOf } from "@/lib/verification";

const MAX_DAYS = 90;
const DEFAULT_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const presets = [7, DEFAULT_DAYS, MAX_DAYS];
const resultOrder: EmployerReportResult[] = ["VALID", "REVOKED", "TAMPERED", "PENDING_CHAIN", "NOT_FOUND"];
const resultBars: Record<EmployerReportResult, string> = { VALID: "bg-success-600", REVOKED: "bg-danger-600", TAMPERED: "bg-danger-900", PENDING_CHAIN: "bg-warning-600", NOT_FOUND: "bg-neutral-500" };

interface Range {
  from: string;
  to: string;
}

function lastDays(days: number): Range {
  const today = new Date();
  return { from: localDateStamp(new Date(today.getTime() - (days - 1) * DAY_MS)), to: localDateStamp(today) };
}
const defaultRange = () => lastDays(DEFAULT_DAYS);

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

  function applyPreset(days: number) {
    const range = lastDays(days);
    setDraft(range);
    setDraftError("");
    setApplied(range);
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
    <div className="flex flex-col gap-6">
      <PageHeader description="How often your organisation checked certificates, and what it found. Only your own checks are included." title="Reports" />

      <Card as="div" className="flex flex-col gap-3 p-4">
        <form className="flex flex-wrap items-end gap-x-5 gap-y-4" noValidate onSubmit={handleApply}>
          <div aria-label="Period" className="flex flex-wrap gap-2 md:pb-0.5" role="group">
            {presets.map((days) => {
              const isCurrent = keyOf(applied) === keyOf(lastDays(days));
              return (
                <button
                  aria-pressed={isCurrent}
                  className={clsx("min-h-9 rounded-full border px-3.5 text-body-sm max-md:min-h-11", isCurrent ? "border-brand-900 bg-brand-900 font-semibold text-white" : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50")}
                  key={days}
                  onClick={() => applyPreset(days)}
                  type="button"
                >
                  Last {days} days
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-end gap-3 max-md:w-full md:ml-auto">
            <Field className="max-md:flex-1" label="From">{(control) => <Input {...control} max={draft.to || undefined} onChange={(event) => setDraft((current) => ({ ...current, from: event.target.value }))} type="date" value={draft.from} />}</Field>
            <Field className="max-md:flex-1" label="To">{(control) => <Input {...control} min={draft.from || undefined} onChange={(event) => setDraft((current) => ({ ...current, to: event.target.value }))} type="date" value={draft.to} />}</Field>
            <Button className="max-md:w-full" type="submit">Show report</Button>
          </div>
        </form>
        <p className="text-code text-neutral-600">Up to {MAX_DAYS} days. Days are counted in UTC, which is four hours behind Mauritius.</p>
        {draftError && <Alert tone="danger">{draftError}</Alert>}
      </Card>

      {summaryError && <ErrorState onRetry={() => { setLoaded(null); setApplied({ ...applied }); }} title="The report could not be loaded">{summaryError}</ErrorState>}
      {isLoading && (
        <div aria-busy="true" className="flex flex-col gap-5">
          <p className="sr-only" role="status">Loading the report</p>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{["Checks", "Valid", "Problems found", "Not found"].map((label) => <StatCard key={label} label={label} loading value="" />)}</div>
          <Card as="div" className="p-6"><Skeleton className="h-48 w-full" /></Card>
        </div>
      )}
      {summary && <ReportSummary summary={summary} />}

      <Card>
        <CardHeader description="One row per check in the dates above, newest first. Up to 10,000 rows." title="Download your checks (CSV)" />
        <div className="flex flex-col gap-4 px-6 pt-1 pb-5 max-md:px-4">
          <div className="flex flex-wrap items-end gap-3">
            <Field className="max-md:w-full md:w-56" label="Result">
              {(control) => (
                <Select {...control} onChange={(event) => setDownloadResult(event.target.value as EmployerReportResult | "")} value={downloadResult}>
                  <option value="">All results</option>
                  {resultOrder.map((result) => <option key={result} value={result}>{verdictLabels[verdictOf(result)!]}</option>)}
                </Select>
              )}
            </Field>
            <Button className="max-md:w-full" icon={<Download aria-hidden="true" className="size-[18px]" />} loading={isDownloading} loadingText="Preparing download…" onClick={() => void handleDownload()} variant="primary">Download CSV</Button>
          </div>
          {downloadError && <Alert tone="danger">{downloadError}</Alert>}
        </div>
      </Card>
    </div>
  );
}

function ReportSummary({ summary }: { summary: EmployerReportSummary }) {
  const { totals, byResult, byMethod, topInstitutions, perDay, range } = summary;
  const title = <h2 className="font-serif text-h2">{formatDate(range.from)} to {formatDate(range.to)} <span className="font-sans text-body-sm font-normal text-neutral-600">({formatCount(range.days, "day")})</span></h2>;
  if (totals.verifications === 0) {
    return (
      <div className="flex flex-col gap-4" data-testid="employer-report-summary">
        {title}
        <Card as="div"><EmptyState action={<ButtonLink href="/employer/dashboard">Verify a certificate</ButtonLink>} drawing="scan" title="No verifications in these dates.">Choose other dates, or check a certificate.</EmptyState></Card>
      </div>
    );
  }
  const problems = byResult.REVOKED + byResult.TAMPERED;
  return (
    <div className="flex flex-col gap-5" data-testid="employer-report-summary">
      {title}
      <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        <StatCard hint={formatCount(totals.distinctCertificates, "different certificate")} label="Checks" value={formatNumber(totals.verifications)} />
        <StatCard hint={`${Math.round((byResult.VALID / totals.verifications) * 100)}% of checks`} label="Valid" value={formatNumber(byResult.VALID)} />
        <StatCard hint={`${formatNumber(byResult.REVOKED)} revoked · ${formatNumber(byResult.TAMPERED)} tampered`} label="Problems found" tone={problems > 0 ? "danger" : "default"} value={formatNumber(problems)} />
        <StatCard hint="Often a typing mistake" label="Not found" value={formatNumber(byResult.NOT_FOUND)} />
      </div>
      <DailyChart perDay={perDay} />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,6fr)]">
        <Card>
          <CardHeader title="Results" />
          <ul className="flex flex-col gap-3 px-6 pb-5 text-body-sm max-md:px-4">
            {resultOrder.map((result) => (
              <li className="grid grid-cols-[9.5rem_minmax(0,1fr)_3rem] items-center gap-3" key={result}>
                <span><VerdictPill result={result} /></span>
                <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-neutral-50"><span className={clsx("block h-full rounded-full", resultBars[result], byResult[result] > 0 && "min-w-1")} style={{ width: `${((byResult[result] ?? 0) / totals.verifications) * 100}%` }} /></span>
                <span className="text-right font-semibold tabular-nums">{formatNumber(byResult[result] ?? 0)}</span>
              </li>
            ))}
          </ul>
          <dl className="grid grid-cols-2 gap-4 border-t border-neutral-100 px-6 py-4 text-body-sm max-md:px-4">
            <div><dt className="text-code text-neutral-600">By QR code</dt><dd className="font-semibold tabular-nums">{formatNumber(byMethod.QR)}</dd></div>
            <div><dt className="text-code text-neutral-600">By certificate ID</dt><dd className="font-semibold tabular-nums">{formatNumber(byMethod.MANUAL_ID)}</dd></div>
          </dl>
        </Card>
        <Card>
          <CardHeader description="Valid, revoked and not yet confirmed certificates you checked, by issuing institution." title="Top institutions" />
          <div className="px-6 pb-5 max-md:px-4">
            {topInstitutions.length === 0 ? (
              <p className="text-body-sm text-neutral-600">No certificate with details in these dates.</p>
            ) : (
              <ol className="divide-y divide-neutral-50 text-body-sm">
                {topInstitutions.map((institution, index) => (
                  <li className="flex items-baseline gap-3 py-2.5" key={institution.name}>
                    <span aria-hidden="true" className="w-4 text-code text-neutral-600">{index + 1}</span>
                    <span className="min-w-0 flex-1 wrap-anywhere">{institution.name}</span>
                    <span className="shrink-0 text-neutral-600">{formatCount(institution.certificates, "certificate")}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

/** One column per day, drawn with plain HTML. Hover shows the day's count; the table below has every value. */
function DailyChart({ perDay }: { perDay: EmployerReportSummary["perDay"] }) {
  const max = Math.max(...perDay.map((day) => day.count), 0);
  const busiest = perDay.reduce((best, day) => (day.count > best.count ? day : best), perDay[0]);
  const ticks = max > 0 ? [max, Math.round(max / 2)].filter((tick, index, all) => tick > 0 && all.indexOf(tick) === index) : [];
  return (
    <Card>
      <CardHeader title="Checks per day" />
      <div className="px-6 pb-5 max-md:px-4">
        <div className="mt-6 flex gap-2">
          <div aria-hidden="true" className="relative h-44 w-7 shrink-0 text-right text-caption text-neutral-600 tabular-nums">
            {ticks.map((tick) => (
              <span className="absolute right-0 -translate-y-1/2" key={tick} style={{ bottom: `calc(${(tick / max) * 100}% - 1rem)` }}>{tick}</span>
            ))}
            <span className="absolute right-0 bottom-0 translate-y-1/2">0</span>
          </div>
          <div className="min-w-0 flex-1">
            <div
              aria-label={max > 0 ? `Checks per day. The busiest day was ${formatDayMonth(busiest.date)} with ${busiest.count}.` : "No checks on any day."}
              className="relative flex h-44 items-end gap-[2px] border-b border-neutral-300"
              data-testid="daily-chart"
              role="img"
            >
              {ticks.map((tick) => (
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 border-t border-dashed border-neutral-100" key={tick} style={{ bottom: `${(tick / max) * 100}%` }} />
              ))}
              {perDay.map((day) => (
                <div className="group relative flex h-full min-w-0 flex-1 items-end justify-center" data-count={day.count} data-date={day.date} key={day.date}>
                  <div className="w-full max-w-7 rounded-t-[3px] bg-brand-700 group-hover:bg-brand-500" style={{ height: day.count > 0 ? `max(${(day.count / max) * 100}%, 3px)` : "0" }} />
                  <span className="pointer-events-none absolute bottom-full z-(--z-tooltip) mb-1 hidden rounded-sm bg-neutral-900 px-2 py-1 text-caption whitespace-nowrap text-white group-hover:block">
                    {formatDayMonth(day.date)}: {day.count}
                  </span>
                </div>
              ))}
            </div>
            <div aria-hidden="true" className="mt-1.5 flex justify-between text-caption text-neutral-600">
              <span>{formatDayMonth(perDay[0].date)}</span>
              <span>{formatDayMonth(perDay[perDay.length - 1].date)}</span>
            </div>
          </div>
        </div>
        <details className="mt-3 text-body-sm">
          <summary className="w-fit cursor-pointer rounded-sm font-semibold text-brand-700 max-md:py-2.5">Show as a table</summary>
          <div className="relative mt-2 max-h-64 overflow-y-auto rounded-md border border-neutral-100" tabIndex={0} role="region" aria-label="Checks per day, as a table">
            <table className="w-full text-left">
              <thead className="bg-neutral-25 text-caption text-neutral-600">
                <tr><th className="px-3 py-2 font-semibold" scope="col">Day</th><th className="px-3 py-2 text-right font-semibold" scope="col">Checks</th></tr>
              </thead>
              <tbody>
                {perDay.map((day) => (
                  <tr className="border-t border-neutral-50" key={day.date}><td className="px-3 py-1.5">{formatDate(day.date)}</td><td className="px-3 py-1.5 text-right tabular-nums">{day.count}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </div>
    </Card>
  );
}
