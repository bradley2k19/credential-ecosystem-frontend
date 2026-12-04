"use client";

import { Download, Plus } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { CertificateExportFeedback, useCertificateExport } from "@/components/certificate/CertificateExport";
import type { CertificateLayout } from "@/components/certificate/CertificateRenderer";
import { ScaledCertificate } from "@/components/certificate/ScaledCertificate";
import { CloneTemplateDialog, NewTemplateDialog, TemplateActionDialog, type StatusAction } from "@/components/templates/TemplateDialogs";
import { Alert } from "@/components/ui/Alert";
import { Block, BlockHeader } from "@/components/ui/Block";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Checkbox } from "@/components/ui/Checkbox";
import { Field } from "@/components/ui/Field";
import { Accent, PageHeader } from "@/components/ui/PageHeader";
import { Select } from "@/components/ui/Select";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { StatusPill } from "@/components/ui/StatusPill";
import { useInstitutionProfile } from "@/context/InstitutionProfileContext";
import {
  getInstitutionTemplates,
  getSignatories,
  getTemplateOptions,
  setDefaultInstitutionTemplate,
  setInstitutionTemplateArchived,
  type CertificateTemplateRecord,
  type InstitutionProfileDetails,
  type Signatory,
  type TemplateOptions,
} from "@/lib/api";
import { buildPreviewSnapshot, type CertificateRenderData, type RenderSnapshot, type TemplateDesign } from "@/lib/certificateDesign";
import { certificatePdfFileName } from "@/lib/certificatePdf";
import { formatDayShort } from "@/lib/format";
import { MAX_ACTIVE_TEMPLATES, designFromStarter, sampleRenderData, type NameLength } from "@/lib/templateEditor";

interface PreviewControls {
  nameLength: NameLength;
  pageSize: "" | TemplateDesign["page"]["size"];
  orientation: "" | TemplateDesign["page"]["orientation"];
}

/** Preview-only overrides of page size and orientation for the starter gallery; nothing is saved. */
function withPageOverrides(design: TemplateDesign, controls: PreviewControls): TemplateDesign {
  if (!controls.pageSize && !controls.orientation) return design;
  return { ...design, page: { size: controls.pageSize || design.page.size, orientation: controls.orientation || design.page.orientation } };
}

const doneText: Record<StatusAction, (name: string) => string> = {
  setDefault: (name) => `“${name}” is now your default template.`,
  clearDefault: () => "You have no default template now. Certificates use the built-in Classic design.",
  archive: (name) => `“${name}” was archived.`,
  unarchive: (name) => `“${name}” was unarchived.`,
};

/** The Templates page: the institution's templates with their actions, then the starter layouts. */
export function TemplateManager() {
  const { profile, error: profileError, refreshProfile } = useInstitutionProfile();
  const [options, setOptions] = useState<TemplateOptions | null>(null);
  const [signatories, setSignatories] = useState<Signatory[]>([]);
  const [templates, setTemplates] = useState<CertificateTemplateRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [showArchived, setShowArchived] = useState(false);
  const [notice, setNotice] = useState("");
  const [pendingAction, setPendingAction] = useState<{ action: StatusAction; template: CertificateTemplateRecord } | null>(null);
  const [cloneSource, setCloneSource] = useState<CertificateTemplateRecord | null>(null);
  const [isChoosingStarter, setIsChoosingStarter] = useState(false);
  const [controls, setControls] = useState<PreviewControls>({ nameLength: "long", pageSize: "", orientation: "" });

  useEffect(() => {
    let active = true;
    void Promise.all([getTemplateOptions(), getSignatories(), getInstitutionTemplates(true)])
      .then(([loadedOptions, loadedSignatories, loadedTemplates]) => {
        if (!active) return;
        setOptions(loadedOptions);
        setSignatories(loadedSignatories.signatories);
        setTemplates(loadedTemplates.templates);
      })
      .catch((requestError: unknown) => {
        if (active) setLoadError(requestError instanceof Error ? requestError.message : "Templates could not be loaded.");
      })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [attempt]);

  async function reloadTemplates() {
    setTemplates((await getInstitutionTemplates(true)).templates);
  }

  async function runStatusAction(action: StatusAction, template: CertificateTemplateRecord) {
    if (action === "setDefault") await setDefaultInstitutionTemplate(template.id);
    else if (action === "clearDefault") await setDefaultInstitutionTemplate(null);
    else await setInstitutionTemplateArchived(template.id, action === "archive");
    setNotice(doneText[action](template.name));
    await reloadTemplates();
  }

  const pageError = loadError || (profile ? "" : profileError);
  const activeCount = templates.filter((template) => !template.isArchived).length;
  const archivedCount = templates.length - activeCount;
  const atLimit = activeCount >= MAX_ACTIVE_TEMPLATES;
  const shown = templates.filter((template) => showArchived || !template.isArchived);
  const activeSignatoryIds = signatories.map((signatory) => signatory.id);
  const isReady = Boolean(options && profile) && !pageError;

  return (
    <div className="flex flex-col gap-9">
      <PageHeader
        actions={<Button className="rounded-none!" disabled={!isReady || atLimit} icon={<Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />} onClick={() => setIsChoosingStarter(true)} size="lg" variant="primary">New template</Button>}
        description="Certificate designs for your institution, drawn here with your logo, seal and signatories and a sample student. Each certificate keeps the design it was issued with."
        detail={!isLoading && !pageError ? `${activeCount} of ${MAX_ACTIVE_TEMPLATES} in use` : undefined}
        lines={["How your", <>certificates <Accent>look.</Accent></>]}
      />
      {atLimit && <Alert tone="warning">You have {MAX_ACTIVE_TEMPLATES} templates in use, the most there can be. Archive one to create another.</Alert>}
      {notice && <Alert tone="success">{notice}</Alert>}

      {pageError ? (
        <ErrorState onRetry={() => { setLoadError(""); setIsLoading(true); setAttempt((current) => current + 1); if (!profile) void refreshProfile(); }} title="The templates could not be loaded">{pageError}</ErrorState>
      ) : !options || !profile ? (
        <Block aria-busy="true">
          <BlockHeader title="Your templates" />
          <p className="sr-only" role="status">Loading the templates</p>
          {[0, 1].map((row) => <div className="grid gap-x-7 gap-y-4 border-t border-line py-6 md:grid-cols-[260px_minmax(0,1fr)]" key={row}><Skeleton className="aspect-[1.35] w-full rounded-none" /><div className="flex flex-col gap-4 pt-1"><Skeleton className="h-7 w-2/5" /><Skeleton className="h-3.5 w-1/3" /><Skeleton className="h-9 w-4/5" /></div></div>)}
        </Block>
      ) : (
        <>
          <Block aria-labelledby="own-title">
            <BlockHeader
              aside={archivedCount > 0 && <Checkbox checked={showArchived} onChange={(event) => setShowArchived(event.target.checked)}>Show archived ({archivedCount})</Checkbox>}
              id="own-title"
              title="Your templates"
            />
            {shown.length === 0 ? (
              <EmptyState
                action={templates.length === 0 ? <Button onClick={() => setIsChoosingStarter(true)} variant="primary">New template</Button> : <Button onClick={() => setShowArchived(true)}>Show archived</Button>}
                className="border-y border-line"
                drawing="certificate"
                title={templates.length === 0 ? "No templates yet" : "All your templates are archived"}
              >
                {templates.length === 0 ? "Until you make one, your certificates use the built-in Classic design." : "Certificates use the built-in Classic design until you unarchive one or make a new one."}
              </EmptyState>
            ) : (
              <ul className="border-b border-line">
                {shown.map((template, index) => (
                  <TemplateRow
                    activeSignatoryIds={activeSignatoryIds}
                    atLimit={atLimit}
                    index={index}
                    key={template.id}
                    onAction={(action) => { setNotice(""); setPendingAction({ action, template }); }}
                    onClone={() => { setNotice(""); setCloneSource(template); }}
                    options={options}
                    profile={profile}
                    signatories={signatories}
                    template={template}
                  />
                ))}
              </ul>
            )}
          </Block>

          <StarterGallery controls={controls} onControlsChange={setControls} options={options} profile={profile} signatories={signatories} />
        </>
      )}

      {pendingAction && (
        <TemplateActionDialog
          action={pendingAction.action}
          name={pendingAction.template.name}
          onClose={() => setPendingAction(null)}
          onConfirm={() => runStatusAction(pendingAction.action, pendingAction.template)}
        />
      )}
      {cloneSource && (
        <CloneTemplateDialog
          onClose={() => setCloneSource(null)}
          onCloned={(clone) => {
            setNotice(`Cloned as “${clone.name}”.`);
            void reloadTemplates();
          }}
          template={cloneSource}
        />
      )}
      {isChoosingStarter && options && profile && (
        <NewTemplateDialog onClose={() => setIsChoosingStarter(false)} options={options} profile={profile} signatories={signatories} />
      )}
    </div>
  );
}

function TemplateRow({ template, index, options, profile, signatories, activeSignatoryIds, atLimit, onAction, onClone }: {
  template: CertificateTemplateRecord;
  index: number;
  options: TemplateOptions;
  profile: InstitutionProfileDetails;
  signatories: Signatory[];
  activeSignatoryIds: string[];
  atLimit: boolean;
  onAction: (action: StatusAction) => void;
  onClone: () => void;
}) {
  const exporter = useCertificateExport();
  const snapshot = buildPreviewSnapshot(template.design, profile, signatories, { id: template.id, name: template.name });
  const data = sampleRenderData(options, "long");
  const hasInactiveSignatory = template.design.signatories.ids.some((id) => !activeSignatoryIds.includes(id));
  const which = <span className="sr-only"> {template.name}</span>;

  return (
    <li className="row-in grid items-start gap-x-7 gap-y-4 border-t border-line py-6 md:grid-cols-[260px_minmax(0,1fr)]" style={{ "--row": index } as CSSProperties}>
      <div className={template.isArchived ? "bg-paper-2 p-3 opacity-70" : "bg-paper-2 p-3"}><ScaledCertificate data={data} snapshot={snapshot} /></div>
      <div className="flex min-w-0 flex-col gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h3 className="display-heavy text-[30px]/[1.08] wrap-anywhere">{template.name}</h3>
            {template.isDefault && <StatusPill set="template" value="default" />}
            {template.isArchived && <StatusPill set="template" value="archived" />}
          </div>
          <p className="mt-1.5 font-mono text-code text-neutral-600">Edited {formatDayShort(template.updatedAt)}{template.isArchived ? " · read-only" : ""}</p>
          {hasInactiveSignatory && <p className="mt-1.5 text-body-sm font-semibold text-warning-700">Lists a signatory who is no longer active. Edit the template to remove them.</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href={`/institution/templates/${template.id}`} variant={template.isArchived ? "secondary" : "primary"}><span>{template.isArchived ? "Open" : "Edit"}{which}</span></ButtonLink>
          <Button disabled={atLimit} onClick={onClone} title={atLimit ? "Archive a template first" : undefined}><span>Clone{which}</span></Button>
          {!template.isArchived && (template.isDefault
            ? <Button onClick={() => onAction("clearDefault")}><span>Remove default{which}</span></Button>
            : <Button onClick={() => onAction("setDefault")}><span>Set as default{which}</span></Button>)}
          <Button icon={<Download aria-hidden="true" className="size-4" />} loading={exporter.isExporting} loadingText="Preparing PDF…" onClick={() => void exporter.runExport({ snapshot, data, fileName: certificatePdfFileName(`${template.name} sample`, data.certificateUid) })}><span>Download sample PDF{which}</span></Button>
          {template.isArchived
            ? <Button onClick={() => onAction("unarchive")} variant="ghost"><span>Unarchive{which}</span></Button>
            : <Button onClick={() => onAction("archive")} variant="ghost"><span>Archive{which}</span></Button>}
        </div>
        <CertificateExportFeedback failure={exporter.failure} result={exporter.result} />
      </div>
    </li>
  );
}

function StarterGallery({ options, profile, signatories, controls, onControlsChange }: {
  options: TemplateOptions;
  profile: InstitutionProfileDetails;
  signatories: Signatory[];
  controls: PreviewControls;
  onControlsChange: (controls: PreviewControls) => void;
}) {
  const data = sampleRenderData(options, controls.nameLength);
  const activeIds = signatories.map((signatory) => signatory.id);

  return (
    <Block aria-labelledby="starters-title">
      <BlockHeader description="Built-in designs that use your logo, seal, signatories and brand colour. Classic is used for certificates when you have no default template." id="starters-title" title="Start a new template" />
      <fieldset className="mb-6 flex flex-wrap items-end gap-3">
        <legend className="sr-only">Try the starters with other content (not saved)</legend>
        <Field className="max-md:w-full" id="preview-name-length" label="Sample name">
          {(control) => (
            <Select {...control} onChange={(event) => onControlsChange({ ...controls, nameLength: event.target.value as NameLength })} value={controls.nameLength}>
              <option value="short">Short</option>
              <option value="long">Long</option>
              <option value="veryLong">Very long</option>
            </Select>
          )}
        </Field>
        <Field className="max-md:flex-1" id="preview-page-size" label="Page size">
          {(control) => (
            <Select {...control} onChange={(event) => onControlsChange({ ...controls, pageSize: event.target.value as PreviewControls["pageSize"] })} value={controls.pageSize}>
              <option value="">As designed</option>
              <option value="A4">A4</option>
              <option value="LETTER">Letter</option>
            </Select>
          )}
        </Field>
        <Field className="max-md:flex-1" id="preview-orientation" label="Orientation">
          {(control) => (
            <Select {...control} onChange={(event) => onControlsChange({ ...controls, orientation: event.target.value as PreviewControls["orientation"] })} value={controls.orientation}>
              <option value="">As designed</option>
              <option value="landscape">Landscape</option>
              <option value="portrait">Portrait</option>
            </Select>
          )}
        </Field>
        <p className="pb-2.5 text-body-sm text-neutral-600">Only for these previews. Nothing is saved.</p>
      </fieldset>

      <div className="grid gap-x-8 gap-y-10 border-t border-line pt-6 lg:grid-cols-3">
        {options.starters.map((starter) => {
          const design = withPageOverrides(designFromStarter(starter.design, activeIds, options.limits.maxSignatories), controls);
          return (
            <StarterPreview
              data={data}
              description={starter.description}
              key={starter.id}
              name={starter.name}
              snapshot={buildPreviewSnapshot(design, profile, signatories, { id: null, name: starter.name })}
              starterId={starter.id}
            />
          );
        })}
      </div>
    </Block>
  );
}

function StarterPreview({ name, description, starterId, snapshot, data }: { name: string; description: string; starterId: string; snapshot: RenderSnapshot; data: CertificateRenderData }) {
  const [layout, setLayout] = useState<CertificateLayout | null>(null);
  const exporter = useCertificateExport();

  return (
    <article className="flex min-w-0 flex-col gap-4">
      <div className="bg-paper-2 p-3"><ScaledCertificate data={data} onLayout={setLayout} snapshot={snapshot} /></div>
      <div className="flex-1">
        <h3 className="display-heavy text-[26px]/[1.1]">{name}</h3>
        <p className="mt-1.5 text-[15px]/[23px] text-neutral-700">{description}</p>
        <FitStatus layout={layout} />
      </div>
      <div className="flex flex-wrap gap-2">
        <ButtonLink href={`/institution/templates/new?starter=${encodeURIComponent(starterId)}`} variant="primary">Start from {name}</ButtonLink>
        <Button loading={exporter.isExporting} loadingText="Preparing PDF…" onClick={() => void exporter.runExport({ snapshot, data, fileName: certificatePdfFileName(`${name} sample`, data.certificateUid) })}><span>Sample PDF<span className="sr-only"> of {name}</span></span></Button>
      </div>
      <CertificateExportFeedback failure={exporter.failure} result={exporter.result} showSize />
    </article>
  );
}

/** Reports the renderer's auto-fit result, so a layout that needed shrinking (or still overflows) is visible. */
function FitStatus({ layout }: { layout: CertificateLayout | null }) {
  if (!layout) return null;
  if (layout.overflow) return <p className="mt-1.5 text-code font-semibold text-danger-700">Content does not fit the page, even with smaller text.</p>;
  if (layout.fontScale < 1) return <p className="mt-1.5 text-code text-warning-700">Body text reduced to {Math.round(layout.fontScale * 100)}% to fit.</p>;
  return <p className="mt-1.5 text-code text-neutral-600">Fits the page.</p>;
}
