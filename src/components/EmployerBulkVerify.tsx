"use client";

import { Download, FileUp, LoaderCircle, RotateCw } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { BulkFilters, BulkProgressBar, bulkResultOrder, BulkResultsTable, type BulkFilter, type RowResult } from "@/components/EmployerBulkResults";
import { Alert } from "@/components/ui/Alert";
import { Block, BlockHeader } from "@/components/ui/Block";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field } from "@/components/ui/Field";
import { Accent, PageHeader } from "@/components/ui/PageHeader";
import { Textarea } from "@/components/ui/Textarea";
import { VerificationRequestError, VerificationResult } from "@/components/VerificationResult";
import {
  ApiError,
  BATCH_SIZE,
  verifyCertificate,
  verifyCertificatesBatch,
  type BatchVerificationItem,
  type CertificateVerificationResult,
} from "@/lib/api";
import { BULK_MAX_IDS, chunk, parseCertificateIds } from "@/lib/bulkIds";
import { localDateStamp, saveFile, toCsv } from "@/lib/csv";

interface Group {
  ids: string[];
  status: "waiting" | "running" | "done" | "failed";
  error?: string;
}

const MAX_FILE_BYTES = 1024 * 1024;

// The names in the downloaded file. They are not the words on the page: somebody may already process such files.
const csvLabels: Record<RowResult, string> = {
  valid: "Valid", revoked: "Revoked", tampered: "Tampered", "pending-chain": "Pending chain", not_found: "Not found", invalid_format: "Invalid ID", unchecked: "Not checked",
};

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
  const [filter, setFilter] = useState<BulkFilter>("all");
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
        return [id, csvLabels[item?.result ?? "unchecked"], summary?.certificateType, summary?.programName, summary?.studentName, summary?.institutionName];
      }),
    );
    saveFile(csv, `bulk-verification-${localDateStamp()}.csv`);
  }

  const resultOf = (id: string): RowResult => results[id]?.result ?? "unchecked";
  const counts = Object.fromEntries(bulkResultOrder.map((result) => [result, 0])) as Record<RowResult, number>;
  for (const id of runIds) counts[resultOf(id)] += 1;
  const checked = runIds.length - counts.unchecked;
  const runningGroup = groups.findIndex((group) => group.status === "running");
  const waitingGroups = groups.flatMap((group, index) => (group.status === "waiting" ? [index] : []));
  const rows = runIds
    .map((id, index) => {
      const status = groups[Math.floor(index / BATCH_SIZE)]?.status;
      return { id, position: index + 1, item: results[id], progress: status === "running" ? "checking" as const : status === "failed" ? "failed" as const : "waiting" as const };
    })
    .filter((row) => filter === "all" || resultOf(row.id) === filter);

  return (
    <div className="flex flex-col gap-9">
      <PageHeader description={`Check up to ${BULK_MAX_IDS} certificates at once. Each one is verified exactly as a single verification is, and recorded in your history.`} lines={["Bulk verify:", <Accent key="accent">one paste, every answer.</Accent>]} />

      <div className="grid items-start gap-x-14 gap-y-9 lg:grid-cols-[minmax(0,7fr)_minmax(0,6fr)]">
        <Block>
          <BlockHeader title="1 · Add the IDs" />
          <div className="flex flex-col gap-4">
            <Field hint="Paste IDs one per line, or separated by commas or spaces, or load a .txt or .csv file. Verification links work too." label="Certificate IDs">
              {(control) => (
                <Textarea
                  {...control}
                  aria-describedby={`${control["aria-describedby"] ?? ""} bulk-ids-status`.trim()}
                  autoCapitalize="none"
                  autoCorrect="off"
                  className="min-h-40! font-mono text-code!"
                  disabled={isRunning}
                  onChange={(event) => { setInput(event.target.value); setFileNotice(null); }}
                  placeholder={"3f2b8c1e-5a6d-4e7f-9a0b-1c2d3e4f5a6b\n7c9d0e1f-2a3b-4c5d-8e6f-7a8b9c0d1e2f"}
                  spellCheck={false}
                  value={input}
                />
              )}
            </Field>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <label className={`${buttonStyles()} relative cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 max-md:w-full ${isRunning ? "pointer-events-none opacity-60" : ""}`}>
                <FileUp aria-hidden="true" className="size-[18px]" />
                Load a file
                <input accept=".txt,.csv,text/plain,text/csv" className="sr-only" disabled={isRunning} onChange={handleFile} type="file" />
              </label>
              {input.trim() && parsed.found > 0 && (
                <p className="text-body-sm font-semibold text-success-700" data-testid="bulk-parse-summary">
                  {parsed.found} {parsed.found === 1 ? "ID" : "IDs"} found, {parsed.duplicates} {parsed.duplicates === 1 ? "duplicate" : "duplicates"} removed.
                </p>
              )}
            </div>
            <div aria-live="polite" className="flex flex-col gap-1.5 text-body-sm empty:hidden" id="bulk-ids-status">
              {fileNotice && <p className={fileNotice.isError ? "text-danger-700" : "text-neutral-700"}>{fileNotice.text}</p>}
              {input.trim() && parsed.found === 0 && <p className="text-neutral-700">No certificate IDs found. IDs look like 3f2b8c1e-5a6d-4e7f-9a0b-1c2d3e4f5a6b.</p>}
              {parsed.malformed.length > 0 && (
                <p className="wrap-anywhere text-warning-700">
                  {parsed.malformed.length} {parsed.malformed.length === 1 ? "entry doesn't" : "entries don't"} look like a certificate ID and won&apos;t be checked: {parsed.malformed.slice(0, 3).join(", ")}{parsed.malformed.length > 3 ? ", ..." : ""}
                </p>
              )}
              {tooMany && (
                <p className="font-semibold text-danger-700" role="alert">
                  You can verify up to {BULK_MAX_IDS} IDs at a time. Remove {parsed.ids.length - BULK_MAX_IDS} and try again.
                </p>
              )}
            </div>
          </div>
        </Block>

        <Block>
          <BlockHeader title="2 · Check them" />
          <div className="flex flex-col gap-4">
            {runIds.length > 0 && (
              <div className="flex flex-col gap-2">
                <p aria-live="polite" className="display-heavy text-[26px]/8 tracking-[-0.03em]!" data-testid="bulk-progress-text">
                  Checked {checked} of {runIds.length}
                  {runningGroup >= 0 ? ` · sending group ${runningGroup + 1} of ${groups.length}` : ""}
                </p>
                <BulkProgressBar checked={checked} counts={counts} total={runIds.length} />
              </div>
            )}
            <p className="text-body-sm text-neutral-600">They are checked in groups of {BATCH_SIZE}. Stay on this page until the last group is done: leaving it stops the run. What was checked is in your history.</p>

            {rateLimitMessage && (
              <Alert
                action={!isRunning && waitingGroups.length > 0 && (
                  <Button onClick={() => void runGroups(waitingGroups)} size="sm">
                    Verify the remaining {waitingGroups.reduce((sum, index) => sum + groups[index].ids.filter((id) => !results[id]).length, 0)}
                  </Button>
                )}
                live="alert"
                timer
                tone="warning"
              >
                {rateLimitMessage} The run has stopped; results so far are kept.
              </Alert>
            )}
            {groups.map((group, index) => group.status === "failed" && (
              <Alert
                action={<Button disabled={isRunning} icon={<RotateCw aria-hidden="true" className="size-4" />} onClick={() => void runGroups([index])} size="sm">Retry group {index + 1}</Button>}
                key={index}
                live="off"
                tone="warning"
              >
                Group {index + 1} of {groups.length}: {group.error}
              </Alert>
            ))}

            <div className="flex flex-wrap gap-3 max-md:*:w-full">
              <Button disabled={parsed.ids.length === 0 || tooMany} loading={isRunning} loadingText="Verifying…" onClick={startRun} variant={checked > 0 && !isRunning ? "secondary" : "primary"}>
                {parsed.ids.length > 0 && !tooMany ? `Verify all ${parsed.ids.length}` : "Verify all"}
              </Button>
              {runIds.length > 0 && <Button disabled={checked === 0} icon={<Download aria-hidden="true" className="size-[18px]" />} onClick={downloadCsv} variant={checked > 0 && !isRunning ? "primary" : "secondary"}>Download results (CSV)</Button>}
            </div>
          </div>
        </Block>
      </div>

      {runIds.length > 0 && (
        <Block>
          <div className="flex flex-col gap-3 pt-4 pb-6">
            <h2 className="mono-label text-brass-dark">3 · Results</h2>
            <BulkFilters counts={counts} filter={filter} onChange={setFilter} total={runIds.length} />
          </div>
          <BulkResultsTable isRunning={isRunning} onOpenDetail={(id) => void openDetail(id)} onRetry={(id) => void runGroups([Math.floor(runIds.indexOf(id) / BATCH_SIZE)])} rows={rows} />
        </Block>
      )}
      {detail && <FullVerificationDialog detail={detail} onClose={closeDetail} />}
    </div>
  );
}

function FullVerificationDialog({ detail, onClose }: { detail: Detail; onClose: () => void }) {
  return (
    <Dialog
      footer={<p className="w-full text-code text-neutral-600">Opening this records a verification in your organisation&apos;s history.</p>}
      onClose={onClose}
      size="xl"
      testId="full-verification-dialog"
      title="Full verification"
    >
      {detail.state === "loading" && (
        <div className="flex min-h-40 items-center justify-center gap-3 text-body-sm text-neutral-700" role="status">
          <LoaderCircle aria-hidden="true" className="size-6 shrink-0 animate-spin text-brand-700" />
          <span>Verifying <span className="font-mono text-code break-all">{detail.uid}</span>…</span>
        </div>
      )}
      {detail.state === "error" && <VerificationRequestError heading="h3" message={detail.message} rateLimited={detail.rateLimited} />}
      {detail.state === "done" && <VerificationResult checkedUid={detail.uid} heading="h3" result={detail.result} />}
    </Dialog>
  );
}
