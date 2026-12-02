"use client";

import { Building2, LayoutDashboard, ScrollText } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode } from "react";
import { AppShell, SessionCheck, type ShellNavItem } from "@/components/AppShell";
import { useAuth } from "@/context/AuthContext";
import { BRAND } from "@/lib/brand";
import { useWorkspaceGuard } from "@/lib/useWorkspaceGuard";

const navigation: ShellNavItem[] = [
  { label: "Overview", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Institutions", href: "/admin/institutions", icon: Building2 },
  { label: "Audit log", href: "/admin/audit-log", icon: ScrollText },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { logout } = useAuth();
  const user = useWorkspaceGuard("admin");
  const router = useRouter();

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  if (!user) return <SessionCheck />;

  return (
    <AppShell
      email={user.email}
      homeHref="/admin/dashboard"
      identity={{ name: "Platform administrator", detail: BRAND.name, platform: true }}
      items={navigation}
      navigationLabel="Administrator navigation"
      onLogout={handleLogout}
    >
      {children}
    </AppShell>
  );
}
