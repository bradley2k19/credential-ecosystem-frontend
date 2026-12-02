"use client";

import { Activity, Bell, Building2, ChartColumn, FileCheck, LayoutDashboard, LayoutTemplate, PenLine, UserRound, UsersRound } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode } from "react";
import { AppShell, SessionCheck, type ShellNavItem } from "@/components/AppShell";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { useAuth } from "@/context/AuthContext";
import { useWorkspaceGuard } from "@/lib/useWorkspaceGuard";
import { InstitutionProfileProvider, useInstitutionProfile } from "@/context/InstitutionProfileContext";
import { pendingCorrections, unreadNotifications } from "@/lib/liveCounts";

function institutionNavigation(pending: number, unread: number): ShellNavItem[] {
  return [
    { label: "Overview", href: "/institution/dashboard", icon: LayoutDashboard },
    { group: "Issue", label: "Certificates", href: "/institution/certificates", icon: FileCheck },
    { group: "Issue", label: "Templates", href: "/institution/templates", icon: LayoutTemplate },
    { group: "Issue", label: "Corrections", href: "/institution/corrections", icon: PenLine, badge: pending, badgeLabel: "waiting", badgeTone: "warning" },
    { group: "People", label: "Students", href: "/institution/students", icon: UsersRound },
    { group: "People", label: "Staff", href: "/institution/staff", icon: UserRound },
    { group: "Insights", label: "Verification activity", href: "/institution/verifications", icon: Activity },
    { group: "Insights", label: "Reports", href: "/institution/reports", icon: ChartColumn },
    { group: "Settings", label: "Profile", href: "/institution/profile", icon: Building2 },
    { group: "Settings", label: "Notifications", href: "/institution/notifications", icon: Bell, badge: unread, badgeLabel: "unread" },
  ];
}

export default function InstitutionLayout({ children }: { children: ReactNode }) {
  const user = useWorkspaceGuard("institution");

  if (!user) return <SessionCheck />;

  // The profile is only fetched once the session is confirmed to be an institution.
  return (
    <InstitutionProfileProvider>
      <InstitutionShell email={user.email}>{children}</InstitutionShell>
    </InstitutionProfileProvider>
  );
}

function InstitutionShell({ email, children }: { email: string; children: ReactNode }) {
  const { logout } = useAuth();
  const { profile } = useInstitutionProfile();
  const pathname = usePathname();
  const router = useRouter();
  // Polled while the workspace is open, visible and in use (every 2 minutes, and when the tab regains focus).
  const pending = pendingCorrections.useCount();
  const unread = unreadNotifications.useCount();
  // The template editor (/institution/templates/new and /institution/templates/<id>) needs the whole window.
  const isEditorRoute = /^\/institution\/templates\/[^/]+$/.test(pathname);

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  return (
    <AppShell
      email={email}
      homeHref="/institution/dashboard"
      identity={{
        name: profile?.name ?? "Your institution",
        detail: !profile ? "Institution" : profile.isVerified ? "Verified institution" : "Awaiting verification",
        detailTone: profile?.isVerified ? "success" : "default",
        logoPath: profile?.logoUrl,
        colour: profile?.brandColor,
      }}
      items={institutionNavigation(pending, unread)}
      navigationLabel="Institution navigation"
      onLogout={handleLogout}
      toolPage={isEditorRoute}
      toolbar={<NotificationBell role="institution" />}
    >
      {children}
    </AppShell>
  );
}
