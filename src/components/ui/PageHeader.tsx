"use client";

import { clsx } from "clsx";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { createContext, useContext, type CSSProperties, type ReactNode } from "react";

/** Where the open page is in the sidebar: its number ("01") and name. The app shell sets it, so the two always agree. */
export const PagePositionContext = createContext<{ number: string; label: string } | null>(null);

/** The one serif italic word (or two) of a page title, in brass. */
export function Accent({ children }: { children: ReactNode }) {
  return <span className="display-accent">{children}</span>;
}

/**
 * The top of every signed-in page: `[ 01 ] Students`, then a heavy title of two lines with one `<Accent>` word, and the page's
 * main action on the right. Below 1024 px the two lines run on as one.
 */
export function PageHeader({ lines, detail, label, description, actions, back }: {
  lines: [ReactNode, ReactNode];
  /** Follows the page's name in the label: "[ 01 ] Students · Example University". */
  detail?: ReactNode;
  /** The label of a page that is not in the sidebar. */
  label?: string;
  description?: ReactNode;
  actions?: ReactNode;
  /** The page this one belongs to, when it is not in the sidebar itself. */
  back?: { href: string; label: string };
}) {
  const position = useContext(PagePositionContext);
  const name = label ?? (position ? <><span aria-hidden="true">[ {position.number} ] </span>{position.label}</> : null);
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
      <div className="max-w-[900px] min-w-0">
        {back && <Link className="text-link mb-4 inline-flex items-center gap-1.5 rounded-sm text-body-sm font-semibold max-md:min-h-11" href={back.href}><ArrowLeft aria-hidden="true" className="size-4" />{back.label}</Link>}
        {(name || detail) && <p className="mono-label text-brass-dark">{name}{name && detail ? " · " : null}{detail}</p>}
        <h1 className="mt-3 display-heavy text-[40px]/[1.02] wrap-anywhere lg:text-title">
          {lines.map((line, index) => (
            <span key={index}>
              {index > 0 && " "}
              <span className="title-line" style={{ "--wait": `${index * 0.1}s` } as CSSProperties}><span>{line}</span></span>
            </span>
          ))}
        </h1>
        {description && <div className={clsx("mt-4 max-w-[680px] text-[17px]/[26px] text-neutral-700")}>{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-3 max-md:w-full max-md:*:flex-1 lg:pb-1">{actions}</div>}
    </div>
  );
}
