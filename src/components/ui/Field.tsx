"use client";

import { clsx } from "clsx";
import { CircleAlert } from "lucide-react";
import { useId, type ComponentProps, type ReactNode } from "react";

/** What Field passes to its control, so the hint and the error are announced with it. */
export interface FieldControlProps {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
}

/**
 * A labelled form row: the label above, the control, then the error (when there is one) and the hint under it.
 * The control comes from a function that receives its id and ARIA attributes:
 * `<Field label="Email" error={error}>{(control) => <Input {...control} type="email" />}</Field>`
 */
export function Field({ label, hint, error, optional = false, id, className, children }: {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  optional?: boolean;
  id?: string;
  className?: string;
  children: (control: FieldControlProps) => ReactNode;
}) {
  "use no memo"; // Its children are new on every render, so the compiler's cache would never hit; it only costs bytes.
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const hintId = `${controlId}-hint`;
  const errorId = `${controlId}-error`;
  const describedBy = [error ? errorId : "", hint ? hintId : ""].filter(Boolean).join(" ");
  return (
    <div className={clsx("flex min-w-0 flex-col gap-1.5", className)}>
      <label className="text-body-sm font-semibold text-neutral-900" htmlFor={controlId}>
        {label}
        {optional && <span className="font-normal text-neutral-600"> (optional)</span>}
      </label>
      {children({ id: controlId, "aria-describedby": describedBy || undefined, "aria-invalid": error ? true : undefined })}
      {error && (
        <p className="flex items-start gap-1.5 text-code text-danger-700" id={errorId}>
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span className="min-w-0 wrap-anywhere">{error}</span>
        </p>
      )}
      {hint && <p className="text-code text-neutral-600" id={hintId}>{hint}</p>}
    </div>
  );
}

// The read-only look is set only by Input's own `readOnly`: the CSS :read-only state also matches selects and buttons.
export const controlStyles = "w-full min-w-0 rounded-md border border-neutral-300 bg-white px-3 py-2 text-body-sm text-neutral-900 transition-colors duration-(--duration-fast) placeholder:text-neutral-500 focus:border-brand-600 focus-visible:outline-offset-0 disabled:cursor-not-allowed disabled:border-neutral-100 disabled:bg-neutral-50 disabled:text-neutral-600 aria-invalid:border-danger-700 max-md:min-h-12 max-md:text-body";

export function Input({ className, mono = false, readOnly, ...props }: ComponentProps<"input"> & { mono?: boolean }) {
  return <input className={clsx(controlStyles, "min-h-10", mono && "font-mono", readOnly && "border-neutral-100! bg-neutral-50! text-neutral-600!", className)} readOnly={readOnly} {...props} />;
}
