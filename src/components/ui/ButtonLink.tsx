import { clsx } from "clsx";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { buttonStyles, type ButtonStyleProps } from "@/components/ui/Button";

/** A link that looks like a button: it goes somewhere, it does not do something. */
export function ButtonLink({ variant, size, fullWidth, icon, className, children, ...props }: ComponentProps<typeof Link> & ButtonStyleProps & { icon?: ReactNode }) {
  return <Link className={clsx(buttonStyles({ variant, size, fullWidth }), className)} {...props}>{icon}{children}</Link>;
}
