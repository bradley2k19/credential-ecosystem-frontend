"use client";

import { Download, FileUp, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Modal } from "@/components/Modal";
import { VerificationRequestError, VerificationResult } from "@/components/VerificationResult";
import {
  ApiError,
  BATCH_SIZE,
  verifyCertificate,
  verifyCertificatesBatch,
  type BatchVerificationItem,
  type BatchVerificationResult,
  type CertificateVerificationResult,
} from "@/lib/api";
import { BULK_MAX_IDS, chunk, parseCertificateIds, shortenId } from "@/lib/bulkIds";
import { localDateStamp, saveFile, toCsv } from "@/lib/csv";
import { formatCertificateDate, verificationResultClasses } from "@/lib/verification";

type RowResult = BatchVerificationResult | "unchecked";
type Filter = "all" | RowResult;

interface Group {
  ids: string[];
  status: "waiting" | "running" | "done" | "failed";
  error?: string;
}

const MAX_FILE_BYTES = 1024 * 1024;

// The same colours as the full verification result and the history badges.
const resultDisplay: Record<RowResult, { label: string; badge: string }> = {
  valid: { label: "Valid", badge: verificationResultClasses.VALID },
  revoked: { label: "Revoked", badge: verificationResultClasses.REVOKED },
  tampered: { label: "Tampered", badge: verificationResultClasses.TAMPERED },
  "pending-chain": { label: "Pending chain", badge: verificationResultClasses.PENDING_CHAIN },
  not_found: { label: "Not found", badge: verificationResultClasses.NOT_FOUND },
  invalid_format: { label: "Invalid ID", badge: "bg-zinc-100 text-zinc-700 ring-1 ring-inset ring-zinc-300" },
  unchecked: { label: "Not checked", badge: "bg-white text-slate-500 ring-1 ring-inset ring-slate-300" },
};
const resultOrder: RowResult[] = ["valid", "revoked", "tampered", "pending-chain", "not_found", "invalid_format", "unchecked"];

type GroupOutcome = { unresolved: string[]; error?: string; rateLimitMessage?: string };

/** The full verification of one row, shown in a dialog over the results. */
type Detail =
  | { uid: string; state: "loading" }
  | { uid: string; state: "done"; result: CertificateVerificationResult }
  | { uid: string; state: "error"; message: string; rateLimited: boolean };

export function EmployerBulkVerify() {
  const [input, setInput] = useState("");
  const [fileNotice, setFileNotice] = useState<{ text: string; isError: boolean } | null>(null);
  const [runIds, setRunIds] = useState<string[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [results, setResults] = useState<Record<string, BatchVerificationItem>>({});
  const [isRunning, setIsRunning] = useState(false);
  const [rateLimitMessage, setRateLimitMessage] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [detail, setDetail] = useState<Detail | null>(null);
  // The run reads and writes these between requests; the state above mirrors them for rendering.
  const resultsRef = useRef<Record<string, BatchVerificationItem>>({});
  const groupsRef = useRef<Group[]>([]);
  const activeRef = useRef(true);
  // Only the latest full verification may fill the dialog (a closed or replaced one is ignored).
  const detailRequestRef = useRef(0);

  useEffect(() => {
    activeRef.current = true;
    return () => { activeRef.current = false; };
  }, []);

  const parsed = parseCertificateIds(input);
  const tooMany = parsed.ids.length > BULK_MAX_IDS;

  function saveResults(items: BatchVerificationItem[]) {
    resultsRef.current = { ...resultsRef.current, ...Object.fromEntries(items.map((item) => [item.certificateUid, item])) };
    if (activeRef.current) setResults(resultsRef.current);
  }

  function saveGroup(index: number, patch: Partial<Group>) {
    groupsRef.current = groupsRef.current.map((group, current) => (current === index ? { ...group, ...patch } : group));
    if (activeRef.current) setGroups(groupsRef.current);
  }

  /** Sends one group; items the server skipped (out of time) are sent once more. Never throws. */
  async function verifyGroup(ids: string[]): Promise<GroupOutcome> {
    let remaining = ids;
    for (let attempt = 0; attempt < 2 && remaining.length > 0; attempt += 1) {
      try {
        const response = await verifyCertificatesBatch(remaining);
        saveResults(response.results);
        remaining = remaining.filter((id) => !resultsRef.current[id]);
      } catch (error) {
        if (error instanceof ApiError && error.isRateLimited) return { unresolved: remaining, rateLimitMessage: error.message };
        return { unresolved: remaining, error: error instanceof Error ? error.message : "This group could not be checked." };
      }
    }
    return { unresolved: remaining };
  }

  /** Sends the given groups one after another. Too many requests stops the run; nothing is retried automatically. */
  async function runGroups(indices: number[]) {
    setIsRunning(true);
    setRateLimitMessage("");
    try {
      for (const index of indices) {
        if (!activeRef.current) return;
        const pending = groupsRef.current[index].ids.filter((id) => !resultsRef.current[id]);
        if (pending.length === 0) {
          saveGroup(index, { status: "done", error: undefined });
          continue;
        }
        saveGroup(index, { status: "running", error: undefined });
        const outcome = await verifyGroup(pending);
        if (outcome.rateLimitMessage) {
          saveGroup(index, { status: "waiting" });
          if (activeRef.current) setRateLimitMessage(outcome.rateLimitMessage);
          return;
        }
        if (outcome.unresolved.length > 0) {
          const count = outcome.unresolved.length;
          saveGroup(index, { status: "failed", error: outcome.error ?? `${count} ${count === 1 ? "ID was" : "IDs were"} not checked in time.` });
        } else {
          saveGroup(index, { status: "done" });
        }
      }
    } finally {
      if (activeRef.current) setIsRunning(false);
    }
  }

  function startRun() {
    if (parsed.ids.length === 0 || tooMany || isRunning) return;
    resultsRef.current = {};
    groupsRef.current = chunk(parsed.ids, BATCH_SIZE).map((ids) => ({ ids, status: "waiting" }));
    setResults({});
    setGroups(groupsRef.current);
    setRunIds(parsed.ids);
    setFilter("all");
    void runGroups(groupsRef.current.map((_, index) => index));
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setFileNotice({ text: "That file is larger than 1 MB. Choose a smaller .txt or .csv file.", isError: true });
      return;
    }
    try {
      // Read here, in the browser; the file itself is never uploaded.
      setInput(await file.text());
      setFileNotice({ text: `Loaded ${file.name}.`, isError: false });
    } catch {
      setFileNotice({ text: "That file could not be read. Choose a .txt or .csv file.", isError: true });
    }
  }

  /**
   * Verifies one certificate again through the single verification, in this tab, so it is attributed to this
   * employer (a new tab would have no session and be logged as anonymous). The results table is not changed.
   */
  async function openDetail(uid: string) {
    const request = ++detailRequestRef.current;
    setDetail({ uid, state: "loading" });
    try {
      const result = await verifyCertificate(uid, "manual_id");
      if (activeRef.current && detailRequestRef.current === request) setDetail({ uid, state: "done", result });
    } catch (error) {
      if (activeRef.current && detailRequestRef.current === request) {
        setDetail({
          uid,
          state: "error",
          message: error instanceof Error ? error.message : "Verification could not be completed.",
          rateLimited: error instanceof ApiError && error.isRateLimited,
        });
      }
    }
  }

  function closeDetail() {
    detailRequestRef.current += 1;
    setDetail(null);
  }

  function downloadCsv() {
    const csv = toCsv(
      ["Certificate ID", "Result", "Certificate type", "Programme", "Student", "Institution"],
      runIds.map((id) => {
        const item = results[id];
        const summary = item?.summary;
        return [id, resultDisplay[item?.result ?? "unchecked"].label, summary?.certificateType, summary?.programName, summary?.studentName, summary?.institutionName];
      }),
    );
    saveFile(csv, `bulk-verification-${localDateStamp()}.csv`);
  }

  const resultOf = (id: string): RowResult => results[id]?.result ?? "unchecked";
  const counts = Object.fromEntries(resultOrder.map((result) => [result, 0])) as Record<RowResult, number>;
  for (const id of runIds) counts[resultOf(id)] += 1;
  const checked = runIds.length - counts.unchecked;
  const progress = runIds.length ? Math.round((checked / runIds.length) * 100) : 0;
  const runningGroup = groups.findIndex((group) => group.status === "running");
  const waitingGroups = groups.flatMap((group, index) => (group.status === "waiting" ? [index] : []));
  const visibleIds = filter === "all" ? runIds : runIds.filter((id) => resultOf(id) === filter);
  const runningIds = new Set(runningGroup >= 0 ? groups[runningGroup].ids : []);

  return (
    <section>
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-700">Employer workspace</p>
        <h1 className="mt-2 text-3xl font-semibold text-slate-950">Bulk verify</h1>
        <p className="mt-2 text-slate-600">Check up to {BULK_MAX_IDS} certificates at once. Each one is verified exactly as a single verification is, and recorded in your history.</p>
      </div>

      <div className="mt-6 space-y-3">
        <label className="block text-sm font-medium text-slate-700" htmlFor="bulk-ids">Certificate IDs</label>
        <textarea
          aria-describedby="bulk-ids-hint bulk-ids-status"
          className="block min-h-40 w-full rounded-md border border-slate-300 bg-white px-4 py-3 font-mono text-sm text-slate-950 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-50"
          disabled={isRunning}
          id="bulk-ids"
          onChange={(event) => { setInput(event.target.value); setFileNotice(null); }}
          placeholder={"3f2b8c1e-5a6d-4e7f-9a0b-1c2d3e4f5a6b\n7c9d0e1f-2a3b-4c5d-8e6f-7a8b9c0d1e2f"}
          spellCheck={false}
          value={input}
        />
        <p className="text-xs text-slate-500" id="bulk-ids-hint">Paste IDs one per line, or separated by commas or spaces, or load a .txt or .csv file. Verification links work too.</p>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-md border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800 focus-within:ring-2 focus-within:ring-teal-200 hover:bg-slate-50 ${isRunning ? "pointer-events-none opacity-60" : ""}`}>
            <FileUp aria-hidden="true" className="h-4 w-4" />
            Load a file
            <input accept=".txt,.csv,text/plain,text/csv" className="sr-only" disabled={isRunning} onChange={handleFile} type="file" />
          </label>
          <button
            className="rounded-md bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isRunning || parsed.ids.length === 0 || tooMany}
            onClick={startRun}
            type="button"
          >
            {isRunning ? "Verifying..." : parsed.ids.length > 0 && !tooMany ? `Verify all ${parsed.ids.length}` : "Verify all"}
          </button>
        </div>

        <div aria-live="polite" className="space-y-1 text-sm" id="bulk-ids-status">
          {fileNotice && <p className={fileNotice.isError ? "text-red-700" : "text-slate-600"}>{fileNotice.text}</p>}
          {input.trim() && parsed.found > 0 && (
            <p className="text-slate-700" data-testid="bulk-parse-summary">
              {parsed.found} {parsed.found === 1 ? "ID" : "IDs"} found, {parsed.duplicates} {parsed.duplicates === 1 ? "duplicate" : "duplicates"} removed.
            </p>
          )}
          {input.trim() && parsed.found === 0 && <p className="text-slate-700">No certificate IDs found. IDs look like 3f2b8c1e-5a6d-4e7f-9a0b-1c2d3e4f5a6b.</p>}
          {parsed.malformed.length > 0 && (
            <p className="text-amber-800">
              {parsed.malformed.length} {parsed.malformed.length === 1 ? "entry doesn't" : "entries don't"} look like a certificate ID and won&apos;t be checked: {parsed.malformed.slice(0, 3).join(", ")}{parsed.malformed.length > 3 ? ", ..." : ""}
            </p>
          )}
          {tooMany && (
            <p className="font-medium text-red-700" role="alert">
              You can verify up to {BULK_MAX_IDS} IDs at a time. Remove {parsed.ids.length - BULK_MAX_IDS} and try again.
            </p>
          )}
        </div>
      </div>

      {runIds.length > 0 && (
        <div className="mt-8 border-t border-slate-200 pt-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-950">Results</h2>
              <p aria-live="polite" className="text-sm text-slate-600" data-testid="bulk-progress-text">
                Checked {checked} of {runIds.length}
                {runningGroup >= 0 ? ` · sending group ${runningGroup + 1} of ${groups.length}` : ""}
              </p>
            </div>
            <button
              className="inline-flex items-center justify-center gap-2 rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={checked === 0}
              onClick={downloadCsv}
              type="button"
            >
              <Download aria-hidden="true" className="h-4 w-4" />
              Download results (CSV)
            </button>
          </div>
          <div aria-label="Verification progress" aria-valuemax={runIds.length} aria-valuemin={0} aria-valuenow={checked} className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar">
            <div className="h-full rounded-full bg-teal-600 transition-[width] duration-300" style={{ width: `${progress}%` }} />
          </div>

          {rateLimitMessage && (
            <div className="mt-4 flex flex-col gap-3 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between" role="alert">
              <p>{rateLimitMessage} The run has stopped; results so far are kept.</p>
              {!isRunning && waitingGroups.length > 0 && (
                <button className="shrink-0 rounded-md border border-amber-400 bg-white px-3 py-1.5 font-semibold hover:bg-amber-100" onClick={() => void runGroups(waitingGroups)} type="button">
                  Verify the remaining {waitingGroups.reduce((sum, index) => sum + groups[index].ids.filter((id) => !results[id]).length, 0)}
                </button>
              )}
            </div>
          )}

          {groups.some((group) => group.status === "failed") && (
            <ul className="mt-4 space-y-2">
              {groups.map((group, index) => group.status === "failed" && (
                <li className="flex flex-col gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 sm:flex-row sm:items-center sm:justify-between" key={index}>
                  <span>Group {index + 1} of {groups.length}: {group.error}</span>
                  <button
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md border border-red-300 bg-white px-3 py-1.5 font-semibold text-red-900 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={isRunning}
                    onClick={() => void runGroups([index])}
                    type="button"
                  >
                    <RotateCcw aria-hidden="true" className="h-4 w-4" />
                    Retry group {index + 1}
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div aria-label="Filter results" className="mt-5 flex flex-wrap gap-2" role="group">
            <FilterButton active={filter === "all"} count={runIds.length} label="All" onClick={() => setFilter("all")} />
            {resultOrder.filter((result) => counts[result] > 0).map((result) => (
              <FilterButton active={filter === result} count={counts[result]} key={result} label={resultDisplay[result].label} onClick={() => setFilter(result)} />
            ))}
          </div>

          <div className="mt-4 overflow-x-auto rounded-md border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-4 py-3" scope="col">Certificate ID</th>
                  <th className="px-4 py-3" scope="col">Result</th>
                  <th className="px-4 py-3" scope="col">Details</th>
                  <th className="px-4 py-3" scope="col"><span className="sr-only">Link</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {visibleIds.map((id) => (
                  <ResultRow checking={isRunning && runningIds.has(id) && !results[id]} id={id} item={results[id]} key={id} onOpenDetail={openDetail} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {detail && <FullVerificationDialog detail={detail} onClose={closeDetail} />}
    </section>
  );
}

function FullVerificationDialog({ detail, onClose }: { detail: Detail; onClose: () => void }) {
  return (
    <Modal onClose={onClose} size="xl" testId="full-verification-dialog" title="Full verification">
      <div className="mt-4">
        {detail.state === "loading" && (
          <div className="flex items-center gap-3 rounded-md border border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-700" role="status">
            <span aria-hidden="true" className="size-5 shrink-0 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
            <span>Verifying <span className="break-all font-mono">{detail.uid}</span>...</span>
          </div>
        )}
        {detail.state === "error" && <VerificationRequestError message={detail.message} rateLimited={detail.rateLimited} />}
        {detail.state === "done" && <VerificationResult checkedUid={detail.uid} result={detail.result} />}
      </div>
      <div className="mt-6 flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-500">Opening this records a verification in your organisation&apos;s history.</p>
        <button className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50" onClick={onClose} type="button">Close</button>
      </div>
    </Modal>
  );
}

function FilterButton({ active, count, label, onClick }: { active: boolean; count: number; label: string; onClick: () => void }) {
  return (
    <button
      aria-pressed={active}
      className={`rounded-full px-3 py-1.5 text-sm font-medium ring-1 ring-inset ${active ? "bg-teal-700 text-white ring-teal-700" : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-50"}`}
      onClick={onClick}
      type="button"
    >
      {label} <span className={active ? "text-teal-100" : "text-slate-500"}>({count})</span>
    </button>
  );
}

function ResultRow({ id, item, checking, onOpenDetail }: { id: string; item?: BatchVerificationItem; checking: boolean; onOpenDetail: (id: string) => void }) {
  const result: RowResult = item?.result ?? "unchecked";
  const summary = item?.summary;
  return (
    <tr data-result={result} data-testid="bulk-result-row">
      <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-900" title={id}>
        <span aria-hidden="true">{shortenId(id)}</span>
        <span className="sr-only">{id}</span>
      </td>
      <td className="whitespace-nowrap px-4 py-3">
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${resultDisplay[result].badge}`}>{checking ? "Checking..." : resultDisplay[result].label}</span>
      </td>
      <td className="min-w-64 px-4 py-3 text-slate-700">
        {result === "tampered" && (
          <p className="font-medium text-red-800">Do not trust this certificate: its details do not match its blockchain record. Contact the issuing institution directly.</p>
        )}
        {summary && (
          <div className="space-y-0.5">
            <p className="font-medium text-slate-900">{summary.certificateType}, {summary.programName}</p>
            <p>{summary.studentName} ({summary.studentNumber})</p>
            <p className="text-slate-500">{summary.institutionName} · Issued {formatCertificateDate(summary.issueDate)}</p>
            {result === "pending-chain" && <p className="text-sky-800">Blockchain confirmation is still pending.</p>}
          </div>
        )}
        {result === "not_found" && <p>No certificate exists with this ID.</p>}
        {result === "invalid_format" && <p>This isn&apos;t a valid certificate ID.</p>}
        {result === "unchecked" && <p className="text-slate-500">{checking ? "Checking..." : "Not checked yet."}</p>}
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-right">
        {summary && (
          <button aria-haspopup="dialog" className="font-semibold text-teal-700 hover:text-teal-900" onClick={() => void onOpenDetail(id)} type="button">
            Full verification<span className="sr-only"> of {id}</span>
          </button>
        )}
      </td>
    </tr>
  );
}
