import { clsx } from "clsx";
import { LoaderCircle } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

const base = "inline-flex items-center justify-center gap-2 rounded-md border font-semibold transition-colors duration-(--duration-fast) disabled:cursor-not-allowed [&_svg]:shrink-0";

const variants = {
  /** The one main action of an area. */
  primary: "border-transparent bg-brand-700 text-white hover:bg-brand-800 disabled:bg-brand-100 disabled:text-neutral-700 disabled:aria-busy:bg-brand-700 disabled:aria-busy:text-white",
  secondary: "border-neutral-200 bg-white text-neutral-900 shadow-sm hover:bg-neutral-50 disabled:border-neutral-100 disabled:bg-neutral-25 disabled:text-neutral-500 disabled:shadow-none",
  ghost: "border-transparent bg-transparent text-brand-700 hover:bg-brand-50 hover:text-brand-800 disabled:bg-transparent disabled:text-neutral-500",
  /** Irreversible or restricting actions, always behind a confirmation. */
  destructive: "border-transparent bg-danger-700 text-white hover:bg-danger-900 disabled:bg-danger-50 disabled:text-neutral-700 disabled:aria-busy:bg-danger-700 disabled:aria-busy:text-white",
  /** Public marketing pages only: the main action on white or parchment, then the main and the second one on navy. */
  navy: "border-transparent bg-navy text-white hover:bg-brand-800 disabled:bg-brand-100 disabled:text-neutral-700 disabled:aria-busy:bg-navy disabled:aria-busy:text-white",
  onNavy: "border-transparent bg-white text-navy hover:bg-brand-50",
  onNavyOutline: "border-white/50 bg-transparent text-white hover:bg-white/10",
  /** An action inside text. It has no box, so it has no size either. */
  link: "border-transparent bg-transparent text-brand-700 underline underline-offset-3 hover:text-brand-800 disabled:text-neutral-500",
};

// On phones every button is at least 44 px high.
const sizes = {
  sm: "min-h-8 px-3 py-1 text-code max-md:min-h-11 max-md:px-4 max-md:text-body-sm",
  md: "min-h-10 px-4 py-2 text-body-sm max-md:min-h-12 max-md:text-body",
  /** Touch layouts, and the single action of a public form. */
  lg: "min-h-12 px-5 py-3 text-body",
  /** The main actions of the public marketing pages and the scanner. */
  xl: "min-h-14 px-6 py-3 text-[17px]/6",
};

export interface ButtonStyleProps {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  fullWidth?: boolean;
}

/** The look of a button, also for links that act like one (ButtonLink) and for file-input labels. */
export function buttonStyles({ variant = "secondary", size = "md", fullWidth = false }: ButtonStyleProps = {}) {
  return clsx(base, variants[variant], variant !== "link" && sizes[size], fullWidth && "w-full");
}

/**
 * `loading` keeps the button's place and colour, shows a spinner with `loadingText`, and blocks a second click.
 * The type is "button" unless set, so a button inside a form never submits it by accident.
 */
export function Button({ variant, size, fullWidth, loading = false, loadingText, icon, className, children, disabled, type = "button", ...props }: ComponentProps<"button"> & ButtonStyleProps & {
  loading?: boolean;
  loadingText?: string;
  icon?: ReactNode;
}) {
  "use no memo"; // Its children are new on every render, so the compiler's cache would never hit; it only costs bytes.
  return (
    <button aria-busy={loading || undefined} className={clsx(buttonStyles({ variant, size, fullWidth }), className)} disabled={disabled || loading} type={type} {...props}>
      {loading ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : icon}
      {loading && loadingText ? loadingText : children}
    </button>
  );
}
