import { clsx } from "clsx";
import type { ComponentProps, ReactNode } from "react";

/** A native checkbox with its label on the right. The whole row can be pressed. */
export function Checkbox({ children, className, ...props }: Omit<ComponentProps<"input">, "type"> & { children: ReactNode }) {
  return (
    <label className={clsx("flex w-fit items-start gap-2.5 text-body-sm max-md:min-h-11 max-md:items-center", props.disabled ? "cursor-not-allowed text-neutral-600" : "cursor-pointer", className)}>
      <input className="mt-0.5 size-4 shrink-0 cursor-[inherit] accent-charcoal" type="checkbox" {...props} />
      <span className="min-w-0">{children}</span>
    </label>
  );
}
