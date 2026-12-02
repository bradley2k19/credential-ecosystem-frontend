"use client";

import { clsx } from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Menu, PanelLeft, PanelLeftOpen, X, type LucideIcon } from "lucide-react";
import { Fragment, useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { AssetImage } from "@/components/AssetImage";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { Logo } from "@/components/ui/Logo";
import { Tooltip } from "@/components/ui/Tooltip";
import { BRAND } from "@/lib/brand";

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
  /** Amber for work that waits for a decision; blue for news. */
  badgeTone?: "brand" | "warning";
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
  /** The platform administrator's card: navy with a brass monogram. */
  platform?: boolean;
}

interface AppShellProps {
  identity?: ShellIdentity;
  homeHref: string;
  navigationLabel: string;
  items: ShellNavItem[];
  email: string;
  onLogout: () => void;
  /** An account page (such as changing the password), linked in the top bar; not a navigation item. */
  account?: { href: string; label: string };
  /**
   * The template editor: the sidebar opens as the rail whatever is saved, and from 1024 px the editor's own top bar
   * takes the place of this one.
   */
  toolPage?: boolean;
  /** Tools in the top bar, such as the notification bell. */
  toolbar?: ReactNode;
  children: ReactNode;
}

// ----- The saved sidebar preference: a display setting in localStorage, shared across tabs. Not session data. -----

const SIDEBAR_PREFERENCE_KEY = "credential-ecosystem-ui:sidebar";
type SidebarPreference = "expanded" | "collapsed";
const preferenceListeners = new Set<() => void>();

function readPreference(): SidebarPreference | null {
  try {
    const value = window.localStorage.getItem(SIDEBAR_PREFERENCE_KEY);
    return value === "expanded" || value === "collapsed" ? value : null;
  } catch {
    return null;
  }
}

function savePreference(value: SidebarPreference) {
  try {
    window.localStorage.setItem(SIDEBAR_PREFERENCE_KEY, value);
  } catch {
    // Storage can be unavailable (private windows); the choice then lasts until the page is left.
  }
  preferenceListeners.forEach((listener) => listener());
}

function subscribePreference(listener: () => void) {
  preferenceListeners.add(listener);
  const onStorage = (event: StorageEvent) => { if (event.key === SIDEBAR_PREFERENCE_KEY) listener(); };
  window.addEventListener("storage", onStorage);
  return () => {
    preferenceListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

// ----- Screen widths: the saved preference from 1024 px, always the rail from 768 px, a drawer below. -----

const WIDE_QUERY = "(min-width: 1024px)";
const MEDIUM_QUERY = "(min-width: 768px)";

function subscribeQuery(query: string) {
  return (listener: () => void) => {
    const list = window.matchMedia(query);
    list.addEventListener("change", listener);
    return () => list.removeEventListener("change", listener);
  };
}
const subscribeWide = subscribeQuery(WIDE_QUERY);
const subscribeMedium = subscribeQuery(MEDIUM_QUERY);
const readWide = () => window.matchMedia(WIDE_QUERY).matches;
const readMedium = () => window.matchMedia(MEDIUM_QUERY).matches;
const assumeWide = () => true;
const noPreference = () => null;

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

/** "Example University" → "EU". */
function initialsOf(name: string) {
  const words = name.split(/[\s@.]+/).filter(Boolean);
  return `${words[0]?.[0] ?? "?"}${words.length > 1 ? words[1][0] : ""}`.toUpperCase();
}

/**
 * The frame of every signed-in page: the sidebar (248 px, or a 64 px rail of icons with tooltips), the top bar, and on
 * phones a drawer. Each role's layout supplies the identity card, the navigation and the tools.
 *
 * Which state the sidebar has:
 * 1. from 1024 px, the saved preference (expanded when there is none); toggling saves it;
 * 2. from 768 px, always the rail. Expanding lasts until the page changes and is not saved;
 * 3. below 768 px, no sidebar: a drawer, closed by default and after navigation;
 * 4. in the template editor, always the rail. Expanding there is not saved either.
 */
export function AppShell({ identity, homeHref, navigationLabel, items, email, onLogout, account, toolPage = false, toolbar, children }: AppShellProps) {
  const pathname = usePathname();
  const sidebarId = useId();
  const drawerId = useId();
  const preference = useSyncExternalStore(subscribePreference, readPreference, noPreference);
  const isWide = useSyncExternalStore(subscribeWide, readWide, assumeWide);
  const isMedium = useSyncExternalStore(subscribeMedium, readMedium, assumeWide);

  const usesPreference = isWide && !toolPage;
  // Where the rail is the rule, the page on which it was expanded for this visit.
  const [expandedOn, setExpandedOn] = useState("");
  const expanded = usesPreference ? preference !== "collapsed" : expandedOn === pathname;

  // The drawer is a native modal dialog: it keeps focus inside, closes on Escape and returns focus to the menu button.
  const drawerRef = useRef<HTMLDialogElement>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // The drawer only exists on small screens: close it when the window grows, or when the page changes.
  useEffect(() => {
    if (isMedium) drawerRef.current?.close();
  }, [isMedium]);
  useEffect(() => {
    drawerRef.current?.close();
  }, [pathname]);

  function toggleSidebar() {
    if (usesPreference) savePreference(expanded ? "collapsed" : "expanded");
    else setExpandedOn(expanded ? "" : pathname);
  }

  function openDrawer() {
    drawerRef.current?.showModal();
    setDrawerOpen(true);
  }

  const groups = groupItems(items);
  const rail = !expanded;

  return (
    <div className="flex min-h-dvh bg-background">
      <a className="sr-only rounded-md bg-white px-4 py-2 text-body-sm font-semibold text-brand-700 shadow-md focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-(--z-tooltip)" href="#main-content">Skip to the main content</a>

      <aside
        className={clsx("sticky top-0 z-(--z-sidebar) hidden h-dvh shrink-0 flex-col overflow-x-hidden border-r border-neutral-100 bg-white transition-[width] duration-(--duration-base) ease-standard md:flex", expanded ? "w-(--sidebar-width)" : "w-(--rail-width)")}
        data-sidebar-state={expanded ? "expanded" : "rail"}
        id={sidebarId}
      >
        <div className={clsx("flex min-h-0 flex-1 flex-col", rail ? "items-center gap-1 px-2 py-3" : "gap-2 px-3 py-4")}>
          {rail ? (
            <Link aria-label={`${BRAND.name} home`} className="mb-2 rounded-lg" href={homeHref}><Logo className="size-8" decorative variant="tile" /></Link>
          ) : (
            <div className="flex items-center justify-between pl-2">
              <Link aria-label={`${BRAND.name} home`} className="rounded-sm" href={homeHref}><Logo className="h-[22px] w-auto" decorative /></Link>
              <IconButton aria-controls={sidebarId} aria-expanded label="Collapse sidebar" onClick={toggleSidebar} size="sm"><PanelLeft aria-hidden="true" /></IconButton>
            </div>
          )}
          {identity && !rail && <IdentityCard identity={identity} />}

          <nav aria-label={navigationLabel} className={clsx("min-h-0 w-full flex-1 overflow-y-auto", rail && "no-scrollbar")}>
            {groups.map((group, index) => (
              <Fragment key={group.name ?? index}>
                {rail && index > 0 && <span aria-hidden="true" className="mx-2 my-1.5 block h-px bg-neutral-100" />}
                {!rail && group.name && <p className="px-3 pt-4 pb-1.5 text-[11px]/4 font-semibold tracking-[0.08em] text-neutral-500 uppercase" id={`${sidebarId}-${group.name}`}>{group.name}</p>}
                <ul aria-label={rail ? group.name : undefined} aria-labelledby={!rail && group.name ? `${sidebarId}-${group.name}` : undefined} className="flex flex-col gap-0.5">
                  {group.items.map((item) => <li key={item.href}><SidebarLink active={isActive(item, pathname)} item={item} rail={rail} /></li>)}
                </ul>
              </Fragment>
            ))}
          </nav>

          {rail && (
            <Tooltip label="Expand sidebar">
              <IconButton aria-controls={sidebarId} aria-expanded={false} label="Expand sidebar" onClick={toggleSidebar}><PanelLeftOpen aria-hidden="true" /></IconButton>
            </Tooltip>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className={clsx("sticky top-0 z-(--z-sticky) flex h-14 shrink-0 items-center gap-2 border-b border-neutral-100 bg-white px-1.5 md:h-(--topbar-height) md:px-6", toolPage && "lg:hidden")}>
          <IconButton aria-controls={drawerId} aria-expanded={drawerOpen} className="md:hidden" label="Open menu" onClick={openDrawer}><Menu aria-hidden="true" /></IconButton>
          <Link aria-label={`${BRAND.name} home`} className="mx-auto rounded-sm md:hidden" href={homeHref}><Logo className="h-5 w-auto" decorative /></Link>
          {/* The rail has no identity card, so the top bar says whose workspace this is. */}
          <span className="hidden min-w-0 truncate text-body-sm text-neutral-600 md:block">{rail && identity ? identity.name : ""}</span>
          <div className="flex items-center gap-2 md:ml-auto">
            {toolbar ?? <span aria-hidden="true" className="size-11 md:hidden" />}
            {account && (
              <Link aria-current={pathname === account.href ? "page" : undefined} className="hidden rounded-sm text-body-sm font-semibold text-brand-700 hover:text-brand-800 hover:underline md:block" href={account.href}>{account.label}</Link>
            )}
            {(toolbar || account) && <span aria-hidden="true" className="mx-1 hidden h-6 w-px bg-neutral-100 md:block" />}
            <span className="hidden max-w-64 truncate text-body-sm text-neutral-700 md:block" title={email}>{email}</span>
            <Button className="ml-2 hidden! md:inline-flex!" icon={<LogOut aria-hidden="true" className="size-4" />} onClick={onLogout}>Sign out</Button>
          </div>
        </header>

        <main className={clsx("min-w-0 flex-1 px-4 pt-5 pb-10 focus:outline-none", toolPage ? "lg:p-4" : "md:p-8")} id="main-content" tabIndex={-1}>
          <div className={toolPage ? "mx-auto max-w-5xl lg:max-w-none" : "mx-auto max-w-(--content-max)"}>{children}</div>
        </main>
      </div>

      <dialog
        aria-label={navigationLabel}
        className="m-0 h-dvh max-h-none w-[300px] max-w-[85vw] bg-white p-0 text-neutral-900 shadow-md backdrop:bg-scrim open:flex open:flex-col md:hidden"
        id={drawerId}
        // A click on the dialog element itself (not its contents) is a click on the backdrop, outside the drawer.
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
        onClose={() => setDrawerOpen(false)}
        ref={drawerRef}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-neutral-100 pr-1.5 pl-4">
          <Logo className="h-5 w-auto" />
          <IconButton label="Close menu" onClick={() => drawerRef.current?.close()}><X aria-hidden="true" /></IconButton>
        </div>
        <nav aria-label={navigationLabel} className="min-h-0 flex-1 overflow-y-auto p-3">
          {identity && <div className="mb-2"><IdentityCard identity={identity} /></div>}
          {groups.map((group, index) => (
            <Fragment key={group.name ?? index}>
              {group.name && <p className="px-3 pt-4 pb-1.5 text-[11px]/4 font-semibold tracking-[0.08em] text-neutral-500 uppercase">{group.name}</p>}
              <ul className="flex flex-col gap-0.5">
                {group.items.map((item) => <li key={item.href}><SidebarLink active={isActive(item, pathname)} item={item} onNavigate={() => drawerRef.current?.close()} touch /></li>)}
              </ul>
            </Fragment>
          ))}
        </nav>
        <div className="flex shrink-0 flex-col gap-2.5 border-t border-neutral-100 p-4">
          <p className="text-code break-all text-neutral-600">Signed in as {email}</p>
          {account && <Link className="flex min-h-11 items-center text-body font-semibold text-brand-700" href={account.href} onClick={() => drawerRef.current?.close()}>{account.label}</Link>}
          <Button onClick={onLogout} size="lg">Sign out</Button>
        </div>
      </dialog>
    </div>
  );
}

/** One navigation item: icon and label, only the icon (rail), or a large row (the phone drawer). */
function SidebarLink({ item, active, rail = false, touch = false, onNavigate }: { item: ShellNavItem; active: boolean; rail?: boolean; touch?: boolean; onNavigate?: () => void }) {
  const Icon = item.icon;
  const badge = item.badge && item.badge > 0 ? (item.badge > 99 ? "99+" : String(item.badge)) : "";
  const badgeText = badge ? `, ${badge} ${item.badgeLabel ?? "new"}` : "";
  const badgeColours = item.badgeTone === "warning" ? "bg-warning-50 text-warning-700" : "bg-brand-50 text-brand-700";

  const link = (
    <Link
      aria-current={active ? "page" : undefined}
      aria-label={rail ? `${item.label}${badgeText}` : undefined}
      className={clsx(
        "flex items-center transition-colors duration-(--duration-fast)",
        rail ? "mx-auto size-11 justify-center rounded-lg" : clsx("gap-3 rounded-md px-3", touch ? "min-h-12 text-body" : "min-h-9 text-body-sm"),
        active ? "bg-brand-50 font-semibold text-brand-800" : "text-neutral-700 hover:bg-neutral-50 hover:text-neutral-900",
      )}
      data-nav-item={item.href}
      href={item.href}
      onClick={onNavigate}
    >
      <span className="relative shrink-0">
        <Icon aria-hidden="true" className={clsx(rail ? "size-5" : "size-[18px]", active ? "text-brand-700" : "text-neutral-600")} />
        {/* In the rail the count sits on the icon, so it shows even without the label. */}
        {rail && badge && (
          <span aria-hidden="true" className={clsx("absolute -top-2 -right-2.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white px-0.5 text-[10px] leading-none font-semibold text-white", item.badgeTone === "warning" ? "bg-warning-700" : "bg-brand-700")} data-nav-badge="">{badge}</span>
        )}
      </span>
      {!rail && <span className="min-w-0 truncate">{item.label}</span>}
      {!rail && badge && (
        <span className={clsx("ml-auto rounded-full px-2 text-caption/5 font-semibold", active ? "bg-white text-brand-700" : badgeColours)} data-nav-badge="">
          {badge}<span className="sr-only"> {item.badgeLabel ?? "new"}</span>
        </span>
      )}
    </Link>
  );
  return rail ? <Tooltip label={`${item.label}${badgeText}`}>{link}</Tooltip> : link;
}

function IdentityCard({ identity }: { identity: ShellIdentity }) {
  return (
    <div className={clsx("flex items-center gap-2.5 rounded-lg border p-2.5", identity.platform ? "border-navy bg-navy" : "border-neutral-100")} data-shell-identity="">
      {identity.logoPath ? (
        <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md border border-neutral-100 bg-white"><AssetImage alt="" className="max-h-7 max-w-7 object-contain" path={identity.logoPath} /></span>
      ) : (
        <span
          aria-hidden="true"
          className={clsx("flex size-8 shrink-0 items-center justify-center rounded-md text-code font-semibold", identity.platform ? "bg-brass text-navy" : "bg-brand-700 text-white")}
          style={identity.colour && isDark(identity.colour) ? { backgroundColor: identity.colour } : undefined}
        >
          {initialsOf(identity.name)}
        </span>
      )}
      <div className="min-w-0">
        <p className={clsx("truncate text-code/[18px] font-semibold", identity.platform && "text-white")} title={identity.name}>{identity.name}</p>
        <p className={clsx("truncate text-caption", identity.platform ? "text-brass-light" : identity.detailTone === "success" ? "text-success-700" : "text-neutral-600")}>{identity.detail}</p>
      </div>
    </div>
  );
}

/** Whether white initials are readable on the organisation's colour (4.5:1 or more); otherwise the brand blue is used. */
function isDark(colour: string) {
  const channels = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(colour)?.slice(1).map((hex) => {
    const value = Number.parseInt(hex, 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return channels ? 1.05 / (0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2] + 0.05) >= 4.5 : false;
}

/** Shown while the session is read, before a role's shell. */
export function SessionCheck() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 text-body-sm text-neutral-600">
      <Logo className="size-9 animate-pulse" decorative variant="mark" />
      <p role="status">Checking your session…</p>
    </main>
  );
}
