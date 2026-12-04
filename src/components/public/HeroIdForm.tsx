"use client";

import { clsx } from "clsx";
import type { ReactNode } from "react";
import { certificateIdInput, useCertificateIdForm } from "@/lib/useCertificateIdForm";

/**
 * A certificate ID field on charcoal: Home's hero, its "Try it" band, and "Another one?" under a result. `children` is the
 * submit button, drawn by the server page. `label` is said by screen readers; a page can also show it above the form.
 */
export function HeroIdForm({ id, name, label = "Certificate ID", className, children }: { id: string; name: string; label?: string; className?: string; children: ReactNode }) {
  const form = useCertificateIdForm();
  const errorId = `${id}-error`;
  return (
    // White again inside charcoal, so its focus rings are the dark ones.
    <form aria-label={name} className={clsx("relative bg-white [--focus:var(--brand-600)]", className)} noValidate onSubmit={form.onSubmit} role="search">
      <div className="flex max-sm:flex-col">
        <label className="sr-only" htmlFor={id}>{label}</label>
        <input
          {...certificateIdInput}
          aria-describedby={form.error ? errorId : undefined}
          aria-invalid={form.error ? true : undefined}
          className="id-field min-h-[60px] min-w-0 flex-1 px-4 font-mono text-[17px] text-neutral-900 placeholder:text-neutral-500 focus-visible:-outline-offset-2 md:text-[18px]"
          id={id}
          onChange={form.onChange}
          placeholder="3f2b8c1e-5a6d-…"
          value={form.value}
        />
        {children}
      </div>
      {form.error && <p className="border-t border-line px-4 py-2.5 text-body-sm text-danger-700" id={errorId}>{form.error}</p>}
    </form>
  );
}
