"use client";

import type { ReactNode } from "react";
import { certificateIdInput, useCertificateIdForm } from "@/lib/useCertificateIdForm";

/** The certificate ID field in the home page's navy hero. `children` is its submit button, drawn by the server page. */
export function HeroIdForm({ children }: { children: ReactNode }) {
  const form = useCertificateIdForm();
  const errorId = "hero-certificate-uid-error";
  return (
    // White again inside navy, so its focus rings are the blue ones.
    <form aria-label="Verify a certificate" className="relative rounded-lg bg-white p-2 shadow-lg [--focus:var(--brand-600)]" noValidate onSubmit={form.onSubmit} role="search">
      <div className="flex gap-2">
        <label className="sr-only" htmlFor="hero-certificate-uid">Certificate ID</label>
        <input
          {...certificateIdInput}
          aria-describedby={form.error ? errorId : undefined}
          aria-invalid={form.error ? true : undefined}
          className="min-h-14 min-w-0 flex-1 rounded-md px-3 font-mono text-body text-neutral-900 placeholder:text-neutral-600"
          id="hero-certificate-uid"
          onChange={form.onChange}
          placeholder="Enter a certificate ID"
          value={form.value}
        />
        {children}
      </div>
      {form.error && <p className="px-3 pt-1.5 pb-1 text-code text-danger-700" id={errorId}>{form.error}</p>}
    </form>
  );
}
