"use client";

import { Archive, ArrowDown, ArrowUp, Plus } from "lucide-react";
import { useEffect, useState, type ChangeEvent, type CSSProperties, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { BlockHeader } from "@/components/ui/Block";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { Field, Input } from "@/components/ui/Field";
import { IconButton } from "@/components/ui/IconButton";
import { ChosenImage, FileButton, ImageStage } from "@/components/ui/ImagePicker";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { useInstitutionProfile } from "@/context/InstitutionProfileContext";
import {
  archiveSignatory,
  createSignatory,
  getSignatories,
  removeSignatorySignature,
  reorderSignatories,
  setSignatorySignature,
  updateSignatory,
  type Signatory,
} from "@/lib/api";
import { prepareImageForUpload, type PreparedImage } from "@/lib/imageUpload";

const MAX_SIGNATORIES = 10;
const AUTHORISATION_TEXT = "I confirm that I am authorised to use this signature on certificates issued by this institution.";

function errorText(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function toUpload(image: PreparedImage) {
  return { data: image.data, mimeType: image.mimeType };
}

export function InstitutionSignatories() {
  const { refreshProfile } = useInstitutionProfile();
  const [signatories, setSignatories] = useState<Signatory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [listError, setListError] = useState("");
  const [isReordering, setIsReordering] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [message, setMessage] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void getSignatories()
      .then((response) => { if (active) setSignatories(response.signatories); })
      .catch((requestError: unknown) => { if (active) setLoadError(errorText(requestError, "Signatories could not be loaded.")); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [attempt]);

  function replaceSignatory(updated: Signatory) {
    setSignatories((current) => current.map((item) => (item.id === updated.id ? updated : item)));
  }

  async function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= signatories.length) return;
    const ids = signatories.map((item) => item.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    setIsReordering(true);
    setListError("");
    try {
      setSignatories((await reorderSignatories(ids)).signatories);
    } catch (reorderError) {
      setListError(errorText(reorderError, "The order could not be saved."));
    } finally {
      setIsReordering(false);
    }
  }

  function handleArchived(signatoryId: string) {
    setSignatories((current) => current.filter((item) => item.id !== signatoryId));
    void refreshProfile();
  }

  function handleCreated(created: Signatory) {
    setSignatories((current) => [...current, created]);
    setIsAdding(false);
    setMessage(`${created.name} added.`);
    void refreshProfile();
  }

  const atLimit = signatories.length >= MAX_SIGNATORIES;

  return (
    <div>
      <BlockHeader
        aside={!isLoading && !loadError && !isAdding && signatories.length > 0 && !atLimit && <Button icon={<Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />} onClick={() => { setMessage(""); setIsAdding(true); }}>Add signatory</Button>}
        description="The people whose names and signatures appear on your certificates, in this order."
        title="Signatories"
      />
      {loadError ? (
        <ErrorState onRetry={() => { setLoadError(""); setIsLoading(true); setAttempt((current) => current + 1); }} title="The signatories could not be loaded">{loadError}</ErrorState>
      ) : isLoading ? (
        <div className="border-b border-line" role="status"><span className="sr-only">Loading the signatories</span>{[0, 1].map((row) => <div className="flex gap-5 border-t border-line py-5" key={row}><Skeleton className="h-20 w-44 max-sm:w-28" /><div className="flex flex-1 flex-col gap-3 pt-1"><Skeleton className="h-4 w-2/5" /><Skeleton className="h-3 w-1/4" /></div></div>)}</div>
      ) : (
        <div className="flex flex-col gap-5">
          {listError && <Alert tone="danger">{listError}</Alert>}
          {message && <Alert tone="success">{message}</Alert>}
          {signatories.length === 0 ? (
            !isAdding && <EmptyState action={<Button onClick={() => setIsAdding(true)} variant="primary">Add signatory</Button>} className="border-y border-line" drawing="students" title="No signatories yet">A certificate usually has two: for example the registrar and the vice-chancellor.</EmptyState>
          ) : (
            <ol className="border-b border-line">
              {signatories.map((signatory, index) => (
                <SignatoryRow
                  isFirst={index === 0}
                  isLast={index === signatories.length - 1}
                  isReordering={isReordering}
                  key={signatory.id}
                  onArchived={handleArchived}
                  onMove={(direction) => void move(index, direction)}
                  onUpdated={replaceSignatory}
                  position={index + 1}
                  signatory={signatory}
                />
              ))}
            </ol>
          )}
          {atLimit && <p className="text-body-sm text-neutral-700">You have reached the maximum of {MAX_SIGNATORIES} active signatories. Archive one to add another.</p>}
          {isAdding && !atLimit && <AddSignatoryForm onCancel={() => setIsAdding(false)} onCreated={handleCreated} />}
        </div>
      )}
    </div>
  );
}

type RowMode = "view" | "edit" | "replace" | "archive";

function SignatoryRow({ signatory, position, isFirst, isLast, isReordering, onMove, onUpdated, onArchived }: {
  signatory: Signatory;
  position: number;
  isFirst: boolean;
  isLast: boolean;
  isReordering: boolean;
  onMove: (direction: -1 | 1) => void;
  onUpdated: (signatory: Signatory) => void;
  onArchived: (signatoryId: string) => void;
}) {
  const [mode, setMode] = useState<RowMode>("view");
  const [name, setName] = useState(signatory.name);
  const [title, setTitle] = useState(signatory.title);
  const [signature, setSignature] = useState<PreparedImage | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  function changeMode(next: RowMode) {
    setMode(next);
    setError("");
    setMessage("");
    setName(signatory.name);
    setTitle(signatory.title);
    setSignature(null);
    setConfirmed(false);
  }

  async function run(action: () => Promise<void>, fallback: string) {
    setIsBusy(true);
    setError("");
    setMessage("");
    try {
      await action();
    } catch (actionError) {
      setError(errorText(actionError, fallback));
    } finally {
      setIsBusy(false);
    }
  }

  function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(async () => {
      onUpdated(await updateSignatory(signatory.id, { name: name.trim(), title: title.trim() }));
      setMode("view");
      setMessage("Signatory updated.");
    }, "The signatory could not be updated.");
  }

  function saveSignature(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!signature || !confirmed) return;
    void run(async () => {
      onUpdated(await setSignatorySignature(signatory.id, toUpload(signature), true));
      setMode("view");
      setSignature(null);
      setConfirmed(false);
      setMessage("Signature replaced.");
    }, "The signature could not be uploaded.");
  }

  return (
    <li className="row-in border-t border-line py-5" style={{ "--row": position - 1 } as CSSProperties}>
      <div className="grid gap-x-6 gap-y-4 sm:grid-cols-[2rem_11rem_minmax(0,1fr)_auto]">
        <span className="mono-label pt-1 text-brass-dark max-sm:hidden" title={`Position ${position}`}>{String(position).padStart(2, "0")}</span>
        <ImageStage alt={`Signature of ${signatory.name}`} className="h-20" empty="No signature" path={signatory.signatureUrl} />
        <div className="min-w-0">
          <p className="text-[18px]/6 font-semibold wrap-anywhere">{signatory.name}</p>
          <p className="text-[15px]/[22px] wrap-anywhere text-neutral-700">{signatory.title}{isFirst ? " · appears first" : ""}</p>
          {mode === "view" && (
            <div className="mt-3 flex flex-wrap gap-2">
              <Button disabled={isBusy} onClick={() => changeMode("edit")} size="sm"><span>Edit<span className="sr-only"> {signatory.name}</span></span></Button>
              <Button disabled={isBusy} onClick={() => changeMode("replace")} size="sm"><span>{signatory.signatureUrl ? "Replace signature" : "Add signature"}<span className="sr-only"> of {signatory.name}</span></span></Button>
              {signatory.signatureUrl && (
                <Button
                  disabled={isBusy}
                  onClick={() => void run(async () => { onUpdated(await removeSignatorySignature(signatory.id)); setMessage("Signature removed."); }, "The signature could not be removed.")}
                  size="sm"
                >
                  <span>Remove signature<span className="sr-only"> of {signatory.name}</span></span>
                </Button>
              )}
              <Button className="text-danger-700!" disabled={isBusy} onClick={() => changeMode("archive")} size="sm" variant="ghost"><span>Archive<span className="sr-only"> {signatory.name}</span></span></Button>
            </div>
          )}
        </div>
        <div className="flex gap-1 sm:flex-col">
          <IconButton disabled={isFirst || isReordering || isBusy} label={`Move ${signatory.name} up`} onClick={() => onMove(-1)} size="sm"><ArrowUp aria-hidden="true" /></IconButton>
          <IconButton disabled={isLast || isReordering || isBusy} label={`Move ${signatory.name} down`} onClick={() => onMove(1)} size="sm"><ArrowDown aria-hidden="true" /></IconButton>
        </div>
      </div>

      {mode === "edit" && (
        <form className="mt-5 grid gap-4 border-[1.5px] border-charcoal bg-white p-5 sm:grid-cols-2" noValidate onSubmit={saveEdit}>
          <Field id={`signatory-name-${signatory.id}`} label="Name">{(control) => <Input {...control} autoComplete="off" maxLength={100} onChange={(event) => setName(event.target.value)} value={name} />}</Field>
          <Field id={`signatory-title-${signatory.id}`} label="Title">{(control) => <Input {...control} autoComplete="off" maxLength={100} onChange={(event) => setTitle(event.target.value)} value={title} />}</Field>
          <div className="flex gap-2.5 sm:col-span-2">
            <Button disabled={!name.trim() || !title.trim()} loading={isBusy} loadingText="Saving…" type="submit" variant="primary">Save</Button>
            <Button disabled={isBusy} onClick={() => changeMode("view")}>Cancel</Button>
          </div>
        </form>
      )}

      {mode === "replace" && (
        <form className="mt-5 flex flex-col gap-4 border-[1.5px] border-charcoal bg-white p-5" onSubmit={saveSignature}>
          <SignatureImagePicker idPrefix={`replace-${signatory.id}`} onChange={(image) => { setSignature(image); if (!image) setConfirmed(false); }} />
          {signature && <AuthorisationCheckbox checked={confirmed} id={`replace-confirm-${signatory.id}`} onChange={setConfirmed} />}
          <div className="flex gap-2.5">
            <Button disabled={!signature || !confirmed} loading={isBusy} loadingText="Uploading…" type="submit" variant="primary">Save signature</Button>
            <Button disabled={isBusy} onClick={() => changeMode("view")}>Cancel</Button>
          </div>
        </form>
      )}

      {mode === "archive" && (
        <ConfirmDialog
          cancelLabel="Keep signatory"
          confirmLabel="Archive signatory"
          confirmingLabel="Archiving…"
          description={signatory.title}
          error={error}
          icon={<Archive />}
          isBusy={isBusy}
          onClose={() => changeMode("view")}
          onConfirm={() => void run(async () => { await archiveSignatory(signatory.id); onArchived(signatory.id); }, "The signatory could not be archived.")}
          title={`Archive ${signatory.name}?`}
          willHappen="they are no longer offered for new certificates, and a template that lists them has to be edited before you issue with it."
          willNotHappen="certificates already issued keep their name and signature. The record is kept, not deleted."
        />
      )}

      {message && <Alert className="mt-4" tone="success">{message}</Alert>}
      {error && mode !== "archive" && <Alert className="mt-4" tone="danger">{error}</Alert>}
    </li>
  );
}

function AddSignatoryForm({ onCreated, onCancel }: { onCreated: (signatory: Signatory) => void; onCancel: () => void }) {
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [signature, setSignature] = useState<PreparedImage | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !title.trim() || (signature && !confirmed)) return;
    setIsSaving(true);
    setError("");
    try {
      const created = await createSignatory({
        name: name.trim(),
        title: title.trim(),
        ...(signature ? { signature: toUpload(signature), confirmAuthorised: true } : {}),
      });
      // The form closes: the list shows the new signatory.
      onCreated(created);
    } catch (createError) {
      setError(errorText(createError, "The signatory could not be added."));
      setIsSaving(false);
    }
  }

  return (
    <form aria-labelledby="new-signatory-heading" className="flex flex-col gap-5 border-[1.5px] border-charcoal bg-white p-5 md:p-6" noValidate onSubmit={handleSubmit}>
      <h3 className="text-h3" id="new-signatory-heading">New signatory</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="new-signatory-name" label="Name">{(control) => <Input {...control} autoComplete="off" autoFocus maxLength={100} onChange={(event) => setName(event.target.value)} value={name} />}</Field>
        <Field id="new-signatory-title" label="Title">{(control) => <Input {...control} autoComplete="off" maxLength={100} onChange={(event) => setTitle(event.target.value)} placeholder="Registrar" value={title} />}</Field>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-body-sm font-semibold">Signature image <span className="font-normal text-neutral-600">(optional)</span></p>
        <SignatureImagePicker idPrefix="new-signatory" onChange={(image) => { setSignature(image); if (!image) setConfirmed(false); }} />
      </div>
      {signature && <AuthorisationCheckbox checked={confirmed} id="new-signatory-confirm" onChange={setConfirmed} />}
      {error && <Alert tone="danger">{error}</Alert>}
      <div className="flex flex-wrap gap-2.5 max-md:*:flex-1">
        <Button disabled={!name.trim() || !title.trim() || Boolean(signature && !confirmed)} loading={isSaving} loadingText="Adding…" type="submit" variant="primary">Add signatory</Button>
        <Button disabled={isSaving} onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

function AuthorisationCheckbox({ id, checked, onChange }: { id: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <Checkbox checked={checked} className="w-full! border border-warning-300 bg-warning-50 px-4 py-3 text-warning-900" id={id} onChange={(event) => onChange(event.target.checked)} required>
      {AUTHORISATION_TEXT} <span className="font-semibold">(required)</span>
    </Checkbox>
  );
}

/** Picks and prepares a signature image, with an optional white-background removal and before/after preview. */
function SignatureImagePicker({ idPrefix, onChange }: { idPrefix: string; onChange: (image: PreparedImage | null) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [original, setOriginal] = useState<PreparedImage | null>(null);
  const [cleaned, setCleaned] = useState<PreparedImage | null>(null);
  const [removeWhite, setRemoveWhite] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0];
    event.target.value = "";
    if (!chosen) return;
    setError("");
    setIsProcessing(true);
    try {
      const prepared = await prepareImageForUpload(chosen, "signature");
      const processed = removeWhite ? await prepareImageForUpload(chosen, "signature", { removeWhiteBackground: true }) : null;
      setFile(chosen);
      setOriginal(prepared);
      setCleaned(processed);
      onChange(processed ?? prepared);
    } catch (prepareError) {
      setFile(null);
      setOriginal(null);
      setCleaned(null);
      onChange(null);
      setError(errorText(prepareError, "The image could not be processed."));
    } finally {
      setIsProcessing(false);
    }
  }

  async function toggleRemoveWhite(checked: boolean) {
    setRemoveWhite(checked);
    if (!file || !original) return;
    if (!checked) {
      onChange(original);
      return;
    }
    if (cleaned) {
      onChange(cleaned);
      return;
    }
    setIsProcessing(true);
    try {
      const processed = await prepareImageForUpload(file, "signature", { removeWhiteBackground: true });
      setCleaned(processed);
      onChange(processed);
    } catch (prepareError) {
      setError(errorText(prepareError, "The background could not be removed."));
      setRemoveWhite(false);
    } finally {
      setIsProcessing(false);
    }
  }

  function clear() {
    setFile(null);
    setOriginal(null);
    setCleaned(null);
    setError("");
    onChange(null);
  }

  return (
    <div className="flex flex-col gap-3.5">
      {original && <ChosenImage className="h-28" cleaned={cleaned} disabled={isProcessing} onRemoveWhite={(checked) => void toggleRemoveWhite(checked)} original={original} removeWhite={removeWhite} what="signature" />}
      <div className="flex flex-wrap items-center gap-2.5">
        <FileButton disabled={isProcessing} id={`${idPrefix}-file`} onFile={(event) => void handleFileChange(event)}>{isProcessing ? "Processing…" : original ? "Choose a different image" : "Choose signature image"}</FileButton>
        {original && <Button onClick={clear} variant="ghost">Remove image</Button>}
      </div>
      {error && <Alert tone="danger">{error}</Alert>}
      <p className="text-code text-neutral-600">PNG or JPEG, scaled down to fit 600 × 250 px. A PNG with a transparent background gives the best result.</p>
    </div>
  );
}
