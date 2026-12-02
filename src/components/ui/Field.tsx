"use client";

import { clsx } from "clsx";
import { ChevronDown, CircleAlert, Eye, EyeOff, Search, X } from "lucide-react";
import { useId, useState, type ComponentProps, type ReactNode } from "react";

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
const controlStyles = "w-full min-w-0 rounded-md border border-neutral-300 bg-white px-3 py-2 text-body-sm text-neutral-900 transition-colors duration-(--duration-fast) placeholder:text-neutral-500 focus:border-brand-600 focus-visible:outline-offset-0 disabled:cursor-not-allowed disabled:border-neutral-100 disabled:bg-neutral-50 disabled:text-neutral-600 aria-invalid:border-danger-700 max-md:min-h-12 max-md:text-body";

export function Input({ className, mono = false, readOnly, ...props }: ComponentProps<"input"> & { mono?: boolean }) {
  return <input className={clsx(controlStyles, "min-h-10", mono && "font-mono", readOnly && "border-neutral-100! bg-neutral-50! text-neutral-600!", className)} readOnly={readOnly} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={clsx(controlStyles, "min-h-20 resize-y", className)} {...props} />;
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <span className={clsx("relative block", className)}>
      <select className={clsx(controlStyles, "min-h-10 appearance-none pr-9")} {...props}>{children}</select>
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-neutral-600" />
    </span>
  );
}

/** A password input with a button that shows what was typed. */
export function PasswordInput({ className, ...props }: Omit<ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <span className="relative block">
      <Input className={clsx("pr-12", className)} {...props} type={visible ? "text" : "password"} />
      <button
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute inset-y-0.5 right-0.5 flex w-11 items-center justify-center rounded-md text-neutral-600 hover:text-neutral-900"
        onClick={() => setVisible(!visible)}
        type="button"
      >
        {visible ? <EyeOff aria-hidden="true" className="size-[18px]" /> : <Eye aria-hidden="true" className="size-[18px]" />}
      </button>
    </span>
  );
}

/** A search box: its label is for screen readers only, and a button clears it. */
export function SearchInput({ label, value, onValueChange, className, ...props }: Omit<ComponentProps<"input">, "value" | "onChange" | "type"> & {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
}) {
  return (
    <span className={clsx("relative block", className)}>
      <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2 text-neutral-500" />
      <Input aria-label={label} autoComplete="off" className="pr-10 pl-10" onChange={(event) => onValueChange(event.target.value)} spellCheck={false} type="text" value={value} {...props} />
      {value && (
        <button aria-label="Clear search" className="absolute inset-y-0.5 right-0.5 flex w-9 items-center justify-center rounded-md text-neutral-600 hover:text-neutral-900 max-md:w-11" onClick={() => onValueChange("")} type="button">
          <X aria-hidden="true" className="size-4" />
        </button>
      )}
    </span>
  );
}
