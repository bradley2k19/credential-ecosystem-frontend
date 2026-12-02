import type { ReactNode } from "react";

/** The title, one sentence and the form of a page inside AuthFrame. */
export function AuthSection({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <>
      <div className="mb-6">
        <h1 className="font-serif text-h1">{title}</h1>
        <p className="mt-2 text-body text-neutral-600">{subtitle}</p>
      </div>
      {children}
    </>
  );
}
