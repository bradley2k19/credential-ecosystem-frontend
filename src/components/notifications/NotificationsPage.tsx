"use client";

import { clsx } from "clsx";
import { Ban, Bell, FileCheck, PenLine, ScanLine, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type CSSProperties } from "react";
import { Alert } from "@/components/ui/Alert";
import { Block } from "@/components/ui/Block";
import { Button } from "@/components/ui/Button";
import { Accent, PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState, Skeleton } from "@/components/ui/states";
import { getNotifications, markAllNotificationsRead, markNotificationRead, type AppNotification } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import { unreadNotifications } from "@/lib/liveCounts";
import { notificationHref, notificationTime, type NotificationRole } from "@/lib/notificationLinks";

const PAGE_SIZE = 20;

const descriptions: Record<NotificationRole, string> = {
  student: "Checks on your certificates and updates from your institution.",
  institution: "Correction requests and checks of the certificates you issued.",
};

// What it is about. A check has the same icon whatever its result: the result is only in the text.
const icons: Record<string, { Icon: LucideIcon; tone: string }> = {
  CERT_ISSUED: { Icon: FileCheck, tone: "bg-charcoal text-brass-light" },
  CERT_REVOKED: { Icon: Ban, tone: "bg-danger-50 text-danger-700" },
  VERIFICATION_REQUEST: { Icon: ScanLine, tone: "bg-neutral-100 text-neutral-700" },
  CORRECTION_REQUEST: { Icon: PenLine, tone: "bg-charcoal text-brass-light" },
  CORRECTION_RESOLVED: { Icon: PenLine, tone: "bg-charcoal text-brass-light" },
};

/** Every notification of the signed-in student or institution, newest first, with an unread filter and paging. */
export function NotificationsPage({ role }: { role: NotificationRole }) {
  const router = useRouter();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [total, setTotal] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    void getNotifications({ page, limit: PAGE_SIZE, unreadOnly })
      .then((response) => {
        if (!active) return;
        setNotifications(response.notifications);
        setTotal(response.pagination.total);
        setUnreadCount(response.unreadCount);
        unreadNotifications.set(response.unreadCount);
      })
      .catch((loadError: unknown) => { if (active) setError(loadError instanceof Error ? loadError.message : "Your notifications could not be loaded."); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [page, unreadOnly, reloadKey]);

  function reload(changes: { page?: number; unreadOnly?: boolean } = {}) {
    setIsLoading(true);
    setError("");
    if (changes.page !== undefined) setPage(changes.page);
    if (changes.unreadOnly !== undefined) setUnreadOnly(changes.unreadOnly);
    setReloadKey((key) => key + 1);
  }

  async function markRead(item: AppNotification) {
    try {
      await markNotificationRead(item.id);
      setNotifications((current) => current.map((entry) => (entry.id === item.id ? { ...entry, isRead: true } : entry)));
      setUnreadCount((count) => Math.max(0, count - 1));
      unreadNotifications.adjust(-1);
    } catch (markError) {
      setError(markError instanceof Error ? markError.message : "The notification could not be marked as read.");
    }
  }

  async function open(item: AppNotification) {
    if (!item.isRead) await markRead(item);
    router.push(notificationHref(role, item));
  }

  async function markAll() {
    setError("");
    try {
      await markAllNotificationsRead();
      unreadNotifications.set(0);
      if (unreadOnly) reload({ page: 1 });
      else {
        setNotifications((current) => current.map((entry) => ({ ...entry, isRead: true })));
        setUnreadCount(0);
      }
    } catch (markError) {
      setError(markError instanceof Error ? markError.message : "The notifications could not be marked as read.");
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader actions={<Button className="rounded-none!" disabled={unreadCount === 0} onClick={() => void markAll()} size="lg">Mark all as read</Button>} description={descriptions[role]} lines={["What happened,", <Accent key="accent">newest first.</Accent>]} />
      {error && <Alert action={<Button onClick={() => reload()} size="sm">Try again</Button>} tone="danger">{error}</Alert>}
      <Block>
        <div className="flex items-center justify-between gap-4 border-b border-line">
          <div aria-label="Show" className="-ml-3 flex" role="group">
            {[{ label: "All", value: false }, { label: "Unread", value: true }].map((option) => (
              <button
                aria-pressed={unreadOnly === option.value}
                className={clsx("flex min-h-12 items-center gap-2 rounded-sm px-3 text-body focus-visible:-outline-offset-2", unreadOnly === option.value ? "font-semibold underline decoration-brass decoration-[3px] underline-offset-[7px]" : "text-neutral-700 hover:text-neutral-900")}
                key={option.label}
                onClick={() => reload({ page: 1, unreadOnly: option.value })}
                type="button"
              >
                {option.label}
                {option.value && unreadCount > 0 && <span aria-hidden="true" className="rounded-full bg-charcoal px-2 py-0.5 text-caption font-semibold text-white tabular-nums">{formatNumber(unreadCount)}</span>}
              </button>
            ))}
          </div>
          <p className="mono-label text-right text-neutral-600" role="status">{isLoading ? "Loading…" : unreadCount > 0 ? `${formatNumber(unreadCount)} unread` : "You are all caught up"}</p>
        </div>

        {isLoading ? (
          <div aria-hidden="true" className="divide-y divide-line border-b border-line">
            {[0, 1, 2, 3].map((row) => <div className="flex gap-3.5 py-4" key={row}><Skeleton className="size-9 rounded-full" /><div className="flex flex-1 flex-col gap-2.5 pt-1"><Skeleton className="h-3 w-3/5" /><Skeleton className="h-2.5 w-1/4" /></div></div>)}
          </div>
        ) : notifications.length === 0 ? (
          !error && (
            <div data-notifications-empty="">
              {unreadOnly ? <EmptyState drawing="bell" title="No unread notifications." /> : <EmptyState drawing="bell" title="No notifications yet">{role === "student" ? "They appear here when your certificates are issued, revoked, verified or corrected." : "They appear here when a student asks for a correction or a certificate of yours is verified."}</EmptyState>}
            </div>
          )
        ) : (
          <>
            <ul className="divide-y divide-line border-b border-line" data-notifications-list="">
              {notifications.map((item, index) => {
                const { Icon, tone } = icons[item.type] ?? { Icon: Bell, tone: "bg-neutral-100 text-neutral-700" };
                return (
                  <li className={clsx("row-in flex items-start gap-3.5 py-4", !item.isRead && "bg-white pl-4 shadow-[inset_4px_0_0_var(--brass)] max-md:pr-3 md:pr-4")} data-notification-row={item.id} key={item.id} style={{ "--row": Math.min(index, 8) } as CSSProperties}>
                    <span aria-hidden="true" className={clsx("flex size-9 shrink-0 items-center justify-center rounded-full", tone)}><Icon className="size-[18px]" /></span>
                    <div className="flex min-w-0 flex-1 flex-wrap items-start gap-x-4 gap-y-1">
                      <div className="min-w-0 flex-1 basis-60">
                        <button className={clsx("rounded-sm text-left text-[17px]/6 wrap-anywhere hover:underline", item.isRead ? "text-neutral-700" : "font-semibold text-neutral-900")} onClick={() => void open(item)} type="button">
                          {!item.isRead && <span className="sr-only">Unread: </span>}
                          {item.message}
                        </button>
                        <p className="mt-1 font-mono text-code text-neutral-600">{notificationTime(item.createdAt)}</p>
                      </div>
                      {role === "institution" && item.type === "CORRECTION_REQUEST" && <Button onClick={() => void open(item)} size="sm">Review</Button>}
                      {!item.isRead && <Button className="-mr-2 max-md:-ml-4" onClick={() => void markRead(item)} size="sm" variant="ghost">Mark as read</Button>}
                    </div>
                  </li>
                );
              })}
            </ul>
            <Pagination onPageChange={(next) => reload({ page: next })} page={page} pageSize={PAGE_SIZE} total={total} />
          </>
        )}
      </Block>
    </div>
  );
}
