"use client";

import { clsx } from "clsx";
import { Check, ImageOff, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { InstitutionSignatories } from "@/components/InstitutionSignatories";
import { Alert } from "@/components/ui/Alert";
import { Block, BlockHeader, KeyValueList } from "@/components/ui/Block";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { Field, Input } from "@/components/ui/Field";
import { ChosenImage, FileButton, ImageStage } from "@/components/ui/ImagePicker";
import { Accent, PageHeader } from "@/components/ui/PageHeader";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { Textarea } from "@/components/ui/Textarea";
import { useInstitutionProfile } from "@/context/InstitutionProfileContext";
import { removeInstitutionBrandImage, setInstitutionBrandImage, updateInstitutionProfile, type InstitutionProfileDetails } from "@/lib/api";
import { prepareImageForUpload, type PreparedImage } from "@/lib/imageUpload";
import { profileCompleteness } from "@/lib/profileCompleteness";

const hexColorPattern = /^#[0-9A-Fa-f]{6}$/;
const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const DEFAULT_PICKER_COLOR = "#7A1F3D";

function errorText(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export function InstitutionProfilePage() {
  const { profile, error, refreshProfile } = useInstitutionProfile();

  return (
    <div className="flex flex-col gap-9">
      <PageHeader description="Your institution’s details, branding and signatories. Set once here, and used on every certificate." lines={["Your institution,", <Accent key="accent">as it appears.</Accent>]} />
      <Alert>Changes affect only certificates you issue from now on. Certificates already issued keep the details they were issued with.</Alert>
      {error && !profile ? (
        <ErrorState onRetry={() => void refreshProfile()} title="Your profile could not be loaded">{error}</ErrorState>
      ) : (
        <div className="grid items-start gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="flex min-w-0 flex-col gap-11 max-lg:order-last">
            <Block className="scroll-mt-20" id="details">
              <BlockHeader title="Details" />
              {profile ? <DetailsForm profile={profile} /> : <div className="flex flex-col gap-5" role="status"><span className="sr-only">Loading your profile</span>{[0, 1, 2, 3].map((row) => <Skeleton className="h-10 w-full" key={row} />)}</div>}
            </Block>
            <Block className="scroll-mt-20" id="branding">
              <BlockHeader description="A PNG with a transparent background looks best. The squares show the transparent areas." title="Logo and seal" />
              {profile ? (
                <div className="grid gap-x-9 gap-y-8 md:grid-cols-2">
                  <BrandImagePanel currentPath={profile.logoUrl} kind="logo" />
                  <BrandImagePanel currentPath={profile.sealUrl} kind="seal" />
                </div>
              ) : <div className="grid gap-9 md:grid-cols-2"><Skeleton className="h-52 w-full" /><Skeleton className="h-52 w-full" /></div>}
            </Block>
            <Block className="scroll-mt-20" id="signatories"><InstitutionSignatories /></Block>
          </div>
          <Completeness profile={profile} />
        </div>
      )}
    </div>
  );
}

/** A nudge, not a gate: every item can be completed in any order, and nothing is blocked while one is open. */
function Completeness({ profile }: { profile: InstitutionProfileDetails | null }) {
  const items = profile ? profileCompleteness(profile) : [];
  const completed = items.filter((item) => item.done).length;

  return (
    <section aria-labelledby="completeness-title" className="border-[1.5px] border-charcoal bg-white p-5 lg:sticky lg:top-20">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="mono-label text-brass-dark" id="completeness-title">Completeness</h2>
        {profile && <p className="display-heavy text-[28px]/8 tabular-nums">{completed}<span className="text-neutral-600"> of {items.length}</span></p>}
      </div>
      {profile ? (
        <>
          <div aria-label="Profile completeness" aria-valuemax={items.length} aria-valuemin={0} aria-valuenow={completed} aria-valuetext={`${completed} of ${items.length} done`} className="mt-3 h-1.5 bg-paper-2" role="progressbar">
            <div className="h-full bg-charcoal" style={{ width: `${(completed / items.length) * 100}%` }} />
          </div>
          <ul className="mt-4 flex flex-col text-[15px]/[22px]">
            {items.map((item) => (
              <li className="flex gap-2.5 border-t border-neutral-100 py-2.5" key={item.label}>
                {item.done
                  ? <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success-700" strokeWidth={2.5} />
                  : <span aria-hidden="true" className="mt-0.5 size-4 shrink-0 rounded-full border-2 border-neutral-300" />}
                <span className="min-w-0">
                  <span className={clsx(!item.done && "font-semibold")}>{item.label}</span>
                  <span className="sr-only">{item.done ? " (done)" : " (not done)"}</span>
                  {!item.done && <Link className="text-link mt-0.5 block w-fit rounded-sm text-body-sm" href={item.href}>{item.action}</Link>}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : <div className="mt-4 flex flex-col gap-4">{[0, 1, 2, 3, 4].map((row) => <Skeleton className="h-4 w-4/5" key={row} />)}</div>}
    </section>
  );
}

function DetailsForm({ profile }: { profile: InstitutionProfileDetails }) {
  const { setProfile } = useInstitutionProfile();
  const [address, setAddress] = useState(profile.address ?? "");
  const [contactEmail, setContactEmail] = useState(profile.contactEmail ?? "");
  const [brandColor, setBrandColor] = useState(profile.brandColor ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const colorError = brandColor && !hexColorPattern.test(brandColor) ? "Enter a colour as # followed by six hex digits, for example #7A1F3D." : "";
  const emailError = contactEmail.trim() && !emailPattern.test(contactEmail.trim()) ? "Enter a valid email address." : "";
  const addressError = address.trim().length > 300 ? "The address must be at most 300 characters." : "";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    if (colorError || emailError || addressError) return;
    setIsSaving(true);
    try {
      const updated = await updateInstitutionProfile({
        address: address.trim() || null,
        contactEmail: contactEmail.trim() || null,
        brandColor: brandColor ? brandColor.toUpperCase() : null,
      });
      setProfile(updated);
      setBrandColor(updated.brandColor ?? "");
      setMessage("Profile saved.");
    } catch (saveError) {
      setError(errorText(saveError, "The profile could not be saved."));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form className="flex flex-col gap-5" noValidate onSubmit={handleSubmit}>
      <div>
        <KeyValueList items={[{ label: "Name", value: profile.name }, { label: "Registration no.", value: profile.registrationNumber, mono: true }]} />
        <p className="mt-2 text-code text-neutral-600">The platform administrator checked these, so only the administrator can change them.</p>
      </div>
      <Field error={addressError} id="profile-address" label="Address">
        {(control) => <Textarea {...control} maxLength={300} onChange={(event) => setAddress(event.target.value)} rows={2} value={address} />}
      </Field>
      <Field error={emailError} hint="Where the platform administrator can reach you." id="profile-email" label="Contact email">
        {(control) => <Input {...control} className="md:max-w-md" onChange={(event) => setContactEmail(event.target.value)} type="email" value={contactEmail} />}
      </Field>
      <Field error={colorError} hint={brandColor ? "Used as the accent colour on your certificates." : "No brand colour set. New templates then start from their own colours."} id="profile-colour" label="Brand colour">
        {(control) => (
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              aria-label="Pick brand colour"
              className="h-10 w-14 cursor-pointer rounded-md border border-neutral-300 bg-white p-1 max-md:h-12"
              onChange={(event) => setBrandColor(event.target.value.toUpperCase())}
              type="color"
              value={hexColorPattern.test(brandColor) ? brandColor.toLowerCase() : DEFAULT_PICKER_COLOR.toLowerCase()}
            />
            <Input {...control} className="w-32! uppercase" maxLength={7} mono onChange={(event) => setBrandColor(event.target.value.trim())} placeholder="#7A1F3D" value={brandColor} />
            <Button disabled={!brandColor} onClick={() => setBrandColor("")} variant="ghost">Clear</Button>
          </div>
        )}
      </Field>
      {message && <Alert tone="success">{message}</Alert>}
      {error && <Alert tone="danger">{error}</Alert>}
      <Button className="self-start rounded-none! max-md:w-full" disabled={Boolean(colorError || emailError || addressError)} loading={isSaving} loadingText="Saving…" size="lg" type="submit" variant="primary">Save details</Button>
    </form>
  );
}

function BrandImagePanel({ kind, currentPath }: { kind: "logo" | "seal"; currentPath: string | null }) {
  const { setProfile } = useInstitutionProfile();
  const [file, setFile] = useState<File | null>(null);
  const [prepared, setPrepared] = useState<PreparedImage | null>(null);
  // The same image with near-white pixels made transparent, prepared when "Remove white background" is ticked.
  const [cleaned, setCleaned] = useState<PreparedImage | null>(null);
  const [removeWhite, setRemoveWhite] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const label = kind === "logo" ? "Logo" : "Seal";
  const selected = removeWhite && cleaned ? cleaned : prepared;

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0];
    event.target.value = "";
    if (!chosen) return;
    setMessage("");
    setError("");
    setIsBusy(true);
    try {
      const original = await prepareImageForUpload(chosen, kind);
      const processed = removeWhite ? await prepareImageForUpload(chosen, kind, { removeWhiteBackground: true }) : null;
      setFile(chosen);
      setPrepared(original);
      setCleaned(processed);
    } catch (prepareError) {
      clearSelection();
      setError(errorText(prepareError, "The image could not be processed."));
    } finally {
      setIsBusy(false);
    }
  }

  async function toggleRemoveWhite(checked: boolean) {
    setRemoveWhite(checked);
    if (!checked || !file || cleaned) return;
    setIsBusy(true);
    setError("");
    try {
      setCleaned(await prepareImageForUpload(file, kind, { removeWhiteBackground: true }));
    } catch (prepareError) {
      setRemoveWhite(false);
      setError(errorText(prepareError, "The background could not be removed."));
    } finally {
      setIsBusy(false);
    }
  }

  function clearSelection() {
    setFile(null);
    setPrepared(null);
    setCleaned(null);
  }

  async function upload() {
    if (!selected) return;
    setIsBusy(true);
    setError("");
    try {
      setProfile(await setInstitutionBrandImage(kind, { data: selected.data, mimeType: selected.mimeType }));
      clearSelection();
      setMessage(`${label} ${currentPath ? "replaced" : "uploaded"}.`);
    } catch (uploadError) {
      setError(errorText(uploadError, `The ${kind} could not be uploaded.`));
    } finally {
      setIsBusy(false);
    }
  }

  async function remove() {
    setIsBusy(true);
    setError("");
    setMessage("");
    try {
      setProfile(await removeInstitutionBrandImage(kind));
      setConfirmRemove(false);
      setMessage(`${label} removed.`);
    } catch (removeError) {
      setError(errorText(removeError, `The ${kind} could not be removed.`));
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-3.5">
      <h3 className="text-h3">{label}</h3>
      {prepared ? (
        <ChosenImage className="h-40" cleaned={cleaned} disabled={isBusy} onRemoveWhite={(checked) => void toggleRemoveWhite(checked)} original={prepared} removeWhite={removeWhite} what={kind} />
      ) : (
        <ImageStage
          alt={`Current ${kind}`}
          className="h-40"
          empty={<span className="flex max-w-56 flex-col items-center gap-1.5"><ImageOff aria-hidden="true" className="size-6" /><strong className="font-semibold text-neutral-900">No {kind} yet</strong>{kind === "seal" ? "Most certificate designs show it near the signatures." : "It is at the top of most certificate designs."}</span>}
          path={currentPath}
        />
      )}
      <div className="flex flex-wrap gap-2.5 max-md:*:flex-1">
        {prepared ? (
          <>
            <Button loading={isBusy} loadingText="Uploading…" onClick={() => void upload()} variant="primary">Save {kind}</Button>
            <Button disabled={isBusy} onClick={clearSelection}>Cancel</Button>
          </>
        ) : (
          <>
            <FileButton disabled={isBusy} id={`${kind}-file`} onFile={(event) => void handleFileChange(event)}>{isBusy ? "Processing…" : currentPath ? `Replace ${kind}` : `Upload ${kind}`}</FileButton>
            {currentPath && <Button disabled={isBusy} onClick={() => { setMessage(""); setError(""); setConfirmRemove(true); }} variant="ghost">Remove</Button>}
          </>
        )}
      </div>
      <p className="text-code text-neutral-600">PNG or JPEG. Larger images are scaled down to {kind === "logo" ? "800" : "600"} px automatically.</p>
      {message && <Alert tone="success">{message}</Alert>}
      {error && !confirmRemove && <Alert tone="danger">{error}</Alert>}
      {confirmRemove && (
        <ConfirmDialog
          cancelLabel={`Keep the ${kind}`}
          confirmLabel={`Remove ${kind}`}
          confirmingLabel="Removing…"
          error={error}
          icon={<Trash2 />}
          isBusy={isBusy}
          onClose={() => setConfirmRemove(false)}
          onConfirm={() => void remove()}
          title={`Remove the ${kind}?`}
          willHappen="certificates you issue from now on are drawn without it."
          willNotHappen="certificates already issued keep it, and the image itself is kept on record."
        />
      )}
    </div>
  );
}
