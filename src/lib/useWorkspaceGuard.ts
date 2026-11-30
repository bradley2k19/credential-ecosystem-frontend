"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth, type AuthUser } from "@/context/AuthContext";
import { ROLE_HOME } from "@/lib/roleHome";
import type { UserRole } from "@/lib/session";

/**
 * Keeps a workspace (a role's layout) to its own role. Signed out: the login page. A temporary password still in
 * use: the password change page, before anything else. A staff member on another role's page: back to Students.
 * Anyone else on the wrong workspace: the login page, as before. Returns the user once the page may be shown,
 * otherwise null (the layout shows a "checking" message meanwhile).
 */
export function useWorkspaceGuard(role: UserRole): AuthUser | null {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  let target: string | null = null;
  if (!isLoading) {
    if (!user) target = "/login";
    else if (user.mustChangePassword) target = "/change-password";
    else if (user.role !== role) target = user.role === "institution_staff" ? ROLE_HOME.institution_staff : "/login";
  }

  useEffect(() => {
    if (target) router.replace(target);
  }, [router, target]);

  return isLoading || target ? null : user;
}
