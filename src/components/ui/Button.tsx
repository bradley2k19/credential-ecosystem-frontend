import { cva, type VariantProps } from "class-variance-authority";
import { clsx } from "clsx";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

/** The look of a button, also used for links that act like one (ButtonLink) and for file-input labels. */
export const buttonStyles = cva(
  "inline-flex items-center justify-center gap-2 rounded-md border font-semibold transition-colors duration-(--duration-fast) disabled:cursor-not-allowed [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        /** The one main action of an area. */
        primary: "border-transparent bg-brand-700 text-white hover:bg-brand-800 disabled:bg-brand-100 disabled:text-neutral-700 disabled:aria-busy:bg-brand-700 disabled:aria-busy:text-white",
        secondary: "border-neutral-200 bg-white text-neutral-900 shadow-sm hover:bg-neutral-50 disabled:border-neutral-100 disabled:bg-neutral-25 disabled:text-neutral-500 disabled:shadow-none",
        ghost: "border-transparent bg-transparent text-brand-700 hover:bg-brand-50 hover:text-brand-800 disabled:bg-transparent disabled:text-neutral-500",
        /** Irreversible or restricting actions, always behind a confirmation. */
        destructive: "border-transparent bg-danger-700 text-white hover:bg-danger-900 disabled:bg-danger-50 disabled:text-neutral-700 disabled:aria-busy:bg-danger-700 disabled:aria-busy:text-white",
        /** An action inside text. */
        link: "border-transparent bg-transparent text-brand-700 underline underline-offset-3 hover:text-brand-800 disabled:text-neutral-500",
      },
      size: {
        sm: "text-code max-md:text-body-sm",
        md: "text-body-sm max-md:text-body",
        /** Touch layouts, and the single action of a public form. */
        lg: "text-body",
      },
      fullWidth: { true: "w-full", false: "" },
    },
    // On phones every button is at least 44 px high. A link button has no box, so it has no size.
    compoundVariants: [
      { variant: ["primary", "secondary", "ghost", "destructive"], size: "sm", className: "min-h-8 px-3 py-1 max-md:min-h-11 max-md:px-4" },
      { variant: ["primary", "secondary", "ghost", "destructive"], size: "md", className: "min-h-10 px-4 py-2 max-md:min-h-12" },
      { variant: ["primary", "secondary", "ghost", "destructive"], size: "lg", className: "min-h-12 px-5 py-3" },
    ],
    defaultVariants: { variant: "secondary", size: "md", fullWidth: false },
  },
);

type ButtonStyleProps = VariantProps<typeof buttonStyles>;

/**
 * `loading` keeps the button's place and colour, shows a spinner with `loadingText`, and blocks a second click.
 * The type is "button" unless set, so a button inside a form never submits it by accident.
 */
export function Button({ variant, size, fullWidth, loading = false, loadingText, icon, className, children, disabled, type = "button", ...props }: ComponentProps<"button"> & ButtonStyleProps & {
  loading?: boolean;
  loadingText?: string;
  icon?: ReactNode;
}) {
  return (
    <button aria-busy={loading || undefined} className={clsx(buttonStyles({ variant, size, fullWidth }), className)} disabled={disabled || loading} type={type} {...props}>
      {loading ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : icon}
      {loading && loadingText ? loadingText : children}
    </button>
  );
}

/** A link that looks like a button: it goes somewhere, it does not do something. */
export function ButtonLink({ variant, size, fullWidth, icon, className, children, ...props }: ComponentProps<typeof Link> & ButtonStyleProps & { icon?: ReactNode }) {
  return <Link className={clsx(buttonStyles({ variant, size, fullWidth }), className)} {...props}>{icon}{children}</Link>;
}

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
