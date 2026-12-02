"use client";

import { UsersRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode } from "react";
import { AppShell, SessionCheck, type ShellNavItem } from "@/components/AppShell";
import { useAuth } from "@/context/AuthContext";
import { useWorkspaceGuard } from "@/lib/useWorkspaceGuard";

// Staff manage students only: one navigation item, no notifications, no institution profile.
const navigation: ShellNavItem[] = [{ label: "Students", href: "/staff/students", icon: UsersRound }];

export default function StaffLayout({ children }: { children: ReactNode }) {
  const { logout } = useAuth();
  const user = useWorkspaceGuard("institution_staff");
  const router = useRouter();

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  if (!user) return <SessionCheck />;

  return (
    <AppShell
      account={{ href: "/staff/account", label: "My account" }}
      email={user.email}
      homeHref="/staff/students"
      // The staff area only calls the student endpoints, so the institution's name is not known here.
      identity={{ name: "Institution staff", detail: "Student records" }}
      items={navigation}
      navigationLabel="Staff navigation"
      onLogout={handleLogout}
    >
      {children}
    </AppShell>
  );
}
