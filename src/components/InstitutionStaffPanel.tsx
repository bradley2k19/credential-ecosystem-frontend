"use client";

import { Check, Copy, KeyRound, Pencil, Power, UserPlus } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Modal } from "@/components/Modal";
import {
  createInstitutionStaff,
  getInstitutionActivity,
  getInstitutionStaff,
  resetInstitutionStaffPassword,
  updateInstitutionStaff,
  type InstitutionActivityResponse,
  type InstitutionStaffMember,
} from "@/lib/api";
import { formatDateTime } from "@/lib/verification";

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
  }, []);

  /** After any change: the new details, and the activity list from its first page. */
  function applyChange(next: InstitutionStaffMember) {
    setStaff(next);
    setActivityPage(1);
    setActivityVersion((version) => version + 1);
  }

  const hasActiveStaff = staff?.isActive === true;

  return (
    <section>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-700">Institution workspace</p>
      <h1 className="mt-2 text-3xl font-semibold text-slate-950">Staff</h1>
      <p className="mt-2 text-slate-600">Your institution can have one staff member at a time, who helps you manage students.</p>

      <div className="mt-6 rounded-md border border-sky-200 bg-sky-50 p-4 text-sm text-sky-950" data-testid="staff-permissions">
        <p className="font-semibold">What a staff member can do</p>
        <p className="mt-1">Add, view and edit students.</p>
        <p className="mt-3 font-semibold">What they cannot do</p>
        <p className="mt-1">Issue or revoke certificates, or manage templates, branding, corrections, reports or staff.</p>
      </div>

      {temporaryPassword && <TemporaryPasswordBox onDismiss={() => setTemporaryPassword(null)} password={temporaryPassword.password} reason={temporaryPassword.reason} />}

      {loadError && <p className="mt-6 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{loadError}</p>}
      {isLoading && <p className="mt-6 text-sm text-slate-600">Loading staff...</p>}

      {!isLoading && !loadError && staff && (
        <StaffCard
          onConfirm={setConfirming}
          onEdit={() => setIsEditing(true)}
          staff={staff}
        />
      )}

      {!isLoading && !loadError && !hasActiveStaff && (
        <AddStaffForm
          onCreated={(created, password) => {
            applyChange(created);
            setTemporaryPassword({ password, reason: "created" });
          }}
        />
      )}

      {isEditing && staff && (
        <EditStaffDialog
          onClose={() => setIsEditing(false)}
          onSaved={(saved) => { setIsEditing(false); applyChange(saved); }}
          staff={staff}
        />
      )}
      {confirming && staff && (
        <ConfirmDialog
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

      <ActivityList key={activityVersion} onPageChange={setActivityPage} page={activityPage} />
    </section>
  );
}

function TemporaryPasswordBox({ password, reason, onDismiss }: { password: string; reason: "created" | "reset"; onDismiss: () => void }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }
  return (
    <div className="mt-6 rounded-md border-2 border-amber-400 bg-amber-50 p-5 text-amber-950" data-testid="staff-temporary-password" role="status">
      <p className="font-semibold">{reason === "created" ? "Staff account created. Here is their temporary password." : "Password reset. Here is the new temporary password."}</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        <code className="min-w-0 flex-1 break-all rounded bg-white px-3 py-2 font-mono text-lg">{password}</code>
        <button className="inline-flex items-center justify-center gap-2 rounded-md border border-amber-500 bg-white px-3 py-2 text-sm font-semibold hover:bg-amber-100" onClick={() => void copy()} type="button">
          {copied ? <Check aria-hidden="true" className="size-4" /> : <Copy aria-hidden="true" className="size-4" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <p className="mt-3 text-sm">Share this securely. They must change it when they first sign in. It will not be shown again.</p>
      <button className="mt-3 text-sm font-semibold underline" onClick={onDismiss} type="button">I have saved it</button>
    </div>
  );
}

function StaffCard({ staff, onEdit, onConfirm }: { staff: InstitutionStaffMember; onEdit: () => void; onConfirm: (action: Confirmation) => void }) {
  return (
    <article className="mt-6 rounded-md border border-slate-200 bg-white p-5" data-testid="staff-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold text-slate-950">{staff.fullName}</h2>
          <p className="text-slate-600">{staff.position}</p>
          <p className="mt-1 break-all text-sm text-slate-600">{staff.email}</p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${staff.isActive ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"}`} data-testid="staff-status">
          {staff.isActive ? "Active" : "Inactive"}
        </span>
      </div>
      {staff.isActive && staff.mustChangePassword && (
        <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900" data-testid="staff-temporary-badge">Has not changed the temporary password yet</p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <button className="inline-flex items-center gap-2 rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50" onClick={onEdit} type="button">
          <Pencil aria-hidden="true" className="size-4" />
          Edit
        </button>
        <button className="inline-flex items-center gap-2 rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50" onClick={() => onConfirm(staff.isActive ? "deactivate" : "reactivate")} type="button">
          <Power aria-hidden="true" className="size-4" />
          {staff.isActive ? "Deactivate" : "Reactivate"}
        </button>
        {staff.isActive && (
          <button className="inline-flex items-center gap-2 rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50" onClick={() => onConfirm("reset")} type="button">
            <KeyRound aria-hidden="true" className="size-4" />
            Reset password
          </button>
        )}
      </div>
    </article>
  );
}

function AddStaffForm({ onCreated }: { onCreated: (staff: InstitutionStaffMember, temporaryPassword: string) => void }) {
  const [form, setForm] = useState({ fullName: "", position: "", email: "" });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fullName = form.fullName.trim();
    const position = form.position.trim();
    const email = form.email.trim();
    if (!fullName || !position || !email) return setError("Enter the full name, position and email.");
    if (fullName.length > 100 || position.length > 100) return setError("The name and position can be at most 100 characters.");
    if (!emailPattern.test(email)) return setError("Enter a valid email address.");
    setError("");
    setIsSubmitting(true);
    try {
      const response = await createInstitutionStaff({ fullName, position, email });
      setForm({ fullName: "", position: "", email: "" });
      onCreated(response.staff, response.temporaryPassword);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The staff member could not be added.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="mt-6 rounded-md border border-slate-200 p-5" data-testid="add-staff-form" noValidate onSubmit={handleSubmit}>
      <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-950">
        <UserPlus aria-hidden="true" className="size-5 text-teal-700" />
        Add staff member
      </h2>
      <p className="mt-1 text-sm text-slate-600">They get a temporary password, shown once, which they must change when they first sign in.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <label className="block text-sm font-medium text-slate-700" htmlFor="staff-full-name">
          Full name
          <input className="field" id="staff-full-name" maxLength={100} onChange={(event) => setForm((current) => ({ ...current, fullName: event.target.value }))} value={form.fullName} />
        </label>
        <label className="block text-sm font-medium text-slate-700" htmlFor="staff-position">
          Position
          <input className="field" id="staff-position" maxLength={100} onChange={(event) => setForm((current) => ({ ...current, position: event.target.value }))} value={form.position} />
        </label>
        <label className="block text-sm font-medium text-slate-700" htmlFor="staff-email">
          Email
          <input className="field" id="staff-email" onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} type="email" value={form.email} />
        </label>
      </div>
      {error && <p className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
      <button className="button-primary mt-4 sm:w-auto" disabled={isSubmitting} type="submit">{isSubmitting ? "Adding..." : "Add staff member"}</button>
    </form>
  );
}

function EditStaffDialog({ staff, onClose, onSaved }: { staff: InstitutionStaffMember; onClose: () => void; onSaved: (staff: InstitutionStaffMember) => void }) {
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
    <Modal isBusy={isSaving} onClose={onClose} testId="edit-staff-dialog" title="Edit staff member">
      <form className="mt-4 space-y-4" noValidate onSubmit={handleSubmit}>
        <label className="block text-sm font-medium text-slate-700" htmlFor="edit-staff-name">
          Full name
          <input className="field" id="edit-staff-name" maxLength={100} onChange={(event) => setFullName(event.target.value)} value={fullName} />
        </label>
        <label className="block text-sm font-medium text-slate-700" htmlFor="edit-staff-position">
          Position
          <input className="field" id="edit-staff-position" maxLength={100} onChange={(event) => setPosition(event.target.value)} value={position} />
        </label>
        {error && <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
        <div className="flex justify-end gap-2">
          <button className="rounded-md px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100" disabled={isSaving} onClick={onClose} type="button">Cancel</button>
          <button className="button-primary sm:w-auto" disabled={isSaving} type="submit">{isSaving ? "Saving..." : "Save"}</button>
        </div>
      </form>
    </Modal>
  );
}

const confirmations: Record<Confirmation, { title: string; text: (name: string) => string; button: string }> = {
  deactivate: {
    title: "Deactivate staff member?",
    text: (name) => `${name} will be signed out at once and can no longer sign in. You can reactivate them later, or add a different staff member.`,
    button: "Deactivate",
  },
  reactivate: {
    title: "Reactivate staff member?",
    text: (name) => `${name} will be able to sign in again with their current password.`,
    button: "Reactivate",
  },
  reset: {
    title: "Reset password?",
    text: (name) => `${name} gets a new temporary password, shown to you once. Their current password stops working, and they must choose a new one at their next sign-in.`,
    button: "Reset password",
  },
};

function ConfirmDialog({ action, staff, onClose, onDone }: {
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
    <Modal isBusy={isWorking} onClose={onClose} testId="confirm-staff-dialog" title={copy.title}>
      <p className="mt-3 text-sm text-slate-700">{copy.text(staff.fullName)}</p>
      {error && <p className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
      <div className="mt-6 flex justify-end gap-2">
        <button className="rounded-md px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100" disabled={isWorking} onClick={onClose} type="button">Cancel</button>
        <button className="button-primary sm:w-auto" disabled={isWorking} onClick={() => void confirm()} type="button">{isWorking ? "Working..." : copy.button}</button>
      </div>
    </Modal>
  );
}

function ActivityList({ page, onPageChange }: { page: number; onPageChange: (page: number) => void }) {
  const [loaded, setLoaded] = useState<{ page: number; response?: InstitutionActivityResponse; error?: string } | null>(null);

  useEffect(() => {
    let active = true;
    void getInstitutionActivity(page, ACTIVITY_PAGE_SIZE)
      .then((response) => { if (active) setLoaded({ page, response }); })
      .catch((error: unknown) => { if (active) setLoaded({ page, error: error instanceof Error ? error.message : "Activity could not be loaded." }); });
    return () => { active = false; };
  }, [page]);

  const current = loaded?.page === page ? loaded : null;
  const items = current?.response?.activity ?? [];
  const pagination = current?.response?.pagination;

  return (
    <div className="mt-10 border-t border-slate-200 pt-6" data-testid="staff-activity">
      <h2 className="text-lg font-semibold text-slate-950">Recent activity</h2>
      <p className="mt-1 text-sm text-slate-600">Students and staff changes made by you and your staff member.</p>
      {!current && <p className="mt-4 text-sm text-slate-600">Loading activity...</p>}
      {current?.error && <p className="mt-4 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{current.error}</p>}
      {current?.response && items.length === 0 && <p className="mt-4 rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-sm text-slate-600">No activity yet.</p>}
      {items.length > 0 && (
        <ul className="mt-4 divide-y divide-slate-100 rounded-md border border-slate-200">
          {items.map((item) => (
            <li className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between" data-testid="activity-item" key={item.id}>
              <div className="min-w-0 text-sm">
                <span className="font-medium text-slate-900">{item.actor.name}</span>{" "}
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${item.actor.role === "owner" ? "bg-teal-100 text-teal-800" : "bg-violet-100 text-violet-800"}`}>
                  {item.actor.role === "owner" ? "Owner" : "Staff"}
                </span>{" "}
                <span className="text-slate-700">{item.actionLabel.charAt(0).toLowerCase() + item.actionLabel.slice(1)}</span>
                {(item.studentName || item.staffName) && <span className="text-slate-700">: {item.studentName ?? item.staffName}</span>}
              </div>
              <time className="shrink-0 text-xs text-slate-500" dateTime={item.createdAt}>{formatDateTime(item.createdAt)}</time>
            </li>
          ))}
        </ul>
      )}
      {pagination && pagination.totalPages > 1 && (
        <div className="mt-3 flex items-center justify-between text-sm">
          <button className="rounded-md border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50" disabled={page <= 1} onClick={() => onPageChange(page - 1)} type="button">Previous</button>
          <span className="text-slate-600">Page {pagination.page} of {pagination.totalPages}</span>
          <button className="rounded-md border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50" disabled={page >= pagination.totalPages} onClick={() => onPageChange(page + 1)} type="button">Next</button>
        </div>
      )}
    </div>
  );
}
