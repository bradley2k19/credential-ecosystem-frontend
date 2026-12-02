import { clsx } from "clsx";
import type { ComponentProps } from "react";

/** A square button with only an icon. `label` is its accessible name, so it is required. */
export function IconButton({ label, size = "md", className, children, type = "button", ...props }: Omit<ComponentProps<"button">, "aria-label"> & { label: string; size?: "sm" | "md" }) {
  return (
    <button
      aria-label={label}
      className={clsx(
        "inline-flex shrink-0 items-center justify-center rounded-md text-neutral-600 transition-colors duration-(--duration-fast) hover:bg-neutral-50 hover:text-neutral-900 disabled:cursor-not-allowed disabled:text-neutral-300 max-md:size-11",
        size === "sm" ? "md:size-8 [&_svg]:size-4" : "md:size-10 [&_svg]:size-5",
        className,
      )}
      type={type}
      {...props}
    >
      {children}
    </button>
  );
}
