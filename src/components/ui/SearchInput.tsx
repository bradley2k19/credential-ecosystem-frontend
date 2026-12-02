"use client";

import { clsx } from "clsx";
import { Search, X } from "lucide-react";
import type { ComponentProps } from "react";
import { Input } from "@/components/ui/Field";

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
