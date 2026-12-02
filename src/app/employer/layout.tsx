"use client";

import { ChartColumn, History, ListChecks, ScanSearch } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode } from "react";
import { AppShell, SessionCheck, type ShellNavItem } from "@/components/AppShell";
import { useAuth } from "@/context/AuthContext";
import { useWorkspaceGuard } from "@/lib/useWorkspaceGuard";

const navigation: ShellNavItem[] = [
  { label: "Verify", href: "/employer/dashboard", icon: ScanSearch },
  { label: "Bulk verify", href: "/employer/bulk", icon: ListChecks },
  { label: "History", href: "/employer/history", icon: History },
  { label: "Reports", href: "/employer/reports", icon: ChartColumn },
];

export default function EmployerLayout({ children }: { children: ReactNode }) {
  const { logout } = useAuth();
  const user = useWorkspaceGuard("employer");
  const router = useRouter();

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  if (!user) return <SessionCheck />;

  return (
    <AppShell
      email={user.email}
      homeHref="/employer/dashboard"
      // No endpoint returns the company's name, so the card shows the account.
      identity={{ name: user.email, detail: "Employer" }}
      items={navigation}
      navigationLabel="Employer navigation"
      onLogout={handleLogout}
    >
      {children}
    </AppShell>
  );
}
