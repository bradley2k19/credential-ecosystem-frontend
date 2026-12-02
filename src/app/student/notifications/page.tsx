import type { Metadata } from "next";
import { NotificationsPage } from "@/components/notifications/NotificationsPage";

export const metadata: Metadata = { title: "Notifications" };

export default function StudentNotificationsPage() {
  return <NotificationsPage role="student" />;
}
