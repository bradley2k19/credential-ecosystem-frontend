import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/**
 * The top of every signed-in page: its name (the same as in the sidebar) and, on the same row, its main action. Nothing else.
 * Facts and explanations go into the block they belong to.
 */
export function PageHeader({ title, actions, back }: {
  title: string;
  actions?: ReactNode;
  /** The page this one belongs to, when it is not in the sidebar itself. */
  back?: { href: string; label: string };
}) {
  return (
    <div className="flex flex-col items-start gap-2">
      {back && <Link className="text-link inline-flex items-center gap-1.5 rounded-sm text-body-sm font-semibold max-md:min-h-11" href={back.href}><ArrowLeft aria-hidden="true" className="size-4" />{back.label}</Link>}
      <div className="flex min-h-11 w-full flex-wrap items-center justify-between gap-x-8 gap-y-3">
        <h1 className="page-title min-w-0 wrap-anywhere">{title}</h1>
        {/* Several actions fill the width of a phone; a single one stays beside the title. */}
        {actions && <div className="flex flex-wrap gap-3 max-md:has-[>:nth-child(2)]:w-full max-md:*:grow">{actions}</div>}
      </div>
    </div>
  );
}
