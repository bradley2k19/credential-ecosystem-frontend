"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { CertificatePreviewDialog } from "@/components/certificate/CertificatePreviewDialog";
import {
  effectiveTemplateId,
  IssuancePreview,
  isTemplateProblem,
  TemplatePicker,
  TemplateProblem,
  type IssuanceTemplates,
} from "@/components/certificate/IssuanceTemplate";
import { chainState, currentChainStep, IssuedCertificates } from "@/components/certificate/IssuedCertificates";
import { isBusyPhase, OnChainProgressDialog, RevokeDialog, type ProgressPhase } from "@/components/certificate/OnChainDialogs";
import { CorrectionStageBadge } from "@/components/corrections/CorrectionStageBadge";
import { Alert } from "@/components/ui/Alert";
import { Block, BlockHeader } from "@/components/ui/Block";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Field, Input } from "@/components/ui/Field";
import { Accent, PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select } from "@/components/ui/Select";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { StatusPill } from "@/components/ui/StatusPill";
import { useInstitutionProfile } from "@/context/InstitutionProfileContext";
import {
  createInstitutionCertificate,
  getInstitutionCertificate,
  getInstitutionCertificateBlockchainStatus,
  getInstitutionCertificates,
  getInstitutionCorrectionRequest,
  getInstitutionIssuerStatus,
  getInstitutionTemplates,
  getSignatories,
  getTemplateOptions,
  revokeInstitutionCertificate,
  type BlockchainTxType,
  type CertificateRecord,
  type InstitutionCertificateDetail,
  type InstitutionCorrectionRequest,
  type IssuerStatus,
  type StudentRecord,
} from "@/lib/api";
import { shortenMiddle } from "@/lib/format";
import { pendingCorrections } from "@/lib/liveCounts";
import {
  describeOnChainFailure,
  errorMessage,
  getLinkedWalletSigner,
  isWalletRejection,
  onChainPhaseMessages,
  submitOnChainStep,
  type OnChainOutcome,
} from "@/lib/onChain";
import { fetchAllStudents, matchesWords } from "@/lib/useStudentList";

interface CertificateForm {
  studentId: string;
  certificateType: string;
  programName: string;
  classification: string;
  issueDate: string;
  graduationDate: string;
}

/** Revoking a certificate, or retrying its on-chain step. */
interface RowAction {
  certificate: CertificateRecord;
  txType: BlockchainTxType;
  /** "form": the question, before anything is sent. */
  phase: "form" | ProgressPhase;
  /** The first step is done: revoked in the database, or (for a retry) saved long ago. */
  saved: boolean;
  /** Closed while it runs: it goes on, and the page says so. */
  hidden: boolean;
  reason: string;
  reasonError: string;
  message: string;
  error: string;
  transactionHash: string;
}

const ISSUE_INCOMPLETE_NOTE = "The certificate is saved in the database, but its on-chain record is incomplete. Until it is recorded, anyone who checks it sees “not yet confirmed”. Use “Retry on-chain step” here or in the list to finish it.";
const REVOKE_INCOMPLETE_NOTE = "The certificate is already revoked in the database, so verifiers will see it as revoked. Only the on-chain record is incomplete. Use “Retry on-chain step” here or in the list to finish it.";

const emptyCertificateForm: CertificateForm = { studentId: "", certificateType: "", programName: "", classification: "", issueDate: "", graduationDate: "" };

const requiredFields: [keyof CertificateForm, string][] = [
  ["studentId", "Choose the student."],
  ["certificateType", "Enter the certificate type, such as Bachelor of Science (Honours)."],
  ["programName", "Enter the programme."],
  ["issueDate", "Enter the issue date."],
];
const fieldId = (name: keyof CertificateForm) => (name === "studentId" ? "certificate-student" : `certificate-${name}`);

function outcomeText(outcome: OnChainOutcome, txType: BlockchainTxType) {
  const incompleteNote = txType === "ISSUE" ? ISSUE_INCOMPLETE_NOTE : REVOKE_INCOMPLETE_NOTE;
  if (outcome === "confirmed") {
    return { message: txType === "ISSUE" ? "Certificate issued and confirmed on Polygon Amoy." : "Revocation confirmed on Polygon Amoy.", error: "" };
  }
  if (outcome === "failed") return { message: "", error: `The blockchain transaction failed. ${incompleteNote}` };
  return { message: "", error: `The transaction is still pending after several checks. Use “Check status” in the list later. ${txType === "REVOKE" ? "The certificate is already revoked in the database." : "The certificate is saved in the database."}` };
}

const subjectOf = (certificate: Pick<CertificateRecord, "certificateType" | "student">) => `${certificate.certificateType} for ${certificate.student?.fullName ?? "this student"}`;

/** The correction being reissued (opened with ?correct=<requestId>): the request and its original certificate. */
interface CorrectionContext {
  request: InstitutionCorrectionRequest;
  original: InstitutionCertificateDetail;
}

const replacementReason = (newUid: string) => `Replaced by corrected certificate ${newUid} after a correction request`;

/** The correction request, its original certificate, and that student's certificates (to list the original). */
async function fetchCorrection(requestId: string) {
  const request = await getInstitutionCorrectionRequest(requestId);
  const original = await getInstitutionCertificate(request.certificate.id);
  const forStudent = original.studentId ? (await getInstitutionCertificates({ studentId: original.studentId })).certificates : [];
  return { request, original, forStudent };
}

/**
 * Issuing certificates with a live preview, and the ones issued so far.
 *
 * `correctRequestId` opens the page for reissuing an approved correction request (the form prefilled from the
 * original certificate, the student locked); `initialPreviewId` opens the preview of one certificate.
 */
export function InstitutionCertificates({ correctRequestId, initialPreviewId }: { correctRequestId?: string; initialPreviewId?: string } = {}) {
  const [issuerStatus, setIssuerStatus] = useState<IssuerStatus | null>(null);
  const [isCheckingApproval, setIsCheckingApproval] = useState(true);
  const [approvalError, setApprovalError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [studentSearch, setStudentSearch] = useState("");
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [certificatesTotal, setCertificatesTotal] = useState(0);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [listError, setListError] = useState("");
  const [form, setForm] = useState<CertificateForm>(emptyCertificateForm);
  const [problems, setProblems] = useState<Partial<Record<keyof CertificateForm, string>>>({});
  const [issuanceState, setIssuanceState] = useState<"idle" | ProgressPhase>("idle");
  // The progress dialog was closed; a run that is still going is then said on the page.
  const [issuanceHidden, setIssuanceHidden] = useState(false);
  const [issuanceMessage, setIssuanceMessage] = useState("");
  const [issuanceError, setIssuanceError] = useState("");
  const [issuanceSubject, setIssuanceSubject] = useState("");
  const [createdCertificate, setCreatedCertificate] = useState<CertificateRecord | null>(null);
  const [transactionHash, setTransactionHash] = useState("");
  const [rowAction, setRowAction] = useState<RowAction | null>(null);
  const [checkingStatusId, setCheckingStatusId] = useState("");
  const [previewCertificateId, setPreviewCertificateId] = useState(initialPreviewId ?? "");
  const [correction, setCorrection] = useState<CorrectionContext | null>(null);
  const [correctionError, setCorrectionError] = useState("");
  // The replacement issued during this visit, until the request reflects it.
  const [replacement, setReplacement] = useState<CertificateRecord | null>(null);
  const { profile } = useInstitutionProfile();
  // Templates for the issuance form: null while loading. chosenTemplateId is null until the user picks one,
  // so the default template stays preselected; "" means the built-in Classic design (no templateId sent).
  const [templateChoices, setTemplateChoices] = useState<IssuanceTemplates | null>(null);
  const [templatesError, setTemplatesError] = useState("");
  const [chosenTemplateId, setChosenTemplateId] = useState<string | null>(null);
  const [templateProblem, setTemplateProblem] = useState<{ message: string; templateId: string } | null>(null);

  const linkedWallet = issuerStatus?.walletAddress;
  const selectedTemplateId = templateChoices ? effectiveTemplateId(templateChoices.templates, chosenTemplateId) : "";
  const isIssuing = isBusyPhase(issuanceState);
  const isBusy = isIssuing || (rowAction !== null && isBusyPhase(rowAction.phase));
  // Reissuing: only an approved request without a replacement yet. The student is then fixed.
  const isReissuing = correction?.request.stage === "approved_awaiting_reissue" && !replacement;

  /** Shows a loaded correction; with `prefill`, fills the form from the original certificate (approved requests). */
  function applyCorrection({ request, original, forStudent }: Awaited<ReturnType<typeof fetchCorrection>>, prefill: boolean) {
    setCorrection({ request, original });
    setCorrectionError("");
    if (prefill && request.stage === "approved_awaiting_reissue") {
      setForm({
        studentId: original.studentId ?? "",
        certificateType: original.certificateType,
        programName: original.programName,
        classification: original.classification ?? "",
        issueDate: original.issueDate.slice(0, 10),
        graduationDate: original.graduationDate ? original.graduationDate.slice(0, 10) : "",
      });
      setChosenTemplateId(original.templateId ?? "");
    }
    // The original may be older than the newest 100: make sure it is listed, and so can be revoked.
    setCertificates((current) => [...current, ...forStudent.filter((item) => !current.some((existing) => existing.id === item.id))]);
  }

  /** Reloads the correction after the replacement is issued or the original revoked. */
  async function loadCorrection(requestId: string, prefill: boolean) {
    try {
      applyCorrection(await fetchCorrection(requestId), prefill);
    } catch (error) {
      setCorrectionError(errorMessage(error));
    }
  }

  useEffect(() => {
    // Waits for the issuer check (and the first load), so the prefilled form is not overwritten by it.
    if (!correctRequestId || isCheckingApproval || !issuerStatus?.isIssuer) return;
    let active = true;
    void fetchCorrection(correctRequestId).then(
      (loaded) => { if (active) applyCorrection(loaded, true); },
      (error: unknown) => { if (active) setCorrectionError(errorMessage(error)); },
    );
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per request, after the issuer check
  }, [correctRequestId, isCheckingApproval]);

  async function refreshCertificates() {
    setListError("");
    setIsRefreshing(true);
    try {
      const response = await getInstitutionCertificates();
      setCertificates(response.certificates);
      setCertificatesTotal(response.pagination?.total ?? response.certificates.length);
    } catch (error) {
      setListError(errorMessage(error));
    } finally {
      setIsRefreshing(false);
    }
  }

  useEffect(() => {
    let isCurrent = true;

    async function loadApprovalAndData() {
      try {
        const status = await getInstitutionIssuerStatus();
        if (!isCurrent) return;
        setIssuerStatus(status);
        if (!status.hasWallet || !status.isIssuer) return;

        setIsLoadingData(true);
        const [everyone, certificateResponse] = await Promise.all([
          // Every student, not only the newest page: any of them can be given a certificate.
          fetchAllStudents(),
          getInstitutionCertificates(),
        ]);
        if (!isCurrent) return;
        setStudents(everyone.students);
        setCertificates(certificateResponse.certificates);
        setCertificatesTotal(certificateResponse.pagination?.total ?? certificateResponse.certificates.length);
      } catch (error) {
        if (isCurrent) setApprovalError(errorMessage(error));
      } finally {
        if (isCurrent) {
          setIsCheckingApproval(false);
          setIsLoadingData(false);
        }
      }
    }

    void loadApprovalAndData();
    return () => { isCurrent = false; };
  }, [attempt]);

  // Templates can change in another tab (for example after following "Edit the template"), so they are loaded
  // again whenever this window regains focus. A failure here never blocks issuing.
  useEffect(() => {
    let isCurrent = true;
    const loadTemplates = () => {
      void Promise.all([getInstitutionTemplates(false), getTemplateOptions(), getSignatories()])
        .then(([templateResponse, options, signatoryResponse]) => {
          if (!isCurrent) return;
          setTemplateChoices({ templates: templateResponse.templates, options, signatories: signatoryResponse.signatories });
          setTemplatesError("");
        })
        .catch((error: unknown) => { if (isCurrent) setTemplatesError(errorMessage(error)); });
    };
    loadTemplates();
    window.addEventListener("focus", loadTemplates);
    return () => {
      isCurrent = false;
      window.removeEventListener("focus", loadTemplates);
    };
  }, []);

  function updateForm<K extends keyof CertificateForm>(field: K, value: CertificateForm[K]) {
    setForm((current) => ({ ...current, [field]: value }));
    setProblems((current) => ({ ...current, [field]: undefined }));
  }

  function updateRowAction(changes: Partial<RowAction>) {
    setRowAction((current) => (current ? { ...current, ...changes } : current));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const missing = requiredFields.filter(([name]) => !form[name].trim());
    setProblems(Object.fromEntries(missing));
    if (missing.length > 0) {
      document.getElementById(fieldId(missing[0][0]))?.focus();
      return;
    }

    const student = students.find((item) => item.id === form.studentId);
    setIssuanceSubject(subjectOf({ certificateType: form.certificateType.trim(), student: student ?? correction?.request.student ?? { fullName: "this student", studentNumber: "" } }));
    setIssuanceState("wallet-check");
    setIssuanceMessage(onChainPhaseMessages["wallet-check"]);
    setIssuanceError("");
    setIssuanceHidden(false);
    setTemplateProblem(null);
    setCreatedCertificate(null);
    setTransactionHash("");

    let savedCertificate: CertificateRecord | null = null;
    let walletChecked = false;
    let submittedHash = "";
    const submittedTemplateId = selectedTemplateId;
    const submittedCorrectionId = isReissuing ? correction?.request.id : undefined;

    try {
      // Check the wallet before saving so a wrong account never leaves a certificate without an on-chain record.
      const signer = await getLinkedWalletSigner(linkedWallet);
      walletChecked = true;

      setIssuanceState("saving");
      setIssuanceMessage("Saving certificate details...");
      const certificate = await createInstitutionCertificate({
        studentId: form.studentId,
        certificateType: form.certificateType.trim(),
        programName: form.programName.trim(),
        classification: form.classification.trim() || undefined,
        issueDate: form.issueDate,
        graduationDate: form.graduationDate || undefined,
        templateId: submittedTemplateId || undefined,
        correctionRequestId: submittedCorrectionId,
      });
      savedCertificate = certificate;
      setCreatedCertificate(certificate);
      if (submittedCorrectionId) setReplacement(certificate);
      setCertificates((current) => [certificate, ...current.filter((item) => item.id !== certificate.id)]);
      setForm(emptyCertificateForm);

      const outcome = await submitOnChainStep({
        certificate,
        txType: "ISSUE",
        signer,
        onPhase: (phase) => { setIssuanceState(phase); setIssuanceMessage(onChainPhaseMessages[phase]); },
        onTransactionHash: (hash) => { submittedHash = hash; setTransactionHash(hash); },
      });
      const { message, error } = outcomeText(outcome, "ISSUE");
      setIssuanceState(outcome);
      setIssuanceMessage(message);
      setIssuanceError(error);
    } catch (error) {
      setIssuanceState(isWalletRejection(error) ? "cancelled" : "failed");
      setIssuanceMessage("");
      if (savedCertificate) setIssuanceError(`${describeOnChainFailure(error, submittedHash)} ${ISSUE_INCOMPLETE_NOTE}`);
      else if (walletChecked && isTemplateProblem(errorMessage(error))) {
        // Refused before anything was saved: the form is kept as typed, with a link to fix the template.
        setTemplateProblem({ message: errorMessage(error), templateId: submittedTemplateId });
      } else if (walletChecked) setIssuanceError(errorMessage(error));
      else setIssuanceError(`${describeOnChainFailure(error, "")} No certificate was created.`);
    } finally {
      // The outcome is always shown, also when the dialog was closed meanwhile.
      setIssuanceHidden(false);
      if (savedCertificate) await refreshCertificates();
      // The request now has its replacement: show the next step (revoking the original).
      if (savedCertificate && submittedCorrectionId) await loadCorrection(submittedCorrectionId, false);
    }
  }

  async function runOnChainStep(certificate: CertificateRecord, txType: BlockchainTxType) {
    let submittedHash = "";
    try {
      updateRowAction({ phase: "wallet-check", message: onChainPhaseMessages["wallet-check"], error: "" });
      const signer = await getLinkedWalletSigner(linkedWallet);
      const outcome = await submitOnChainStep({
        certificate,
        txType,
        signer,
        onPhase: (phase) => updateRowAction({ phase, message: onChainPhaseMessages[phase] }),
        onTransactionHash: (hash) => { submittedHash = hash; updateRowAction({ transactionHash: hash }); },
      });
      updateRowAction({ phase: outcome, hidden: false, ...outcomeText(outcome, txType) });
    } catch (error) {
      updateRowAction({
        phase: isWalletRejection(error) ? "cancelled" : "failed",
        hidden: false,
        message: "",
        error: `${describeOnChainFailure(error, submittedHash)} ${txType === "ISSUE" ? ISSUE_INCOMPLETE_NOTE : REVOKE_INCOMPLETE_NOTE}`,
      });
    } finally {
      await refreshCertificates();
    }
  }

  function openRevoke(certificate: CertificateRecord, reason = "") {
    setRowAction({ certificate, txType: "REVOKE", phase: "form", saved: false, hidden: false, reason, reasonError: "", message: "", error: "", transactionHash: "" });
  }

  /** The prompt after a replacement: opens the usual revocation of the original, with the reason filled in. */
  function revokeOriginal() {
    const original = certificates.find((item) => item.id === correction?.original.id);
    if (!correction || !original) return;
    openRevoke(original, replacementReason(replacement?.certificateUid ?? correction.request.replacement?.certificateUid ?? ""));
  }

  async function handleRevoke() {
    if (!rowAction) return;
    const { certificate } = rowAction;
    const reason = rowAction.reason.trim();
    if (!reason) {
      updateRowAction({ reasonError: "Enter a reason for revoking this certificate." });
      document.getElementById(`revoke-reason-${certificate.id}`)?.focus();
      return;
    }

    updateRowAction({ phase: "saving", reasonError: "", message: "Revoking the certificate in the database...", error: "" });
    let revoked: CertificateRecord;
    try {
      revoked = await revokeInstitutionCertificate(certificate.id, reason);
    } catch (error) {
      updateRowAction({ phase: "failed", hidden: false, message: "", error: `The certificate could not be revoked: ${errorMessage(error)}. Nothing was changed.` });
      return;
    }

    const updated = { ...certificate, ...revoked, onChain: certificate.onChain };
    updateRowAction({ saved: true, certificate: { ...updated, student: certificate.student } });
    setCertificates((current) => current.map((item) => (item.id === certificate.id ? updated : item)));
    // Revoking the original of a correction completes it.
    if (correction && correction.original.id === certificate.id) {
      void loadCorrection(correction.request.id, false);
      void pendingCorrections.refresh();
    }

    // The contract reverts when revoking a certificate it has never recorded, so don't send a transaction that can't succeed.
    if (chainState(certificate.onChain?.issue) !== "confirmed") {
      updateRowAction({
        phase: "stopped",
        hidden: false,
        message: "",
        error: "The certificate is revoked in the database. Its issuance is not confirmed on-chain, so there is no on-chain record to revoke yet. Once the issuance is confirmed (use “Check status” if it is pending, or “Retry on-chain step” if it is missing or failed), use “Retry on-chain step” again to record the revocation.",
      });
      await refreshCertificates();
      return;
    }

    await runOnChainStep(updated, "REVOKE");
  }

  async function handleRetry(listed: CertificateRecord) {
    // The list knows more than the certificate as it was created: what is already recorded.
    const certificate = certificates.find((item) => item.id === listed.id) ?? listed;
    const { txType } = currentChainStep(certificate);
    setIssuanceHidden(true);
    setRowAction({ certificate, txType, phase: "wallet-check", saved: true, hidden: false, reason: "", reasonError: "", message: "", error: "", transactionHash: "" });
    await runOnChainStep(certificate, txType);
  }

  async function handleCheckStatus(certificate: CertificateRecord) {
    setCheckingStatusId(certificate.id);
    try {
      // The status endpoint refreshes pending transactions from the chain; the list then reflects the result.
      await getInstitutionCertificateBlockchainStatus(certificate.id);
      await refreshCertificates();
    } catch (error) {
      setListError(errorMessage(error));
    } finally {
      setCheckingStatusId("");
    }
  }

  const matching = useMemo(() => students.filter((student) => matchesWords(`${student.fullName} ${student.studentNumber} ${student.user.email}`, studentSearch)), [students, studentSearch]);

  const header = (
    <PageHeader
      description="We save the certificate, then MetaMask asks you to approve one transaction that records its fingerprint publicly."
      detail={linkedWallet && issuerStatus?.isIssuer ? <>Approved to issue · <span className="normal-case" title={linkedWallet}>{shortenMiddle(linkedWallet, 6, 4)}</span></> : undefined}
      lines={isReissuing ? ["Issue the", <Accent key="accent">corrected one.</Accent>] : ["Issue it once,", <Accent key="accent">checked anywhere.</Accent>]}
    />
  );

  if (isCheckingApproval) {
    return (
      <div aria-busy="true" className="flex flex-col gap-9">
        {header}
        <Block className="grid gap-x-11 gap-y-6 pt-6 lg:grid-cols-2">
          <p className="sr-only" role="status">Checking whether you can issue, and loading your students and certificates</p>
          <div className="flex flex-col gap-6">{[0, 1, 2, 3].map((row) => <div className="flex flex-col gap-2.5" key={row}><Skeleton className="h-3 w-28" /><Skeleton className="h-10 w-full" /></div>)}</div>
          <Skeleton className="aspect-[1.3] w-full rounded-none max-lg:hidden" />
        </Block>
      </div>
    );
  }

  if (approvalError) {
    return (
      <div className="flex flex-col gap-9">
        {header}
        <ErrorState onRetry={() => { setApprovalError(""); setIsCheckingApproval(true); setAttempt((current) => current + 1); }} title="This page could not be loaded">{approvalError}</ErrorState>
      </div>
    );
  }

  if (!issuerStatus?.hasWallet || !issuerStatus.isIssuer) {
    return (
      <div className="flex flex-col gap-9">
        {header}
        <Block>
          <EmptyState action={<ButtonLink href="/institution/dashboard" size="lg" variant="primary">Go to Overview</ButtonLink>} drawing="certificate" title="You cannot issue certificates yet">
            {issuerStatus?.hasWallet ? "Your wallet is linked. The platform administrator still has to approve it." : "You must connect a wallet and be approved before issuing certificates."} The Overview page shows what is missing.
          </EmptyState>
        </Block>
      </div>
    );
  }

  const progressIsOpen = issuanceState !== "idle" && !issuanceHidden && (isIssuing || createdCertificate !== null);
  const runInBackground = isIssuing && issuanceHidden ? issuanceMessage : rowAction && rowAction.hidden && isBusyPhase(rowAction.phase) ? rowAction.message : "";
  const text = (name: Exclude<keyof CertificateForm, "studentId">, label: string, options: { type?: string; optional?: boolean; className?: string; placeholder?: string } = {}) => (
    <Field className={options.className} error={problems[name]} id={fieldId(name)} label={label} optional={options.optional}>
      {(control) => <Input {...control} autoComplete="off" name={name} onChange={(event) => updateForm(name, event.target.value)} placeholder={options.placeholder} type={options.type ?? "text"} value={form[name]} />}
    </Field>
  );

  return (
    <div className="flex flex-col gap-11">
      {header}

      {correctRequestId && correctionError && <Alert tone="danger">The correction request could not be loaded: {correctionError}</Alert>}
      {correction && (
        <CorrectionBanner
          correction={correction}
          isRevoking={rowAction?.certificate.id === correction.original.id}
          onRevokeOriginal={revokeOriginal}
          replacement={replacement}
          replacementConfirmed={issuanceState === "confirmed"}
        />
      )}
      {runInBackground && (
        <Alert action={<Button onClick={() => (isIssuing ? setIssuanceHidden(false) : updateRowAction({ hidden: false }))} size="sm">Show progress</Button>} live="status">{runInBackground}</Alert>
      )}

      <Block aria-labelledby="issue-title">
        <BlockHeader id="issue-title" title={isReissuing ? "Issue the corrected certificate" : "Issue a certificate"} />
        {isLoadingData ? (
          <Skeleton className="h-72 w-full" />
        ) : students.length === 0 ? (
          <EmptyState action={<ButtonLink href="/institution/students" variant="primary">Go to Students</ButtonLink>} className="border-y border-line" drawing="students" title="Add a student first">A certificate is always issued to one of your students.</EmptyState>
        ) : (
          <div className="grid items-start gap-x-11 gap-y-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <form className="grid gap-x-4 gap-y-5 sm:grid-cols-2" noValidate onSubmit={handleSubmit}>
              <Field
                className="sm:col-span-2"
                error={problems.studentId}
                hint={isReissuing ? "A corrected certificate goes to the same student as the original." : studentSearch.trim() ? `${matching.length} of ${students.length} students match.` : undefined}
                id="certificate-student"
                label="Student"
              >
                {(control) => (
                  <div className="flex flex-col gap-2">
                    {students.length > 20 && !isReissuing && <SearchInput label="Find a student" onValueChange={setStudentSearch} placeholder="Find by name or student number" value={studentSearch} />}
                    <Select
                      {...control}
                      disabled={isReissuing}
                      onChange={(event) => {
                        const student = students.find((item) => item.id === event.target.value);
                        updateForm("studentId", event.target.value);
                        if (student) updateForm("programName", student.programName);
                      }}
                      value={form.studentId}
                    >
                      <option value="">Select a student</option>
                      {/* The chosen one stays in the list while searching for another. */}
                      {students.filter((student) => student.id === form.studentId || matching.includes(student)).map((student) => <option key={student.id} value={student.id}>{student.fullName} ({student.studentNumber})</option>)}
                      {/* The corrected student may be missing from the list (it is read up to 2,000 students). */}
                      {isReissuing && correction?.original.studentId && !students.some((student) => student.id === correction.original.studentId) && (
                        <option value={correction.original.studentId}>{correction.request.student.fullName} ({correction.request.student.studentNumber})</option>
                      )}
                    </Select>
                  </div>
                )}
              </Field>
              <TemplatePicker
                disabled={isBusy}
                loadError={templatesError}
                onChange={(templateId) => { setChosenTemplateId(templateId); setTemplateProblem(null); }}
                templates={templateChoices?.templates ?? null}
                value={selectedTemplateId}
              />
              {text("certificateType", "Certificate type", { className: "sm:col-span-2", placeholder: "Bachelor of Science (Honours)" })}
              {text("programName", "Programme")}
              {text("classification", "Classification", { optional: true })}
              {text("issueDate", "Issue date", { type: "date" })}
              {text("graduationDate", "Graduation date", { type: "date", optional: true })}

              <div className="flex flex-col gap-4 sm:col-span-2">
                {templateProblem && <TemplateProblem message={templateProblem.message} templateId={templateProblem.templateId} />}
                {/* Refused before anything was saved. Once it is saved, the dialog says what happened. */}
                {issuanceError && !createdCertificate && <Alert tone="danger">{issuanceError}</Alert>}
                <Button className="self-start rounded-none! max-md:w-full" disabled={isBusy} loading={isIssuing} loadingText="Issuing certificate…" size="xl" type="submit" variant="primary">Create and issue certificate</Button>
                <p className="text-body-sm text-neutral-600">It costs nothing on the test network. Nothing is sent before you approve it in MetaMask.</p>
              </div>
            </form>
            {templateChoices && profile ? (
              <IssuancePreview
                choices={templateChoices}
                form={form}
                profile={profile}
                student={students.find((student) => student.id === form.studentId)}
                templateId={selectedTemplateId}
              />
            ) : !templatesError && <Skeleton className="aspect-[1.3] w-full rounded-none" />}
          </div>
        )}
      </Block>

      <IssuedCertificates
        certificates={certificates}
        checkingStatusId={checkingStatusId}
        error={listError}
        isBusy={isBusy}
        isRefreshing={isRefreshing}
        onCheckStatus={(certificate) => void handleCheckStatus(certificate)}
        onPreview={(certificate) => setPreviewCertificateId(certificate.id)}
        onRefresh={() => void refreshCertificates()}
        onRetry={(certificate) => void handleRetry(certificate)}
        onRevoke={(certificate) => openRevoke(certificate)}
        total={certificatesTotal}
      />

      {progressIsOpen && (
        <OnChainProgressDialog
          closeLabel="Done"
          error={issuanceError}
          extra={createdCertificate && issuanceError ? <span className="mt-1 block">Saved certificate ID: <span className="font-mono">{createdCertificate.certificateUid}</span></span> : null}
          message={issuanceMessage}
          onClose={() => setIssuanceHidden(true)}
          onRetry={createdCertificate && issuanceState !== "timed-out" ? () => void handleRetry(createdCertificate) : undefined}
          onView={createdCertificate ? () => { setIssuanceHidden(true); setPreviewCertificateId(createdCertificate.id); } : undefined}
          phase={issuanceState}
          saved={createdCertificate !== null}
          subject={issuanceSubject}
          transactionHash={transactionHash}
          txType="ISSUE"
        />
      )}
      {rowAction?.phase === "form" ? (
        <RevokeDialog
          certificate={rowAction.certificate}
          onClose={() => setRowAction(null)}
          onConfirm={() => void handleRevoke()}
          onReasonChange={(reason) => updateRowAction({ reason, reasonError: "" })}
          reason={rowAction.reason}
          reasonError={rowAction.reasonError}
        />
      ) : rowAction && !rowAction.hidden && (
        <OnChainProgressDialog
          error={rowAction.error}
          message={rowAction.message}
          onClose={() => (isBusyPhase(rowAction.phase) ? updateRowAction({ hidden: true }) : setRowAction(null))}
          onRetry={rowAction.saved && (rowAction.phase === "failed" || rowAction.phase === "cancelled") ? () => void handleRetry(rowAction.certificate) : undefined}
          phase={rowAction.phase}
          saved={rowAction.saved}
          subject={subjectOf(rowAction.certificate)}
          transactionHash={rowAction.transactionHash}
          txType={rowAction.txType}
        />
      )}
      {previewCertificateId && <CertificatePreviewDialog certificateId={previewCertificateId} onClose={() => setPreviewCertificateId("")} />}
    </div>
  );
}

/**
 * Shown while correcting a certificate: which certificate is being corrected, then (once the replacement exists)
 * the prompt to revoke the original, and finally that the correction is complete.
 */
function CorrectionBanner({ correction, replacement, replacementConfirmed, isRevoking, onRevokeOriginal }: {
  correction: CorrectionContext;
  replacement: CertificateRecord | null;
  replacementConfirmed: boolean;
  isRevoking: boolean;
  onRevokeOriginal: () => void;
}) {
  const { request, original } = correction;
  const replacementUid = replacement?.certificateUid ?? request.replacement?.certificateUid;
  const returnTo = `/institution/certificates?correct=${encodeURIComponent(request.id)}`;
  const editStudentHref = `/institution/students?edit=${encodeURIComponent(original.studentId ?? "")}&returnTo=${encodeURIComponent(returnTo)}`;
  const needsRevocation = Boolean(replacementUid) && original.status === "ACTIVE";

  return (
    <section aria-label="Correction" className="flex flex-col gap-4 border-l-8 border-brass bg-white px-5 py-5 text-body md:px-6" data-correction-banner={request.stage}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <p className="text-h3">Correcting certificate <span className="font-mono text-body-sm font-normal break-all">{original.certificateUid}</span></p>
        <CorrectionStageBadge audience="institution" stage={request.stage} />
      </div>
      <div>
        <p className="mono-label mb-1.5 text-brass-dark">{request.student.fullName} ({request.student.studentNumber}) wrote</p>
        <p className="border-l-[3px] border-line pl-3.5 wrap-anywhere whitespace-pre-line">{request.requestDetails}</p>
      </div>

      {request.stage === "approved_awaiting_reissue" && !replacement && (
        <p className="text-neutral-700">
          The form below is filled in from the original certificate. If the student&apos;s name is what is wrong,{" "}
          <Link className="text-link rounded-sm font-semibold" href={editStudentHref}>edit student details first</Link>: certificates take the student&apos;s current details when issued.
        </p>
      )}
      {(request.stage === "pending" || request.stage === "rejected") && (
        <p className="font-semibold">This request is not approved, so no corrected certificate can be issued for it.</p>
      )}

      {needsRevocation && (
        <div className="flex flex-col items-start gap-3 border border-warning-300 bg-warning-50 p-4 text-warning-900" data-revoke-original-prompt="">
          <p className="text-h3">Now revoke the original certificate</p>
          <p className="text-[15px]/[23px]">
            The corrected certificate <span className="font-mono text-code break-all">{replacementUid}</span> is issued.
            {replacement && !replacementConfirmed ? " Its on-chain step is not confirmed yet; you may want to finish that first." : ""}{" "}
            Revoke the original so that only the corrected certificate is valid. You confirm and sign the revocation as usual.
          </p>
          <Button disabled={isRevoking} onClick={onRevokeOriginal} variant="destructive">Revoke the original certificate</Button>
        </div>
      )}
      {request.stage === "completed" && <p className="flex flex-wrap items-center gap-2 font-semibold"><StatusPill set="correction" value="completed" />Correction completed: the corrected certificate is issued and the original is revoked.</p>}

      <p><Link className="text-link rounded-sm font-semibold" href={`/institution/corrections?request=${encodeURIComponent(request.id)}`}>Back to the correction request</Link></p>
    </section>
  );
}
