"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AuthShell } from "@/components/AuthForm";
import { ChangePasswordForm } from "@/components/ChangePasswordForm";
import { useAuth } from "@/context/AuthContext";
import { ROLE_HOME } from "@/lib/roleHome";
import { updateSession } from "@/lib/session";

/**
 * The forced password change, on its own page with no sidebar. Only for a session that still has its temporary
 * password: anyone else is sent home (or to the login page when signed out).
 */
export default function ChangePasswordPage() {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();
  const target = isLoading ? null : !user ? "/login" : !user.mustChangePassword ? ROLE_HOME[user.role] : null;

  useEffect(() => {
    if (target) router.replace(target);
  }, [router, target]);

  if (isLoading || target || !user) {
    return <main className="flex min-h-screen items-center justify-center text-slate-600">Checking your session...</main>;
  }
  const home = ROLE_HOME[user.role];

  function handleChanged(response: { token?: string }) {
    // The new token has no restriction; the old one stays restricted, so it is replaced here.
    updateSession({ mustChangePassword: false }, response.token);
    router.replace(home);
  }

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  return (
    <AuthShell subtitle="You are using a temporary password. Choose your own to continue." title="Choose a new password">
      <p className="-mt-4 mb-6 text-sm text-slate-600">Signed in as <span className="font-medium text-slate-900">{user.email}</span></p>
      <ChangePasswordForm onChanged={handleChanged} submitLabel="Save new password" />
      <button
        className="mt-6 inline-flex items-center gap-2 rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        onClick={handleLogout}
        type="button"
      >
        <LogOut aria-hidden="true" className="size-4" />
        Log out
      </button>
    </AuthShell>
  );
}
