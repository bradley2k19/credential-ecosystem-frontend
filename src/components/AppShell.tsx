"use client";

import { clsx } from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, PanelLeft, PanelLeftOpen, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { displayFonts } from "@/components/public/displayFonts";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { Logo } from "@/components/ui/Logo";
import { PagePositionContext } from "@/components/ui/PageHeader";
import { IdentityCard, isActive, navNumber, onCharcoalControl, SidebarNav, type ShellIdentity, type ShellNavItem } from "@/components/ui/SidebarNav";
import { Tooltip } from "@/components/ui/Tooltip";
import { BRAND } from "@/lib/brand";

export type { ShellIdentity, ShellNavItem };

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

/**
 * The frame of every signed-in page: the charcoal sidebar (248 px, or a 64 px rail of icons with tooltips), the top bar on
 * paper, and on phones a charcoal drawer. Each role's layout supplies the identity card, the navigation and the tools.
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

  const rail = !expanded;

  // The pages number themselves after the sidebar: "[ 01 ] Overview".
  const index = items.findIndex((item) => isActive(item, pathname));
  const label = items[index]?.label ?? "";
  const position = useMemo(() => (label ? { number: navNumber(index), label } : null), [index, label]);

  return (
    <div className={clsx(displayFonts, "flex min-h-dvh bg-background")}>
      <a className="sr-only rounded-md bg-white px-4 py-2 text-body-sm font-semibold text-brand-700 shadow-md focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-(--z-tooltip)" href="#main-content">Skip to the main content</a>

      <aside
        className={clsx("sticky top-0 z-(--z-sidebar) hidden h-dvh shrink-0 flex-col overflow-x-hidden bg-sidebar on-charcoal transition-[width] duration-(--duration-base) ease-standard md:flex", expanded ? "w-(--sidebar-width)" : "w-(--rail-width)")}
        data-sidebar-state={expanded ? "expanded" : "rail"}
        id={sidebarId}
      >
        <div className={clsx("flex min-h-0 flex-1 flex-col", rail ? "items-center gap-1 px-2 py-3" : "gap-2 px-3 py-4")}>
          {rail ? (
            <Link aria-label={`${BRAND.name} home`} className="mb-2 rounded-lg" href={homeHref}><Logo className="size-8" decorative tone="reversed" variant="mark" /></Link>
          ) : (
            <div className="flex items-center justify-between pl-2">
              <Link aria-label={`${BRAND.name} home`} className="rounded-sm" href={homeHref}><Logo className="h-[22px] w-auto" decorative tone="reversed" /></Link>
              <IconButton aria-controls={sidebarId} aria-expanded className={onCharcoalControl} label="Collapse sidebar" onClick={toggleSidebar} size="sm"><PanelLeft aria-hidden="true" /></IconButton>
            </div>
          )}
          {identity && !rail && <IdentityCard identity={identity} />}

          {/* Its sides reach into the padding, so the focus ring of a full-width link is not cut off by the scrolling. */}
          <SidebarNav className={clsx("-mx-2 min-h-0 flex-1 scroll-py-2 overflow-y-auto px-2 py-1", rail && "no-scrollbar w-(--rail-width)")} items={items} label={navigationLabel} mode={rail ? "rail" : "expanded"} pathname={pathname} />

          {rail && (
            <Tooltip label="Expand sidebar">
              <IconButton aria-controls={sidebarId} aria-expanded={false} className={onCharcoalControl} label="Expand sidebar" onClick={toggleSidebar}><PanelLeftOpen aria-hidden="true" /></IconButton>
            </Tooltip>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className={clsx("sticky top-0 z-(--z-sticky) flex h-14 shrink-0 items-center gap-2 border-b border-line bg-paper px-1.5 md:h-(--topbar-height) md:px-8 lg:px-[52px]", toolPage && "lg:hidden")}>
          <IconButton aria-controls={drawerId} aria-expanded={drawerOpen} className="md:hidden" label="Open menu" onClick={openDrawer}><Menu aria-hidden="true" /></IconButton>
          <Link aria-label={`${BRAND.name} home`} className="mx-auto rounded-sm md:hidden" href={homeHref}><Logo className="h-5 w-auto" decorative /></Link>
          {/* The rail has no identity card, so the top bar says whose workspace this is. */}
          <span className="hidden min-w-0 truncate text-body-sm text-neutral-600 md:block">{rail && identity && identity.name !== email ? identity.name : ""}</span>
          <div className="flex items-center gap-2 md:ml-auto">
            {toolbar ?? <span aria-hidden="true" className="size-11 md:hidden" />}
            {account && (
              <Link aria-current={pathname === account.href ? "page" : undefined} className="hidden rounded-sm text-body-sm font-semibold text-link md:block" href={account.href}>{account.label}</Link>
            )}
            {(toolbar || account) && <span aria-hidden="true" className="mx-1 hidden h-6 w-px bg-line md:block" />}
            <span className="hidden max-w-64 truncate font-mono text-code text-neutral-600 md:block" title={email}>{email}</span>
            <button className="text-link ml-3 hidden rounded-sm text-body-sm font-semibold md:block" onClick={onLogout} type="button">Sign out</button>
          </div>
        </header>

        <main className={clsx("min-w-0 flex-1 px-4 pt-6 pb-12 focus:outline-none", toolPage ? "lg:p-0" : "md:px-8 md:pt-9 md:pb-16 lg:px-[52px]")} id="main-content" tabIndex={-1}>
          <div className={toolPage ? "mx-auto max-w-5xl lg:max-w-none" : "mx-auto max-w-(--content-max)"}><PagePositionContext value={position}>{children}</PagePositionContext></div>
        </main>
      </div>

      <dialog
        aria-label={navigationLabel}
        className="m-0 h-dvh max-h-none w-[300px] max-w-[85vw] bg-sidebar p-0 text-white shadow-md on-charcoal backdrop:bg-scrim open:flex open:flex-col md:hidden"
        id={drawerId}
        // A click on the dialog element itself (not its contents) is a click on the backdrop, outside the drawer.
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
        onClose={() => setDrawerOpen(false)}
        ref={drawerRef}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-sidebar-divider pr-1.5 pl-4">
          <Logo className="h-5 w-auto" tone="reversed" />
          <IconButton className={onCharcoalControl} label="Close menu" onClick={() => drawerRef.current?.close()}><X aria-hidden="true" /></IconButton>
        </div>
        {identity && <div className="shrink-0 px-3 pt-4"><IdentityCard identity={identity} /></div>}
        <SidebarNav className="min-h-0 flex-1 scroll-py-2 overflow-y-auto p-3" items={items} label={navigationLabel} mode="touch" onNavigate={() => drawerRef.current?.close()} pathname={pathname} />
        <div className="flex shrink-0 flex-col gap-2.5 border-t border-sidebar-divider p-4">
          <p className="text-code break-all text-sidebar-icon">Signed in as {email}</p>
          {account && <Link className="flex min-h-11 items-center rounded-md text-body font-semibold text-white" href={account.href} onClick={() => drawerRef.current?.close()}>{account.label}</Link>}
          <Button onClick={onLogout} size="lg" variant="onCharcoalOutline">Sign out</Button>
        </div>
      </dialog>
    </div>
  );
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
