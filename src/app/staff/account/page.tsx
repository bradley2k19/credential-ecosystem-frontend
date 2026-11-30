"use client";

import { ChangePasswordForm } from "@/components/ChangePasswordForm";
import { useAuth } from "@/context/AuthContext";

export default function StaffAccountPage() {
  const { user } = useAuth();
  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-700">Institution staff</p>
      <h1 className="mt-2 text-3xl font-semibold text-slate-950">Account</h1>
      {user && <p className="mt-2 text-slate-600">Signed in as <span className="font-medium text-slate-900">{user.email}</span></p>}
      <h2 className="mt-8 text-xl font-semibold text-slate-950">Change password</h2>
      <div className="mt-4">
        <ChangePasswordForm onChanged={() => "Your password has been changed. Use it the next time you sign in."} />
      </div>
    </section>
  );
}
