"use client";

import { useId, useState, type FormEvent } from "react";
import { changePassword } from "@/lib/api";

export const MIN_PASSWORD_LENGTH = 8;

/**
 * Current password, new password and confirmation, checked here first (at least 8 characters, different from the
 * current one, matching the confirmation), then by the server. Passwords are read straight from the form and never
 * kept in component state. `onChanged` receives the server's answer (with a new session token when a temporary
 * password was replaced); return a message to show, or nothing.
 */
export function ChangePasswordForm({ onChanged, submitLabel = "Change password" }: {
  onChanged: (response: { message: string; token?: string }) => string | void | Promise<string | void>;
  submitLabel?: string;
}) {
  const idPrefix = useId();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    const form = event.currentTarget;
    const formData = new FormData(form);
    const currentPassword = String(formData.get("currentPassword") ?? "");
    const newPassword = String(formData.get("newPassword") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");

    if (!currentPassword) {
      setError("Enter your current password.");
      return;
    }
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setError(`Your new password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (newPassword === currentPassword) {
      setError("Your new password must be different from your current password.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("The new password and its confirmation do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await changePassword(currentPassword, newPassword);
      form.reset();
      const shown = await onChanged(response);
      if (shown) setMessage(shown);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Your password could not be changed.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="max-w-md space-y-4" noValidate onSubmit={handleSubmit}>
      <PasswordField autoComplete="current-password" id={`${idPrefix}-current`} label="Current password" name="currentPassword" />
      <PasswordField autoComplete="new-password" hint={`At least ${MIN_PASSWORD_LENGTH} characters.`} id={`${idPrefix}-new`} label="New password" name="newPassword" />
      <PasswordField autoComplete="new-password" id={`${idPrefix}-confirm`} label="Confirm new password" name="confirmPassword" />
      {error && <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
      {message && <p className="rounded-md bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">{message}</p>}
      <button className="button-primary sm:w-auto" disabled={isSubmitting} type="submit">{isSubmitting ? "Changing password..." : submitLabel}</button>
    </form>
  );
}

function PasswordField({ id, label, name, autoComplete, hint }: { id: string; label: string; name: string; autoComplete: string; hint?: string }) {
  return (
    <label className="block text-sm font-medium text-slate-700" htmlFor={id}>
      {label}
      <input autoComplete={autoComplete} className="field" id={id} name={name} required type="password" />
      {hint && <span className="mt-1 block text-xs font-normal text-slate-500">{hint}</span>}
    </label>
  );
}
