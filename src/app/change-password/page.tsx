"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ChangePasswordForm } from "@/components/ChangePasswordForm";
import { useAuth } from "@/context/AuthContext";
import { ROLE_HOME } from "@/lib/roleHome";
import { updateSession } from "@/lib/session";

/**
 * The forced password change, on its own page with no sidebar. Only for a session that still has its temporary
 * password: anyone else is sent home (or to the login page when signed out).
 */
export default function ChangePasswordPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const target = isLoading ? null : !user ? "/login" : !user.mustChangePassword ? ROLE_HOME[user.role] : null;

  useEffect(() => {
    if (target) router.replace(target);
  }, [router, target]);

  if (isLoading || target || !user) {
    return <p className="text-center text-body-sm text-neutral-600" role="status">Checking your session…</p>;
  }
  const home = ROLE_HOME[user.role];

  function handleChanged(response: { token?: string }) {
    // The new token has no restriction; the old one stays restricted, so it is replaced here.
    updateSession({ mustChangePassword: false }, response.token);
    router.replace(home);
  }

  return (
    <>
      <p className="eyebrow-public text-brass-dark">One more step</p>
      <h1 className="mt-3 font-serif text-[32px]/[38px] font-semibold md:text-[36px]/[44px]">Choose your own password</h1>
      <p className="mt-6 text-[17px]/[26px] text-neutral-700 md:text-[18px]/[27px]">You signed in with a temporary password from your institution, so you need to set your own before you continue.</p>
      <div className="mt-6 rounded-xl border-t-4 border-brass bg-white p-5 shadow-md md:p-7">
        <ChangePasswordForm onChanged={handleChanged} submitLabel="Save and continue" temporary />
      </div>
    </>
  );
}
