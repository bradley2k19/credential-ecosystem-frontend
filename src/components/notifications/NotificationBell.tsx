"use client";

import { clsx } from "clsx";
import { Bell } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState, Skeleton } from "@/components/ui/states";
import { getNotifications, markAllNotificationsRead, markNotificationRead, type AppNotification } from "@/lib/api";
import { unreadNotifications } from "@/lib/liveCounts";
import { notificationHref, notificationTime, type NotificationRole } from "@/lib/notificationLinks";

const PANEL_WIDTH = 380;
const LATEST = 10;

interface PanelPosition {
  top: number;
  right: number;
  width: number;
  /** The page it was opened on: changing page closes it. */
  path: string;
}

/**
 * The bell in the top bar, with the unread count. It opens a panel with the latest notifications; clicking one marks it
 * read and goes to what it concerns. The count itself is polled by the shared live count.
 */
export function NotificationBell({ role }: { role: NotificationRole }) {
  const count = unreadNotifications.useCount();
  const router = useRouter();
  const pathname = usePathname();
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<PanelPosition | null>(null);
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [error, setError] = useState("");
  const open = position !== null && position.path === pathname;

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (!panelRef.current?.contains(target) && !buttonRef.current?.contains(target)) setPosition(null);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setPosition(null);
      buttonRef.current?.focus();
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function load() {
    setError("");
    try {
      const response = await getNotifications({ limit: LATEST });
      setItems(response.notifications);
      unreadNotifications.set(response.unreadCount);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Notifications could not be loaded.");
    }
  }

  function toggle() {
    if (open) {
      setPosition(null);
      return;
    }
    const rect = buttonRef.current!.getBoundingClientRect();
    const width = Math.min(PANEL_WIDTH, window.innerWidth - 16);
    // Under the bell, right edges in line, and always inside the window.
    const right = Math.max(8, Math.min(window.innerWidth - rect.right, window.innerWidth - width - 8));
    setPosition({ top: rect.bottom + 8, right, width, path: pathname });
    setItems(null);
    void load();
  }

  async function openItem(item: AppNotification) {
    setPosition(null);
    if (!item.isRead) {
      unreadNotifications.adjust(-1);
      try {
        await markNotificationRead(item.id);
      } catch {
        void unreadNotifications.refresh();
      }
    }
    router.push(notificationHref(role, item));
  }

  async function markAll() {
    setError("");
    try {
      await markAllNotificationsRead();
      unreadNotifications.set(0);
      setItems((current) => current?.map((item) => ({ ...item, isRead: true })) ?? current);
    } catch (markError) {
      setError(markError instanceof Error ? markError.message : "The notifications could not be marked as read.");
    }
  }

  const hasUnread = Boolean(items?.some((item) => !item.isRead)) || count > 0;

  return (
    <>
      <button
        aria-controls={open ? panelId : undefined}
        aria-expanded={open}
        aria-label={count > 0 ? `Notifications, ${count} unread` : "Notifications"}
        className={clsx("relative flex size-11 shrink-0 items-center justify-center rounded-md text-neutral-700 hover:bg-neutral-50 hover:text-neutral-900 md:size-10", open && "bg-brand-50")}
        data-notification-bell=""
        onClick={toggle}
        ref={buttonRef}
        type="button"
      >
        <Bell aria-hidden="true" className="size-5" />
        {count > 0 && (
          <span aria-hidden="true" className="absolute top-1 right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-danger-700 px-0.5 text-[10px] leading-none font-semibold text-white" data-unread-badge="">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>

      {open && (
        <div
          aria-label="Notifications"
          className="fixed z-(--z-dropdown) flex max-h-[70dvh] flex-col overflow-hidden rounded-lg border border-neutral-100 bg-white text-neutral-900 shadow-md"
          data-notification-panel=""
          id={panelId}
          ref={panelRef}
          role="dialog"
          style={{ top: position.top, right: position.right, width: position.width }}
        >
          <div className="flex items-center justify-between gap-3 border-b border-neutral-100 py-1.5 pr-1.5 pl-4">
            <p className="text-body-sm font-semibold">Notifications</p>
            <Button disabled={!hasUnread} onClick={() => void markAll()} size="sm" variant="ghost">Mark all as read</Button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {error ? (
              <p className="px-4 py-4 text-body-sm text-danger-700" role="alert">{error}</p>
            ) : items === null ? (
              <div className="flex flex-col gap-5 px-4 py-4" role="status">
                <span className="sr-only">Loading notifications</span>
                {[0, 1, 2].map((row) => <div className="flex flex-col gap-2" key={row}><Skeleton className="h-3 w-11/12" /><Skeleton className="h-2.5 w-1/3" /></div>)}
              </div>
            ) : items.length === 0 ? (
              <EmptyState drawing="bell" title="No notifications yet">New notifications will appear here.</EmptyState>
            ) : (
              <ul className="divide-y divide-neutral-50">
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      className={clsx("block w-full px-4 py-3 text-left text-body-sm focus-visible:-outline-offset-2", item.isRead ? "text-neutral-700 hover:bg-neutral-25" : "bg-brand-50/60 text-neutral-900 hover:bg-brand-50")}
                      data-notification-item={item.id}
                      onClick={() => void openItem(item)}
                      type="button"
                    >
                      {!item.isRead && <span className="sr-only">Unread: </span>}
                      <span className={clsx("block wrap-anywhere", !item.isRead && "font-semibold")}>{item.message}</span>
                      <span className="mt-0.5 block text-code text-neutral-600">{notificationTime(item.createdAt)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="border-t border-neutral-100 px-4 py-2.5 text-center text-body-sm">
            <Link className="text-link rounded-sm font-semibold" href={`/${role}/notifications`} onClick={() => setPosition(null)}>See all notifications</Link>
          </div>
        </div>
      )}
    </>
  );
}
