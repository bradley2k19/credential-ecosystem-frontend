"use client";

import { GraduationCap } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode } from "react";
import { AppShell, type ShellNavItem } from "@/components/AppShell";
import { useAuth } from "@/context/AuthContext";
import { useWorkspaceGuard } from "@/lib/useWorkspaceGuard";

// Staff manage students only: one navigation item, no notifications, no institution profile.
const navigation: ShellNavItem[] = [{ label: "Students", href: "/staff/students", icon: GraduationCap }];

export default function StaffLayout({ children }: { children: ReactNode }) {
  const { logout } = useAuth();
  const user = useWorkspaceGuard("institution_staff");
  const router = useRouter();

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  if (!user) {
    return <main className="flex min-h-screen items-center justify-center text-slate-600">Checking your staff session...</main>;
  }

  return (
    <AppShell
      account={{ href: "/staff/account", label: "Account" }}
      brand={{ name: "Credential ecosystem" }}
      email={user.email}
      homeHref="/staff/students"
      items={navigation}
      navigationLabel="Staff navigation"
      onLogout={handleLogout}
      workspaceLabel="Institution staff"
    >
      {children}
    </AppShell>
  );
}
