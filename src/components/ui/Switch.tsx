import { clsx } from "clsx";
import type { ComponentProps } from "react";

/** On or off, saved as soon as it is switched. Name it with `aria-labelledby`, or wrap both in a label-like row. */
export function Switch({ checked, className, ...props }: Omit<ComponentProps<"button">, "children" | "role" | "type"> & { checked: boolean }) {
  return (
    // The button is 44 px high for fingers; the track inside it is 26 px.
    <button aria-checked={checked} className={clsx("group inline-flex h-11 shrink-0 items-center rounded-md disabled:cursor-not-allowed disabled:opacity-60", className)} role="switch" type="button" {...props}>
      <span className={clsx("inline-flex h-[26px] w-11 items-center rounded-full transition-colors duration-(--duration-fast)", checked ? "bg-brand-700 group-hover:bg-brand-800" : "bg-neutral-500 group-hover:bg-neutral-600")}>
        <span aria-hidden="true" className={clsx("size-5 rounded-full bg-white shadow-sm transition-transform duration-(--duration-fast)", checked ? "translate-x-[21px]" : "translate-x-[3px]")} />
      </span>
    </button>
  );
}
