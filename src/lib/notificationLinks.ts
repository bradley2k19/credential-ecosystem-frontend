import type { AppNotification } from "@/lib/api";
import { formatDayShort, formatTime } from "@/lib/format";

export type NotificationRole = "student" | "institution";

/** Where a notification leads: the correction request it concerns, else its certificate, else the notifications page. */
export function notificationHref(role: NotificationRole, notification: Pick<AppNotification, "relatedCertificateId" | "relatedCorrectionRequestId">) {
  if (notification.relatedCorrectionRequestId) {
    return `/${role}/corrections?request=${encodeURIComponent(notification.relatedCorrectionRequestId)}`;
  }
  if (notification.relatedCertificateId) {
    return role === "student"
      ? `/student/certificates/${encodeURIComponent(notification.relatedCertificateId)}`
      : `/institution/certificates?preview=${encodeURIComponent(notification.relatedCertificateId)}`;
  }
  return `/${role}/notifications`;
}

/** When it arrived: "Today, 08:04 MUT", "Yesterday, 16:40 MUT", or "28 Nov 2026, 16:48 MUT". */
export function notificationTime(createdAt: string, now = Date.now()) {
  const day = formatDayShort(createdAt);
  if (day === formatDayShort(now)) return `Today, ${formatTime(createdAt)}`;
  if (day === formatDayShort(now - 86_400_000)) return `Yesterday, ${formatTime(createdAt)}`;
  return `${day}, ${formatTime(createdAt)}`;
}
