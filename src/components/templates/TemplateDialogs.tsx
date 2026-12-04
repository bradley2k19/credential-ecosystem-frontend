"use client";

import { Archive, ArchiveRestore, Star, StarOff } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { ScaledCertificate } from "@/components/certificate/ScaledCertificate";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { ConfirmDialog, Dialog } from "@/components/ui/Dialog";
import { Field, Input } from "@/components/ui/Field";
import { cloneInstitutionTemplate, type CertificateTemplateRecord, type InstitutionProfileDetails, type Signatory, type TemplateOptions } from "@/lib/api";
import { buildPreviewSnapshot } from "@/lib/certificateDesign";
import { TEMPLATE_NAME_MAX_LENGTH, designFromStarter, sampleRenderData, validateTemplateName } from "@/lib/templateEditor";

function errorText(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export type StatusAction = "setDefault" | "clearDefault" | "archive" | "unarchive";

const actions: Record<StatusAction, { title: (name: string) => string; willHappen: string; willNotHappen: string; confirm: string; working: string; cancel: string; icon: typeof Star; tone: "danger" | "default" }> = {
  setDefault: {
    title: (name) => `Make “${name}” the default?`,
    willHappen: "it is chosen for the certificates you issue from now on, unless you pick another one.",
    willNotHappen: "certificates already issued keep the design they were issued with.",
    confirm: "Set as default", working: "Saving…", cancel: "Cancel", icon: Star, tone: "default",
  },
  clearDefault: {
    title: (name) => `Stop using “${name}” as the default?`,
    willHappen: "certificates use the built-in Classic design until you choose another default.",
    willNotHappen: "the template stays, and so do the certificates already issued.",
    confirm: "Remove default", working: "Saving…", cancel: "Keep as default", icon: StarOff, tone: "default",
  },
  archive: {
    title: (name) => `Archive “${name}”?`,
    willHappen: "it is hidden and cannot be used for new certificates.",
    willNotHappen: "certificates already issued are not affected, and you can unarchive it later.",
    confirm: "Archive", working: "Archiving…", cancel: "Keep template", icon: Archive, tone: "danger",
  },
  unarchive: {
    title: (name) => `Unarchive “${name}”?`,
    willHappen: "it is available again for editing and for new certificates.",
    willNotHappen: "it does not become your default.",
    confirm: "Unarchive", working: "Unarchiving…", cancel: "Leave archived", icon: ArchiveRestore, tone: "default",
  },
};

/**
 * The confirmation of a status-changing action. If the server refuses (for example archiving the default
 * template, or the template limit), its message is shown here and the dialog stays open.
 */
export function TemplateActionDialog({ action, name, onConfirm, onClose }: {
  action: StatusAction;
  name: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}) {
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const copy = actions[action];
  const Icon = copy.icon;

  async function handleConfirm() {
    setIsBusy(true);
    setError("");
    try {
      await onConfirm();
      onClose();
    } catch (actionError) {
      setError(errorText(actionError, "That did not work. Please try again."));
      setIsBusy(false);
    }
  }

  return (
    <ConfirmDialog
      cancelLabel={copy.cancel}
      confirmLabel={copy.confirm}
      confirmingLabel={copy.working}
      error={error}
      icon={<Icon />}
      isBusy={isBusy}
      onClose={onClose}
      onConfirm={() => void handleConfirm()}
      title={copy.title(name)}
      tone={copy.tone}
      willHappen={copy.willHappen}
      willNotHappen={copy.willNotHappen}
    />
  );
}

/** Asks for the clone's name, defaulting to "Copy of …", and shows the server's message for a duplicate or the limit. */
export function CloneTemplateDialog({ template, onCloned, onClose }: { template: CertificateTemplateRecord; onCloned: (clone: CertificateTemplateRecord) => void; onClose: () => void }) {
  const formId = useId();
  const [name, setName] = useState(`Copy of ${template.name}`.slice(0, TEMPLATE_NAME_MAX_LENGTH));
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const problem = validateTemplateName(name) || error;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (validateTemplateName(name)) return;
    setIsBusy(true);
    setError("");
    try {
      onCloned(await cloneInstitutionTemplate(template.id, name.trim()));
      onClose();
    } catch (cloneError) {
      setError(errorText(cloneError, "The template could not be cloned."));
      setIsBusy(false);
    }
  }

  return (
    <Dialog
      footer={(
        <>
          <Button disabled={isBusy} onClick={onClose}>Cancel</Button>
          <Button disabled={Boolean(validateTemplateName(name))} form={formId} loading={isBusy} loadingText="Cloning…" type="submit" variant="primary">Clone</Button>
        </>
      )}
      isBusy={isBusy}
      onClose={onClose}
      size="sm"
      title={`Clone “${template.name}”`}
    >
      <form id={formId} noValidate onSubmit={(event) => void handleSubmit(event)}>
        <Field error={problem && <span role="alert">{problem}</span>} hint="The copy can be changed without touching the original." label="Name of the copy">
          {(control) => <Input {...control} autoFocus maxLength={TEMPLATE_NAME_MAX_LENGTH} onChange={(event) => { setName(event.target.value); setError(""); }} value={name} />}
        </Field>
      </form>
    </Dialog>
  );
}

/** Offers the starters with small previews; choosing one opens the editor with that design, unsaved. */
export function NewTemplateDialog({ options, profile, signatories, onClose }: {
  options: TemplateOptions;
  profile: InstitutionProfileDetails;
  signatories: Signatory[];
  onClose: () => void;
}) {
  const data = sampleRenderData(options, "long");
  const activeIds = signatories.map((signatory) => signatory.id);
  return (
    <Dialog description="Start from one of the starter layouts. Nothing is saved until you save in the editor." footer={<Button onClick={onClose}>Cancel</Button>} onClose={onClose} size="xl" title="New template">
      <ul className="grid gap-6 sm:grid-cols-3">
        {options.starters.map((starter) => (
          <li className="flex flex-col gap-3" key={starter.id}>
            <div className="bg-paper-2 p-3">
              <ScaledCertificate
                data={data}
                snapshot={buildPreviewSnapshot(designFromStarter(starter.design, activeIds, options.limits.maxSignatories), profile, signatories, { id: null, name: starter.name })}
              />
            </div>
            <div className="flex-1">
              <h3 className="text-h3">{starter.name}</h3>
              <p className="mt-0.5 text-body-sm text-neutral-700">{starter.description}</p>
            </div>
            <ButtonLink fullWidth href={`/institution/templates/new?starter=${encodeURIComponent(starter.id)}`} variant="primary">Start from {starter.name}</ButtonLink>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
