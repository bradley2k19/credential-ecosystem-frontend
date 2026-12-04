"use client";

import { clsx } from "clsx";
import { ChevronLeft, Download, Lock, Monitor } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { memo, useDeferredValue, useEffect, useMemo, useState } from "react";
import { CertificateExportFeedback, useCertificateExport } from "@/components/certificate/CertificateExport";
import { DrawingFailure, ErrorBoundary } from "@/components/ErrorBoundary";
import type { CertificateLayout } from "@/components/certificate/CertificateRenderer";
import { ScaledCertificate } from "@/components/certificate/ScaledCertificate";
import { SectionContent, SettingsSection } from "@/components/templates/EditorSections";
import { useUnsavedChangesGuard } from "@/components/templates/useUnsavedChangesGuard";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Checkbox } from "@/components/ui/Checkbox";
import { Select } from "@/components/ui/Select";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { useInstitutionProfile } from "@/context/InstitutionProfileContext";
import {
  createInstitutionTemplate,
  getInstitutionStudents,
  getInstitutionTemplate,
  getSignatories,
  getTemplateOptions,
  setDefaultInstitutionTemplate,
  setInstitutionTemplateArchived,
  updateInstitutionTemplate,
  type CertificateTemplateRecord,
  type InstitutionProfileDetails,
  type Signatory,
  type StudentRecord,
  type TemplateOptions,
} from "@/lib/api";
import { buildPreviewSnapshot, normalizeDesign, pageSizeMm, type CertificateRenderData, type RenderSnapshot, type TemplateDesign } from "@/lib/certificateDesign";
import { certificatePdfFileName } from "@/lib/certificatePdf";
import {
  SECTIONS,
  TEMPLATE_NAME_MAX_LENGTH,
  describeIssue,
  designFromStarter,
  patchDesign,
  problemsFromServerMessage,
  renderableDesign,
  sampleRenderData,
  studentRenderData,
  validateDesign,
  validateTemplateName,
  type DesignIssue,
  type DesignSectionKey,
  type NameLength,
  type SectionId,
  type ServerProblems,
} from "@/lib/templateEditor";

const fitPill = "rounded-full border px-3 py-1 text-code font-semibold";
const STUDENT_PREVIEW_LIMIT = 100;
const TEMPLATES_PATH = "/institution/templates";

interface SavedState {
  name: string;
  design: TemplateDesign;
  isDefault: boolean;
}

interface LoadedTemplate {
  options: TemplateOptions;
  signatories: Signatory[];
  template: CertificateTemplateRecord | null;
  initial: SavedState;
}

function errorText(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

/**
 * The template editor for a new template (from a starter) or an existing one. Loads the options, the active
 * signatories and the template, then hands them to the workspace. Nothing is saved until the user saves.
 */
export function TemplateEditor({ templateId, starterId }: { templateId?: string; starterId?: string }) {
  const { profile, error: profileError } = useInstitutionProfile();
  const [loaded, setLoaded] = useState<LoadedTemplate | null>(null);
  const [loadError, setLoadError] = useState("");
  // Incremented by "Reload last saved version" after the editor failed to draw, to load everything again.
  const [loadCount, setLoadCount] = useState(0);

  useEffect(() => {
    let active = true;
    void Promise.all([getTemplateOptions(), getSignatories(), templateId ? getInstitutionTemplate(templateId) : Promise.resolve(null)])
      .then(([options, signatoryResponse, template]) => {
        if (!active) return;
        const signatories = signatoryResponse.signatories;
        let initial: SavedState;
        if (template) {
          initial = { name: template.name, design: template.design, isDefault: template.isDefault };
        } else {
          const starter = options.starters.find((item) => item.id === starterId) ?? options.starters.find((item) => item.id === "classic") ?? options.starters[0];
          initial = {
            name: `${starter.name} template`,
            design: designFromStarter(starter.design, signatories.map((signatory) => signatory.id), options.limits.maxSignatories),
            isDefault: false,
          };
        }
        setLoaded({ options, signatories, template, initial });
      })
      .catch((requestError: unknown) => { if (active) setLoadError(errorText(requestError, "The template could not be loaded.")); });
    return () => { active = false; };
  }, [templateId, starterId, loadCount]);

  function reloadSaved() {
    setLoaded(null);
    setLoadError("");
    setLoadCount((count) => count + 1);
  }

  const error = loadError || profileError;
  if (error) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-5 lg:p-12">
        <ErrorState className="w-full" onRetry={profileError ? undefined : reloadSaved} title="The template could not be loaded">{error}</ErrorState>
        <Link className="text-link rounded-sm font-semibold" href={TEMPLATES_PATH}>Back to templates</Link>
      </div>
    );
  }
  if (!loaded || !profile) {
    return (
      <div className="flex h-dvh flex-col max-lg:h-auto" role="status">
        <span className="sr-only">Loading the template editor</span>
        <div className="flex h-(--topbar-height) shrink-0 items-center gap-4 border-b border-line bg-white px-4 max-lg:hidden"><Skeleton className="h-4 w-24" /><Skeleton className="h-6 w-56" /></div>
        <div className="flex min-h-0 flex-1 max-lg:hidden">
          <div className="flex w-(--editor-panel-width) flex-col gap-5 border-r border-line bg-white p-5">{[0, 1, 2, 3, 4, 5, 6, 7, 8].map((row) => <Skeleton className="h-5 w-3/5" key={row} />)}</div>
          <div className="flex-1 p-10"><Skeleton className="mx-auto aspect-[1.414] max-h-full w-full max-w-4xl rounded-none" /></div>
        </div>
      </div>
    );
  }
  return (
    <ErrorBoundary
      fallback={({ error: drawError }) => (
        <DrawingFailure error={drawError} title="The editor could not be drawn">
          <Button onClick={reloadSaved} variant="primary">Reload last saved version</Button>
          <ButtonLink href={TEMPLATES_PATH}>Back to templates</ButtonLink>
        </DrawingFailure>
      )}
      name="template editor"
      resetKeys={[loadCount]}
    >
      <EditorWorkspace key={loadCount} loaded={loaded} profile={profile} templateId={templateId} />
    </ErrorBoundary>
  );
}

function EditorWorkspace({ loaded, profile, templateId }: { loaded: LoadedTemplate; profile: InstitutionProfileDetails; templateId?: string }) {
  const router = useRouter();
  const { options, signatories } = loaded;
  const isNew = !templateId;

  // One typed design state; every change goes through patchDesign.
  const [saved, setSaved] = useState<SavedState>(loaded.initial);
  const [name, setName] = useState(loaded.initial.name);
  const [design, setDesign] = useState<TemplateDesign>(loaded.initial.design);
  const [useAsDefault, setUseAsDefault] = useState(loaded.initial.isDefault);
  const [isArchived, setIsArchived] = useState(loaded.template?.isArchived ?? false);
  const [openSections, setOpenSections] = useState<SectionId[]>(["page"]);
  const [attemptedSave, setAttemptedSave] = useState(false);
  const [serverProblems, setServerProblems] = useState<ServerProblems | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [saveNotice, setSaveNotice] = useState("");
  const [archiveError, setArchiveError] = useState("");

  const [previewChoice, setPreviewChoice] = useState<NameLength | "student">("long");
  const [students, setStudents] = useState<StudentRecord[] | null>(null);
  const [studentTotal, setStudentTotal] = useState(0);
  const [studentsError, setStudentsError] = useState("");
  const [studentId, setStudentId] = useState("");
  const [layout, setLayout] = useState<CertificateLayout | null>(null);
  const exporter = useCertificateExport();

  const readOnly = isArchived;
  const isDirty = name !== saved.name || useAsDefault !== saved.isDefault || JSON.stringify(design) !== JSON.stringify(saved.design);
  useUnsavedChangesGuard(isDirty);

  // Validation: instant client checks, plus whatever the server reported for the last save.
  const clientIssues = validateDesign(design, options, signatories.map((signatory) => signatory.id));
  const issues: DesignIssue[] = [
    ...clientIssues,
    ...(serverProblems?.issues ?? []).filter((issue) => !clientIssues.some((client) => client.path === issue.path && client.message === issue.message)),
  ];
  const nameProblem = validateTemplateName(name);
  const nameError = nameProblem || serverProblems?.nameError || "";
  const messagesFor = (path: string) => Array.from(new Set(issues.filter((issue) => issue.path === path).map((issue) => issue.message)));
  const summaryLines = [
    ...(attemptedSave || serverProblems?.nameError ? (nameError ? [{ text: nameError, section: null }] : []) : []),
    ...(attemptedSave ? issues : serverProblems?.issues ?? []).map((issue) => ({ text: describeIssue(issue), section: issue.section })),
    ...(serverProblems?.general ?? []).map((text) => ({ text, section: null })),
  ];

  function openSectionsOf(list: DesignIssue[]) {
    const ids = list.map((issue) => issue.section).filter((section): section is SectionId => section !== null);
    setOpenSections((current) => Array.from(new Set([...current, ...ids])));
  }

  function update<S extends DesignSectionKey>(section: S, patch: Partial<TemplateDesign[S]>) {
    setDesign((current) => patchDesign(current, section, patch));
    setJustSaved(false);
    // A server message about this part of the design no longer applies once it changes.
    setServerProblems((current) => current && { ...current, issues: current.issues.filter((issue) => !issue.path.startsWith(`design.${section}`) && issue.path !== "design") });
  }

  function toggleSection(id: SectionId) {
    setOpenSections((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  function showSection(id: SectionId) {
    setOpenSections((current) => (current.includes(id) ? current : [...current, id]));
    requestAnimationFrame(() => document.getElementById(`section-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  async function handleSave() {
    if (readOnly || isSaving) return;
    setAttemptedSave(true);
    setJustSaved(false);
    setSaveNotice("");
    if (nameProblem || clientIssues.length > 0) {
      openSectionsOf(clientIssues);
      return;
    }
    setIsSaving(true);
    setServerProblems(null);
    try {
      const payload = { name: name.trim(), design };
      const record = templateId ? await updateInstitutionTemplate(templateId, payload) : await createInstitutionTemplate(payload);
      let isDefault = record.isDefault;
      if (useAsDefault !== record.isDefault) {
        try {
          await setDefaultInstitutionTemplate(useAsDefault ? record.id : null);
          isDefault = useAsDefault;
        } catch (defaultError) {
          setSaveNotice(`The template was saved, but the default template could not be changed: ${errorText(defaultError, "please try again")}`);
        }
      }
      const next = { name: record.name, design: record.design, isDefault };
      setSaved(next);
      setName(next.name);
      setDesign(next.design);
      setUseAsDefault(isDefault);
      setAttemptedSave(false);
      if (!templateId) {
        router.replace(`${TEMPLATES_PATH}/${record.id}`);
        return;
      }
      setJustSaved(true);
    } catch (saveError) {
      const problems = problemsFromServerMessage(errorText(saveError, "The template could not be saved. Please try again."));
      setServerProblems(problems);
      openSectionsOf(problems.issues);
    } finally {
      setIsSaving(false);
    }
  }

  function handleReset() {
    if (!window.confirm("Discard your unsaved changes and go back to the last saved version?")) return;
    setName(saved.name);
    setDesign(saved.design);
    setUseAsDefault(saved.isDefault);
    setServerProblems(null);
    setAttemptedSave(false);
  }

  async function handleUnarchive() {
    if (!templateId) return;
    setArchiveError("");
    try {
      const record = await setInstitutionTemplateArchived(templateId, false);
      setIsArchived(record.isArchived);
    } catch (unarchiveError) {
      setArchiveError(errorText(unarchiveError, "The template could not be unarchived."));
    }
  }

  function choosePreview(choice: NameLength | "student") {
    setPreviewChoice(choice);
    if (choice !== "student" || students !== null) return;
    setStudentsError("");
    void getInstitutionStudents(1, STUDENT_PREVIEW_LIMIT)
      .then((response) => {
        setStudents(response.students);
        setStudentTotal(response.pagination.total);
        setStudentId(response.students[0]?.id ?? "");
      })
      .catch((requestError: unknown) => setStudentsError(errorText(requestError, "Your students could not be loaded.")));
  }

  // The preview follows a deferred copy of the design, so typing and dragging stay responsive while it redraws.
  // Its inputs are memoised, so the memoised preview pane only redraws when the deferred design or the
  // preview data actually change, not on every keystroke elsewhere in the editor.
  const deferredRawDesign = useDeferredValue(design);
  const deferredDesign = useMemo(() => renderableDesign(deferredRawDesign, saved.design), [deferredRawDesign, saved.design]);
  const templateRef = { id: templateId ?? null, name: name.trim() || "Untitled template" };
  const previewTemplate = useMemo(() => ({ id: templateId ?? null, name: "Preview" }), [templateId]);
  const previewSnapshot = useMemo(() => buildPreviewSnapshot(deferredDesign, profile, signatories, previewTemplate), [deferredDesign, profile, signatories, previewTemplate]);
  const student = students?.find((item) => item.id === studentId);
  const previewData = useMemo(
    () => (previewChoice === "student" && student ? studentRenderData(options, student) : sampleRenderData(options, previewChoice === "student" ? "long" : previewChoice)),
    [options, previewChoice, student],
  );
  const [previewAttempt, setPreviewAttempt] = useState(0);

  /** "Reset preview": back to the default sample data, and draw again. */
  function resetPreview() {
    setPreviewChoice("long");
    setLayout(null);
    setPreviewAttempt((attempt) => attempt + 1);
  }

  /** "Reload last saved version": discard unsaved changes (after asking) and draw the saved design again. */
  function reloadSavedVersion() {
    if (isDirty && !window.confirm("Discard your unsaved changes and go back to the last saved version?")) return;
    setName(saved.name);
    setDesign(saved.design);
    setUseAsDefault(saved.isDefault);
    setServerProblems(null);
    setAttemptedSave(false);
    setPreviewAttempt((attempt) => attempt + 1);
  }

  function handleDownload() {
    void exporter.runExport({
      snapshot: buildPreviewSnapshot(renderableDesign(design, saved.design), profile, signatories, templateRef),
      data: previewData,
      fileName: certificatePdfFileName(`${templateRef.name} sample`, previewData.certificateUid),
    });
  }

  const sectionProps = { design, update, messagesFor, options, profile, signatories };

  return (
    <>
      <div className="mx-auto flex max-w-xl flex-col items-start gap-4 border-t-2 border-charcoal pt-6 lg:hidden" data-testid="template-editor-narrow">
        <Monitor aria-hidden="true" className="size-9" strokeWidth={1.6} />
        <h1 className="page-title">Please use a larger screen to edit templates</h1>
        <p className="text-[17px]/[26px] text-neutral-700">The editor needs at least 1024 pixels of width to show the settings and the certificate side by side. Your templates are safe; you can still view them and download sample PDFs.</p>
        <ButtonLink className="rounded-none!" href={TEMPLATES_PATH} size="lg" variant="primary">Back to templates</ButtonLink>
      </div>

      {/* relative + overflow-hidden: nothing inside the editor can make the page taller than the window. */}
      <div className="relative hidden h-dvh min-h-[560px] flex-col overflow-hidden lg:flex" data-testid="template-editor">
        <header className="relative shrink-0 border-b border-line bg-white px-4 py-2.5">
          {/* The name of the template stands in its place for people who see the page. */}
          <h1 className="sr-only">{isNew ? "New template" : "Edit template"}</h1>
          <div className="flex min-h-10 flex-wrap items-center gap-x-3 gap-y-2">
            <Link className="text-link inline-flex items-center gap-1 rounded-sm text-body-sm font-semibold" href={TEMPLATES_PATH}><ChevronLeft aria-hidden="true" className="size-4" />Templates</Link>
            <span aria-hidden="true" className="h-6 w-px bg-line" />
            <div className="w-64 min-w-40 xl:w-80">
              <label className="sr-only" htmlFor="template-name">Template name</label>
              <input
                aria-describedby={nameError ? "template-name-error" : undefined}
                aria-invalid={Boolean(nameError)}
                className={clsx("w-full rounded-md border px-2.5 py-1.5 text-h3 hover:border-neutral-300 focus:border-brand-600 focus-visible:outline-offset-0 disabled:bg-neutral-50", nameError ? "border-danger-700" : "border-neutral-100")}
                disabled={readOnly}
                id="template-name"
                maxLength={TEMPLATE_NAME_MAX_LENGTH}
                onChange={(event) => {
                  setName(event.target.value);
                  setJustSaved(false);
                  setServerProblems((current) => current && { ...current, nameError: "" });
                }}
                placeholder="Template name"
                value={name}
              />
              {nameError && <p className="mt-0.5 text-code text-danger-700" id="template-name-error">{nameError}</p>}
            </div>
            <span aria-live="polite" className={clsx("flex items-center gap-1.5 text-code", isDirty || isNew ? "font-semibold text-warning-700" : "text-success-700")}>
              <span aria-hidden="true" className={clsx("size-2 rounded-full", isDirty || isNew ? "bg-warning-600" : "bg-success-600")} />
              {isNew ? "Not saved yet" : isDirty ? "Unsaved changes" : justSaved ? "Saved" : "All changes saved"}
            </span>
            <div className="ml-auto flex flex-wrap items-center gap-2.5">
              <Button disabled={!isDirty || readOnly || isSaving} onClick={handleReset} variant="ghost">Reset changes</Button>
              <Button icon={<Download aria-hidden="true" className="size-4" />} loading={exporter.isExporting} loadingText="Preparing PDF…" onClick={handleDownload}>Download sample PDF</Button>
              <Checkbox checked={useAsDefault} className="px-1" disabled={readOnly} onChange={(event) => { setUseAsDefault(event.target.checked); setJustSaved(false); }}>Use as my default template</Checkbox>
              <Button disabled={readOnly || (!isNew && !isDirty)} loading={isSaving} loadingText="Saving…" onClick={() => void handleSave()} variant="primary">Save</Button>
            </div>
          </div>
          <CertificateExportFeedback failure={exporter.failure} result={exporter.result} />
          {saveNotice && <Alert className="mt-2" live="status" tone="warning">{saveNotice}</Alert>}
        </header>

        {readOnly && (
          <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-warning-300 bg-warning-50 px-4 py-2.5 text-body-sm text-warning-900">
            <Lock aria-hidden="true" className="size-4 shrink-0" />
            <p className="flex-1">This template is archived, so it opens read-only and cannot be used for new certificates. Unarchive it to edit or use it again.</p>
            <Button onClick={() => void handleUnarchive()} size="sm">Unarchive</Button>
            {archiveError && <p className="basis-full font-semibold text-danger-700" role="alert">{archiveError}</p>}
          </div>
        )}

        <div className="grid min-h-0 flex-1 grid-cols-[var(--editor-panel-width)_minmax(0,1fr)]">
          <aside aria-label="Template settings" className="relative flex min-h-0 flex-col border-r border-line bg-white">
            <div className="relative min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]">
            {!isNew && !readOnly && <p className="border-b border-line px-[18px] py-3 text-code text-neutral-600">Changes affect only certificates you issue from now on. Certificates already issued keep their own design.</p>}
            {summaryLines.length > 0 && (
              <div className="m-3 rounded-lg border-2 border-danger-700 bg-white p-3.5 text-body-sm text-danger-900" role="alert">
                <p className="font-semibold">{serverProblems ? "The template could not be saved:" : "Fix these problems before saving:"}</p>
                <ul className="mt-1.5 list-disc space-y-1 pl-5">
                  {summaryLines.map((line, index) => (
                    <li key={`${index}-${line.text}`}>
                      {line.section
                        ? <button className="rounded-sm text-left underline underline-offset-2 hover:decoration-2" onClick={() => showSection(line.section!)} type="button">{line.text}</button>
                        : line.text}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <fieldset className="min-w-0" disabled={readOnly}>
              {SECTIONS.map((section) => (
                <SettingsSection
                  id={section.id}
                  isOpen={openSections.includes(section.id)}
                  key={section.id}
                  onToggle={() => toggleSection(section.id)}
                  problemCount={issues.filter((issue) => issue.section === section.id).length}
                  title={section.title}
                >
                  <SectionContent id={section.id} {...sectionProps} />
                </SettingsSection>
              ))}
            </fieldset>
            </div>
            <p className="flex shrink-0 gap-2 border-t-2 border-charcoal bg-paper-2 px-[18px] py-3 text-code text-neutral-700" data-qr-notice=""><Lock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />The QR code, certificate ID and verification link are always on the certificate and cannot be removed.</p>
          </aside>

          <section aria-label="Preview" className="relative flex min-h-0 flex-col overflow-y-auto bg-neutral-100 [scrollbar-gutter:stable]">
            <div className="sticky top-0 z-10 flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-paper px-5 py-2">
              <label className="flex items-center gap-2.5 text-body-sm font-semibold">
                Preview with
                <Select className="w-64 font-normal" onChange={(event) => choosePreview(event.target.value as NameLength | "student")} value={previewChoice}>
                  <option value="short">Sample data, short name</option>
                  <option value="long">Sample data, long name</option>
                  <option value="veryLong">Sample data, very long name</option>
                  <option value="student">One of my students</option>
                </Select>
              </label>
              {previewChoice === "student" && (
                studentsError ? <span className="text-body-sm text-danger-700">{studentsError}</span>
                  : students === null ? <span className="text-body-sm text-neutral-600">Loading students…</span>
                    : students.length === 0 ? <span className="text-body-sm text-neutral-600">You have no students yet, so sample data is shown.</span>
                      : (
                        <label className="flex items-center gap-2.5 text-body-sm font-semibold">
                          Student
                          <Select className="w-64 font-normal" onChange={(event) => setStudentId(event.target.value)} value={studentId}>
                            {students.map((item) => <option key={item.id} value={item.id}>{item.fullName} ({item.studentNumber})</option>)}
                          </Select>
                          {studentTotal > students.length && <span className="text-code font-normal text-neutral-600">Your {students.length} most recent students</span>}
                        </label>
                      )
              )}
              <div className="ml-auto"><FitStatus layout={layout} /></div>
            </div>
            <div className="flex-1 p-5 xl:p-7">
            {/* Only the preview is inside this boundary: if drawing fails, the settings panel keeps working,
                and any change to the design or the preview data tries to draw it again. */}
            <ErrorBoundary
              fallback={({ error: drawError }) => (
                <DrawingFailure error={drawError} title="The preview could not be drawn">
                  <Button onClick={resetPreview}>Reset preview</Button>
                  <Button onClick={reloadSavedVersion} variant="primary">Reload last saved version</Button>
                </DrawingFailure>
              )}
              name="certificate preview"
              resetKeys={[previewSnapshot, previewData, previewAttempt]}
            >
              <PreviewPane data={previewData} key={previewAttempt} onLayout={setLayout} snapshot={previewSnapshot} />
            </ErrorBoundary>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

/**
 * The scaled certificate, fitted to the preview column's width and to the window's height. Memoised: it only
 * redraws when its snapshot or data change (both are memoised by the editor).
 */
const PreviewPane = memo(function PreviewPane({ snapshot, data, onLayout }: {
  snapshot: RenderSnapshot;
  data: CertificateRenderData;
  onLayout: (layout: CertificateLayout) => void;
}) {
  const page = pageSizeMm(normalizeDesign(snapshot.design).page);
  return (
    <div className="mx-auto" data-testid="certificate-preview" style={{ maxWidth: `calc((100dvh - 11.5rem) * ${page.width / page.height})` }}>
      <ScaledCertificate data={data} onLayout={onLayout} snapshot={snapshot} />
    </div>
  );
});

/** The renderer's auto-fit result, as a pill: it fits, the reduced size, or a warning when it still overflows. */
function FitStatus({ layout }: { layout: CertificateLayout | null }) {
  if (!layout) return null;
  if (layout.overflow) {
    return <p className={clsx(fitPill, "border-danger-700 bg-danger-50 text-danger-700")} role="alert">This content does not fit the page. Shorten the text, remove a signatory or reduce sizes.</p>;
  }
  if (layout.fontScale < 1) return <p className={clsx(fitPill, "border-warning-300 bg-warning-50 text-warning-700")} role="status">Text reduced to {Math.round(layout.fontScale * 100)}% to fit the page</p>;
  return <p className={clsx(fitPill, "border-success-100 bg-success-50 text-success-700")}>Fits the page</p>;
}
