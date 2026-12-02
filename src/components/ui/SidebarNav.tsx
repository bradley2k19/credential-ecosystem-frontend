"use client";

import { clsx } from "clsx";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { Fragment, useId } from "react";
import { AssetImage } from "@/components/AssetImage";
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
  name: string;
  detail: string;
  /** The detail is good news ("Verified institution"). */
  detailTone?: "default" | "success";
  /** API path of the organisation's logo, shown instead of its initials. */
  logoPath?: string | null;
  /** The organisation's own colour behind its initials. */
  colour?: string | null;
  /** The platform administrator's card: brass border and monogram. */
  platform?: boolean;
}

/**
 * Colours of a control on the navy sidebar, for IconButton and the like. The container carries `on-navy`, which makes
 * the focus ring brass: the usual blue one cannot be seen on navy.
 */
export const onNavyControl = "text-sidebar-icon! hover:bg-sidebar-hover! hover:text-white!";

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
 * The navigation on navy: icons and labels (`expanded`), icons with tooltips (`rail`), or large rows for the phone
 * drawer (`touch`). Put it in a container with `bg-sidebar on-navy`.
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
          {!rail && group.name && <p className="px-3 pt-4 pb-1.5 text-[11px]/4 font-semibold tracking-[0.08em] text-sidebar-label uppercase" id={`${id}-${group.name}`}>{group.name}</p>}
          <ul aria-label={rail ? group.name : undefined} aria-labelledby={!rail && group.name ? `${id}-${group.name}` : undefined} className="flex flex-col gap-0.5">
            {group.items.map((item) => <li key={item.href}><SidebarLink active={isActive(item, pathname)} item={item} mode={mode} onNavigate={onNavigate} /></li>)}
          </ul>
        </Fragment>
      ))}
    </nav>
  );
}

function SidebarLink({ item, active, mode, onNavigate }: { item: ShellNavItem; active: boolean; mode: "expanded" | "rail" | "touch"; onNavigate?: () => void }) {
  const Icon = item.icon;
  const rail = mode === "rail";
  const badge = item.badge && item.badge > 0 ? (item.badge > 99 ? "99+" : String(item.badge)) : "";
  const badgeText = badge ? `, ${badge} ${item.badgeLabel ?? "new"}` : "";
  const badgeColours = item.badgeTone === "warning" ? "bg-warning-50 text-warning-700" : "bg-brass-light text-navy";

  const link = (
    <Link
      aria-current={active ? "page" : undefined}
      aria-label={rail ? `${item.label}${badgeText}` : undefined}
      className={clsx(
        "group flex items-center transition-colors duration-(--duration-fast)",
        rail ? "mx-auto size-11 justify-center rounded-lg" : clsx("gap-3 rounded-md px-3", mode === "touch" ? "min-h-12 text-body" : "min-h-9 text-body-sm"),
        active ? "bg-sidebar-active font-semibold text-white" : "text-sidebar-text hover:bg-sidebar-hover hover:text-white",
      )}
      data-nav-item={item.href}
      href={item.href}
      onClick={onNavigate}
    >
      <span className="relative shrink-0">
        <Icon aria-hidden="true" className={clsx(rail ? "size-5" : "size-[18px]", active ? "text-sidebar-active-icon" : "text-sidebar-icon")} />
        {/* In the rail the count sits on the icon, so it shows even without the label. */}
        {rail && badge && (
          <span aria-hidden="true" className={clsx("absolute -top-2 -right-2.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-sidebar px-0.5 text-[10px] leading-none font-semibold", badgeColours)} data-nav-badge="">{badge}</span>
        )}
      </span>
      {!rail && <span className="min-w-0 truncate">{item.label}</span>}
      {!rail && badge && (
        <span className={clsx("ml-auto rounded-full px-2 text-caption/5 font-semibold", badgeColours)} data-nav-badge="">
          {badge}<span className="sr-only"> {item.badgeLabel ?? "new"}</span>
        </span>
      )}
    </Link>
  );
  return rail ? <Tooltip label={`${item.label}${badgeText}`}>{link}</Tooltip> : link;
}

/** "Example University" → "EU". */
function initialsOf(name: string) {
  const words = name.split(/[\s@.]+/).filter(Boolean);
  return `${words[0]?.[0] ?? "?"}${words.length > 1 ? words[1][0] : ""}`.toUpperCase();
}

/** Whether white initials are readable on the organisation's colour (4.5:1 or more); otherwise the brand blue is used. */
function isDark(colour: string) {
  const channels = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(colour)?.slice(1).map((hex) => {
    const value = Number.parseInt(hex, 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return channels ? 1.05 / (0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2] + 0.05) >= 4.5 : false;
}

/** The identity card, on navy. */
export function IdentityCard({ identity }: { identity: ShellIdentity }) {
  return (
    <div className={clsx("flex items-center gap-2.5 rounded-lg border p-2.5", identity.platform ? "border-brass bg-sidebar-platform" : "border-sidebar-border")} data-shell-identity="">
      {identity.logoPath ? (
        <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md bg-white"><AssetImage alt="" className="max-h-7 max-w-7 object-contain" path={identity.logoPath} /></span>
      ) : (
        // The thin border keeps the square visible when the organisation's own colour is close to navy.
        <span
          aria-hidden="true"
          className={clsx("flex size-8 shrink-0 items-center justify-center rounded-md text-code font-semibold", identity.platform ? "bg-brass text-navy" : "border border-sidebar-border bg-brand-700 text-white")}
          style={identity.colour && isDark(identity.colour) ? { backgroundColor: identity.colour } : undefined}
        >
          {initialsOf(identity.name)}
        </span>
      )}
      <div className="min-w-0">
        <p className="truncate text-code/[18px] font-semibold text-white" title={identity.name}>{identity.name}</p>
        <p className={clsx("truncate text-caption", identity.detailTone === "success" ? "text-sidebar-success" : "text-sidebar-icon")}>{identity.detail}</p>
      </div>
    </div>
  );
}
