"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";

/** On charcoal: whose session this is, and the way out of it. Nothing while nobody is signed in. */
export function SignedInAs() {
  const { user, logout } = useAuth();
  const router = useRouter();
  if (!user) return null;

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  return (
    <div className="flex min-w-0 items-center gap-3.5 text-body-sm text-brand-100">
      <span className="truncate" title={user.email}>{user.email}</span>
      <Button className="shrink-0" onClick={handleLogout} size="sm" variant="onCharcoalOutline">Sign out</Button>
    </div>
  );
}
