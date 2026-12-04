"use client";

import { KeyRound, Pencil, Power } from "lucide-react";
import { useEffect, useId, useState, type CSSProperties, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Block, BlockHeader } from "@/components/ui/Block";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog, Dialog } from "@/components/ui/Dialog";
import { Field, Input } from "@/components/ui/Field";
import { Accent, PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { SecretReveal } from "@/components/ui/SecretReveal";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { StatusPill } from "@/components/ui/StatusPill";
import {
  createInstitutionStaff,
  getInstitutionActivity,
  getInstitutionStaff,
  resetInstitutionStaffPassword,
  updateInstitutionStaff,
  type InstitutionActivityResponse,
  type InstitutionStaffMember,
} from "@/lib/api";
import { formatMomentShort } from "@/lib/format";

const ACTIVITY_PAGE_SIZE = 10;
const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

type Confirmation = "deactivate" | "reactivate" | "reset";

/**
 * The institution's single staff slot: add a staff member, or manage the current one (edit, deactivate or
 * reactivate, reset the password), and the recent activity of the owner and the staff member.
 */
export function InstitutionStaffPanel() {
  const [staff, setStaff] = useState<InstitutionStaffMember | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [temporaryPassword, setTemporaryPassword] = useState<{ password: string; reason: "created" | "reset" } | null>(null);
  const [confirming, setConfirming] = useState<Confirmation | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [activityPage, setActivityPage] = useState(1);
  const [activityVersion, setActivityVersion] = useState(0);

  useEffect(() => {
    let active = true;
    void getInstitutionStaff()
      .then((response) => { if (active) setStaff(response.staff); })
      .catch((error: unknown) => { if (active) setLoadError(error instanceof Error ? error.message : "The staff member could not be loaded."); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [attempt]);

  /** After any change: the new details, and the activity list from its first page. */
  function applyChange(next: InstitutionStaffMember) {
    setStaff(next);
    setActivityPage(1);
    setActivityVersion((version) => version + 1);
  }

  const hasActiveStaff = staff?.isActive === true;

  return (
    <div className="flex flex-col gap-9">
      <PageHeader description="Your institution can have one staff account at a time. It helps you with your students, and does nothing else." lines={["One colleague,", <Accent key="accent">students only.</Accent>]} />

      {temporaryPassword && staff && (
        <SecretReveal
          email={staff.email}
          key={temporaryPassword.password}
          onDismiss={() => setTemporaryPassword(null)}
          password={temporaryPassword.password}
          testId="staff-temporary-password"
          title={temporaryPassword.reason === "created" ? `${staff.fullName} was added. Here are their sign-in details.` : `The password of ${staff.fullName} was reset. Here are their new sign-in details.`}
        />
      )}

      <div className="grid items-start gap-x-14 gap-y-9 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-9">
          {loadError ? (
            <ErrorState onRetry={() => { setLoadError(""); setIsLoading(true); setAttempt((current) => current + 1); }} title="The staff account could not be loaded">{loadError}</ErrorState>
          ) : isLoading ? (
            <Block aria-busy="true" className="flex flex-col gap-4 pt-5"><p className="sr-only" role="status">Loading the staff account</p><Skeleton className="h-3 w-24" /><Skeleton className="h-9 w-64" /><Skeleton className="h-4 w-48" /></Block>
          ) : (
            <>
              {staff && <StaffCard onConfirm={setConfirming} onEdit={() => setIsEditing(true)} staff={staff} />}
              {!hasActiveStaff && (
                <AddStaffForm
                  onCreated={(created, password) => {
                    applyChange(created);
                    setTemporaryPassword({ password, reason: "created" });
                  }}
                />
              )}
            </>
          )}
          <ActivityList key={activityVersion} onPageChange={setActivityPage} page={activityPage} />
        </div>

        <section aria-labelledby="permissions-title" className="border-[1.5px] border-charcoal bg-white p-5 md:p-[22px]" data-testid="staff-permissions">
          <h2 className="mono-label text-brass-dark" id="permissions-title">What a staff member can do</h2>
          <p className="mt-2 text-body font-semibold">Add, view and edit students.</p>
          <p className="mt-1 text-[15px]/[23px] text-neutral-700">And change their own password.</p>
          <h3 className="mono-label mt-5 border-t border-neutral-100 pt-4 text-brass-dark">What they cannot do</h3>
          <p className="mt-2 text-[15px]/[23px] text-neutral-700">Issue or revoke certificates, or manage templates, branding, corrections, reports or staff.</p>
        </section>
      </div>

      {isEditing && staff && (
        <EditStaffDialog
          onClose={() => setIsEditing(false)}
          onSaved={(saved) => { setIsEditing(false); applyChange(saved); }}
          staff={staff}
        />
      )}
      {confirming && staff && (
        <ConfirmStaffDialog
          action={confirming}
          onClose={() => setConfirming(null)}
          onDone={(saved, password) => {
            setConfirming(null);
            applyChange(saved);
            if (password) setTemporaryPassword({ password, reason: "reset" });
          }}
          staff={staff}
        />
      )}
    </div>
  );
}

function StaffCard({ staff, onEdit, onConfirm }: { staff: InstitutionStaffMember; onEdit: () => void; onConfirm: (action: Confirmation) => void }) {
  return (
    <Block as="article" className="flex flex-col gap-5 pt-5" data-testid="staff-card">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <p className="mono-label text-brass-dark">{staff.position}</p>
          <h2 className="mt-2 display-heavy text-[34px]/[1.05] wrap-anywhere">{staff.fullName}</h2>
          <p className="mt-2 font-mono text-[15px]/6 break-all text-neutral-700">{staff.email}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <StatusPill data-testid="staff-status" set="staff" value={staff.isActive ? "active" : "inactive"} />
          {staff.isActive && staff.mustChangePassword && <StatusPill className="whitespace-normal!" data-testid="staff-temporary-badge" set="staff" value="temporary_password" />}
        </div>
      </div>
      <div className="flex flex-wrap gap-2.5 border-t border-line pt-5 max-md:*:flex-1">
        <Button icon={<Pencil aria-hidden="true" className="size-4" />} onClick={onEdit}>Edit</Button>
        {staff.isActive && <Button icon={<KeyRound aria-hidden="true" className="size-4" />} onClick={() => onConfirm("reset")}>Reset password</Button>}
        <Button icon={<Power aria-hidden="true" className="size-4" />} onClick={() => onConfirm(staff.isActive ? "deactivate" : "reactivate")}>{staff.isActive ? "Deactivate" : "Reactivate"}</Button>
      </div>
    </Block>
  );
}

type StaffField = "fullName" | "position" | "email";

function AddStaffForm({ onCreated }: { onCreated: (staff: InstitutionStaffMember, temporaryPassword: string) => void }) {
  const [form, setForm] = useState({ fullName: "", position: "", email: "" });
  const [problem, setProblem] = useState<{ field: StaffField | null; text: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const fullName = form.fullName.trim();
    const position = form.position.trim();
    const email = form.email.trim();
    const refuse = (field: StaffField, text: string) => {
      setProblem({ field, text });
      formElement.querySelector<HTMLInputElement>(`[name=${field}]`)?.focus();
    };
    if (!fullName) return refuse("fullName", "Enter their full name.");
    if (fullName.length > 100) return refuse("fullName", "The name can be at most 100 characters.");
    if (!position) return refuse("position", "Enter their position.");
    if (position.length > 100) return refuse("position", "The position can be at most 100 characters.");
    if (!email) return refuse("email", "Enter their email address.");
    if (!emailPattern.test(email)) return refuse("email", "Enter a valid email address.");
    setProblem(null);
    setIsSubmitting(true);
    try {
      const response = await createInstitutionStaff({ fullName, position, email });
      setForm({ fullName: "", position: "", email: "" });
      onCreated(response.staff, response.temporaryPassword);
    } catch (requestError) {
      setProblem({ field: null, text: requestError instanceof Error ? requestError.message : "The staff member could not be added." });
    } finally {
      setIsSubmitting(false);
    }
  }

  const field = (name: StaffField, label: string, type = "text") => (
    <Field error={problem?.field === name && <span role="alert">{problem.text}</span>} id={`staff-${name}`} label={label}>
      {(control) => (
        <Input
          {...control}
          autoComplete="off"
          maxLength={name === "email" ? undefined : 100}
          name={name}
          onChange={(event) => {
            setForm((current) => ({ ...current, [name]: event.target.value }));
            if (problem?.field === name) setProblem(null);
          }}
          type={type}
          value={form[name]}
        />
      )}
    </Field>
  );
  return (
    <Block>
      <BlockHeader description="They get a temporary password, shown once, which they must change when they first sign in." title="Add a staff member" />
      <form className="flex flex-col gap-4" data-testid="add-staff-form" noValidate onSubmit={handleSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("fullName", "Full name")}
          {field("position", "Position")}
          {field("email", "Email", "email")}
        </div>
        {problem?.field === null && <Alert tone="danger">{problem.text}</Alert>}
        <Button className="self-start max-md:w-full" loading={isSubmitting} loadingText="Adding…" type="submit" variant="primary">Add staff member</Button>
      </form>
    </Block>
  );
}

function EditStaffDialog({ staff, onClose, onSaved }: { staff: InstitutionStaffMember; onClose: () => void; onSaved: (staff: InstitutionStaffMember) => void }) {
  const formId = useId();
  const [fullName, setFullName] = useState(staff.fullName);
  const [position, setPosition] = useState(staff.position ?? "");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!fullName.trim() || !position.trim()) return setError("Enter the full name and position.");
    setError("");
    setIsSaving(true);
    try {
      const response = await updateInstitutionStaff(staff.id, { fullName: fullName.trim(), position: position.trim() });
      onSaved(response.staff);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The changes could not be saved.");
      setIsSaving(false);
    }
  }

  return (
    <Dialog
      description={staff.email}
      footer={(
        <>
          <Button disabled={isSaving} onClick={onClose}>Cancel</Button>
          <Button form={formId} loading={isSaving} loadingText="Saving…" type="submit" variant="primary">Save</Button>
        </>
      )}
      isBusy={isSaving}
      onClose={onClose}
      size="sm"
      testId="edit-staff-dialog"
      title="Edit staff member"
    >
      <form className="flex flex-col gap-4" id={formId} noValidate onSubmit={handleSubmit}>
        <Field id="edit-staff-name" label="Full name">{(control) => <Input {...control} autoComplete="off" maxLength={100} onChange={(event) => setFullName(event.target.value)} value={fullName} />}</Field>
        <Field id="edit-staff-position" label="Position">{(control) => <Input {...control} autoComplete="off" maxLength={100} onChange={(event) => setPosition(event.target.value)} value={position} />}</Field>
        {error && <Alert tone="danger">{error}</Alert>}
      </form>
    </Dialog>
  );
}

const confirmations: Record<Confirmation, { title: string; willHappen: (name: string) => string; willNotHappen: string; button: string; working: string }> = {
  deactivate: {
    title: "Deactivate the staff member?",
    willHappen: (name) => `${name} will be signed out at once and can no longer sign in.`,
    willNotHappen: "the students they added stay as they are. You can reactivate them later, or add a different staff member.",
    button: "Deactivate",
    working: "Deactivating…",
  },
  reactivate: {
    title: "Reactivate the staff member?",
    willHappen: (name) => `${name} will be able to sign in again with their current password.`,
    willNotHappen: "their password does not change.",
    button: "Reactivate",
    working: "Reactivating…",
  },
  reset: {
    title: "Reset the password?",
    willHappen: (name) => `${name} gets a new temporary password, shown to you once. Their current password stops working, and they must choose a new one at their next sign-in.`,
    willNotHappen: "the account and the students stay as they are.",
    button: "Reset password",
    working: "Resetting…",
  },
};

function ConfirmStaffDialog({ action, staff, onClose, onDone }: {
  action: Confirmation;
  staff: InstitutionStaffMember;
  onClose: () => void;
  onDone: (staff: InstitutionStaffMember, temporaryPassword?: string) => void;
}) {
  const [error, setError] = useState("");
  const [isWorking, setIsWorking] = useState(false);
  const copy = confirmations[action];

  async function confirm() {
    setError("");
    setIsWorking(true);
    try {
      if (action === "reset") {
        const response = await resetInstitutionStaffPassword(staff.id);
        onDone(response.staff, response.temporaryPassword);
      } else {
        const response = await updateInstitutionStaff(staff.id, { isActive: action === "reactivate" });
        onDone(response.staff);
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "That could not be done.");
      setIsWorking(false);
    }
  }

  return (
    <ConfirmDialog
      cancelLabel="Cancel"
      confirmLabel={copy.button}
      confirmingLabel={copy.working}
      description={`${staff.fullName} · ${staff.email}`}
      error={error}
      icon={action === "reset" ? <KeyRound /> : <Power />}
      isBusy={isWorking}
      onClose={onClose}
      onConfirm={() => void confirm()}
      testId="confirm-staff-dialog"
      title={copy.title}
      tone={action === "deactivate" ? "danger" : "default"}
      willHappen={copy.willHappen(staff.fullName)}
      willNotHappen={copy.willNotHappen}
    />
  );
}

function ActivityList({ page, onPageChange }: { page: number; onPageChange: (page: number) => void }) {
  const [loaded, setLoaded] = useState<{ page: number; response?: InstitutionActivityResponse; error?: string } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void getInstitutionActivity(page, ACTIVITY_PAGE_SIZE)
      .then((response) => { if (active) setLoaded({ page, response }); })
      .catch((error: unknown) => { if (active) setLoaded({ page, error: error instanceof Error ? error.message : "Activity could not be loaded." }); });
    return () => { active = false; };
  }, [attempt, page]);

  const current = loaded?.page === page ? loaded : null;
  const items = current?.response?.activity ?? [];
  const pagination = current?.response?.pagination;

  return (
    <Block data-testid="staff-activity">
      <BlockHeader description="Students and staff changes made by you and your staff member." title="Recent activity" />
      {!current && (
        <div className="border-b border-line" role="status">
          <span className="sr-only">Loading the activity</span>
          {[0, 1, 2, 3].map((row) => <div className="border-t border-line py-4" key={row}><Skeleton className="h-4 w-4/5" /></div>)}
        </div>
      )}
      {current?.error && <ErrorState onRetry={() => { setLoaded(null); setAttempt((value) => value + 1); }} title="The activity could not be loaded">{current.error}</ErrorState>}
      {current?.response && items.length === 0 && <EmptyState className="border-y border-line" drawing="inbox" title="No activity yet">Changes to students and to the staff account are listed here.</EmptyState>}
      {items.length > 0 && (
        <ul className="border-b border-line">
          {items.map((item, index) => (
            <li className="row-in flex flex-col gap-x-5 gap-y-1 border-t border-line py-3.5 sm:flex-row sm:items-baseline sm:justify-between" data-testid="activity-item" key={item.id} style={{ "--row": index } as CSSProperties}>
              <p className="min-w-0 text-body wrap-anywhere">
                <span className="font-semibold">{item.actor.name}</span>{" "}
                <span className="mono-label mx-1 text-[11px]! text-brass-dark">{item.actor.role === "owner" ? "Owner" : "Staff"}</span>{" "}
                {item.actionLabel.charAt(0).toLowerCase() + item.actionLabel.slice(1)}{(item.studentName || item.staffName) && <>: {item.studentName ?? item.staffName}</>}
              </p>
              <time className="shrink-0 font-mono text-code text-neutral-600" dateTime={item.createdAt}>{formatMomentShort(item.createdAt)}</time>
            </li>
          ))}
        </ul>
      )}
      {pagination && pagination.totalPages > 1 && <Pagination onPageChange={onPageChange} page={page} pageSize={ACTIVITY_PAGE_SIZE} total={pagination.total} />}
    </Block>
  );
}
