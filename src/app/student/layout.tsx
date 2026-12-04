"use client";

import { Bell, FileCheck, History, PenLine, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode } from "react";
import { AppShell, SessionCheck, type ShellNavItem } from "@/components/AppShell";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { useAuth } from "@/context/AuthContext";
import { useWorkspaceGuard } from "@/lib/useWorkspaceGuard";
import { unreadNotifications } from "@/lib/liveCounts";

export default function StudentLayout({ children }: { children: ReactNode }) {
  const user = useWorkspaceGuard("student");

  if (!user) return <SessionCheck />;

  // The live counts are only read (and polled) once the session is confirmed to be a student's.
  return <StudentShell email={user.email}>{children}</StudentShell>;
}

function StudentShell({ email, children }: { email: string; children: ReactNode }) {
  const { logout } = useAuth();
  const router = useRouter();
  const unread = unreadNotifications.useCount();

  const navigation: ShellNavItem[] = [
    { label: "My certificates", href: "/student/dashboard", icon: FileCheck, activeUnder: ["/student/certificates"] },
    { label: "Verification history", href: "/student/history", icon: History },
    { label: "Corrections", href: "/student/corrections", icon: PenLine },
    { label: "Notifications", href: "/student/notifications", icon: Bell, badge: unread, badgeLabel: "unread" },
    { label: "Profile", href: "/student/profile", icon: UserRound },
  ];

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  return (
    <AppShell
      email={email}
      homeHref="/student/dashboard"
      // The student's name is not known here: only their pages ask for it.
      identity={{ tag: "Student", name: email }}
      items={navigation}
      navigationLabel="Student navigation"
      onLogout={handleLogout}
      toolbar={<NotificationBell role="student" />}
    >
      {children}
    </AppShell>
  );
}
