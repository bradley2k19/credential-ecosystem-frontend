"use client";

import { clsx } from "clsx";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { Fragment, useId } from "react";
import { AssetImage } from "@/components/AssetImage";
import { Breakable } from "@/components/ui/Breakable";
import { Tooltip } from "@/components/ui/Tooltip";

export interface ShellNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** The heading this item sits under; consecutive items of one group are listed together. */
  group?: string;
  /** Other path prefixes under which this item also counts as the current page. */
  activeUnder?: string[];
  /** A count shown next to the label (and on the icon in the rail); hidden when 0. */
  badge?: number;
  /** What the count is, for screen readers: "unread", "waiting". */
  badgeLabel?: string;
  /** Amber for work that waits for a decision; brass for news. */
  badgeTone?: "news" | "warning";
}

/** Whose workspace this is: the card at the top of the sidebar. */
export interface ShellIdentity {
  /** The small label above the name: "Issuing as", "Employer". */
  tag: string;
  name: string;
  detail?: string;
  /** The detail is good news ("Verified institution"). */
  detailTone?: "default" | "success";
  /** API path of the organisation's logo. */
  logoPath?: string | null;
}

/**
 * Colours of a control on the charcoal sidebar, for IconButton and the like. The container carries `on-charcoal`, which makes
 * the focus ring brass: the usual dark one cannot be seen on charcoal.
 */
export const onCharcoalControl = "text-sidebar-icon! hover:bg-sidebar-hover! hover:text-white!";

/** The number of an item in the sidebar: "01". */
const navNumber = (index: number) => String(index + 1).padStart(2, "0");

function isActive(item: ShellNavItem, pathname: string) {
  return [item.href, ...(item.activeUnder ?? [])].some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

/** Consecutive items with the same group heading. */
function groupItems(items: ShellNavItem[]) {
  const groups: { name?: string; items: ShellNavItem[] }[] = [];
  for (const item of items) {
    const last = groups.at(-1);
    if (last && last.name === item.group) last.items.push(item);
    else groups.push({ name: item.group, items: [item] });
  }
  return groups;
}

/**
 * The navigation on charcoal: numbers and labels (`expanded`), icons with tooltips (`rail`), or large rows for the phone
 * drawer (`touch`). Put it in a container with `bg-sidebar on-charcoal`.
 */
export function SidebarNav({ items, pathname, mode, label, className, onNavigate }: {
  items: ShellNavItem[];
  pathname: string;
  mode: "expanded" | "rail" | "touch";
  label: string;
  className?: string;
  onNavigate?: () => void;
}) {
  const id = useId();
  const rail = mode === "rail";
  return (
    <nav aria-label={label} className={className}>
      {groupItems(items).map((group, index) => (
        <Fragment key={group.name ?? index}>
          {rail && index > 0 && <span aria-hidden="true" className="mx-2 my-1.5 block h-px bg-sidebar-divider" />}
          {!rail && group.name && <p className="mono-label px-3 pt-3.5 pb-1 text-[10px]! text-sidebar-label" id={`${id}-${group.name}`}>{group.name}</p>}
          <ul aria-label={rail ? group.name : undefined} aria-labelledby={!rail && group.name ? `${id}-${group.name}` : undefined} className={clsx("flex flex-col", rail && "gap-0.5")}>
            {group.items.map((item) => <li key={item.href}><SidebarLink active={isActive(item, pathname)} item={item} mode={mode} number={navNumber(items.indexOf(item))} onNavigate={onNavigate} /></li>)}
          </ul>
        </Fragment>
      ))}
    </nav>
  );
}

function SidebarLink({ item, active, number, mode, onNavigate }: { item: ShellNavItem; active: boolean; number: string; mode: "expanded" | "rail" | "touch"; onNavigate?: () => void }) {
  const Icon = item.icon;
  const rail = mode === "rail";
  const badge = item.badge && item.badge > 0 ? (item.badge > 99 ? "99+" : String(item.badge)) : "";
  const badgeText = badge ? `, ${badge} ${item.badgeLabel ?? "new"}` : "";
  const badgeColours = item.badgeTone === "warning" ? "bg-warning-50 text-warning-700" : "bg-brass-light text-charcoal";

  const link = (
    <Link
      aria-current={active ? "page" : undefined}
      aria-label={rail ? `${item.label}${badgeText}` : undefined}
      className={clsx(
        "group flex items-center transition-colors duration-(--duration-fast)",
        rail ? "mx-auto size-11 justify-center" : clsx("gap-3 px-3 text-body font-semibold", mode === "touch" ? "min-h-12" : "min-h-10"),
        // The current page: a brass bar on its left edge.
        active ? "bg-sidebar-active text-on-charcoal shadow-[inset_3px_0_0_var(--brass-light)]" : "text-sidebar-text hover:bg-sidebar-hover hover:text-white",
      )}
      data-nav-item={item.href}
      href={item.href}
      onClick={onNavigate}
    >
      {rail ? (
        <span className="relative shrink-0">
          <Icon aria-hidden="true" className={clsx("size-5", active ? "text-sidebar-active-icon" : "text-sidebar-icon")} />
          {/* In the rail the count sits on the icon, so it shows even without the label. */}
          {badge && <span aria-hidden="true" className={clsx("absolute -top-2 -right-2.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-sidebar px-0.5 text-[10px] leading-none font-semibold", badgeColours)} data-nav-badge="">{badge}</span>}
        </span>
      ) : (
        <span aria-hidden="true" className={clsx("nav-number shrink-0 font-mono text-caption", active ? "text-sidebar-active-icon" : "text-sidebar-label")} data-number={number} />
      )}
      {!rail && <span className="min-w-0 py-1.5 wrap-anywhere">{item.label}</span>}
      {!rail && badge && (
        <span className={clsx("ml-auto rounded-full px-2 text-caption/5 font-semibold", badgeColours)} data-nav-badge="">
          {badge}<span className="sr-only"> {item.badgeLabel ?? "new"}</span>
        </span>
      )}
    </Link>
  );
  return rail ? <Tooltip label={`${item.label}${badgeText}`}>{link}</Tooltip> : link;
}

/** Whose workspace this is, between two thin rules. */
export function IdentityCard({ identity }: { identity: ShellIdentity }) {
  return (
    <div className="mx-2 flex items-center gap-3 border-y border-sidebar-border py-3" data-shell-identity="">
      {identity.logoPath && <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-white"><AssetImage alt="" className="max-h-8 max-w-8 object-contain" path={identity.logoPath} /></span>}
      <div className="min-w-0">
        <p className="mono-label text-[10px]! text-brass-light">{identity.tag}</p>
        <p className="text-[17px]/[22px] font-semibold wrap-anywhere text-on-charcoal">{identity.name.includes("@") ? <Breakable>{identity.name}</Breakable> : identity.name}</p>
        {identity.detail && (
          <p className={clsx("flex items-center gap-1.5 text-code/[18px]", identity.detailTone === "success" ? "text-sidebar-success" : "text-on-charcoal-muted")}>
            {identity.detailTone === "success" && <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />}
            <span className="wrap-anywhere">{identity.detail}</span>
          </p>
        )}
      </div>
    </div>
  );
}
