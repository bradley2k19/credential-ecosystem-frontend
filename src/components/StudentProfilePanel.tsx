"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { ChangePasswordForm } from "@/components/ChangePasswordForm";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, KeyValueList, PageHeader } from "@/components/ui/Card";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { Switch } from "@/components/ui/Switch";
import { useAuth } from "@/context/AuthContext";
import { getStudentProfile, updateStudentPreferences, type StudentProfile } from "@/lib/api";

export function StudentProfilePanel() {
  const { logout } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void getStudentProfile()
      .then((response) => { if (active) setProfile(response); })
      .catch((requestError: unknown) => {
        if (active) setLoadError(requestError instanceof Error ? requestError.message : "Your profile could not be loaded.");
      });
    return () => { active = false; };
  }, [attempt]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader description="Your details, notifications and password." title="Profile" />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,4fr)_minmax(0,3fr)] lg:gap-6">
        {loadError ? (
          <ErrorState onRetry={() => { setLoadError(""); setAttempt((current) => current + 1); }} title="Your details could not be loaded">{loadError}</ErrorState>
        ) : (
          <Card aria-busy={!profile || undefined}>
            <CardHeader title="Your details" />
            <div className="flex flex-col gap-5 px-6 pb-6 max-md:px-4">
              {profile ? (
                <>
                  <KeyValueList
                    items={[
                      { label: "Full name", value: profile.fullName },
                      { label: "Student number", value: profile.studentNumber, mono: true },
                      { label: "Programme", value: profile.programName },
                      { label: "Enrolment year", value: String(profile.enrollmentYear) },
                      { label: "Sign-in email", value: profile.email },
                      { label: "Institution", value: profile.institutionName },
                    ]}
                  />
                  <p className="rounded-md bg-neutral-25 px-3.5 py-3 text-body-sm text-neutral-700">
                    {profile.institutionName} manages these details, because they are printed on your certificates. If a certificate is wrong, <Link className="text-link rounded-sm font-semibold" href="/student/corrections">request a correction</Link>.
                  </p>
                </>
              ) : (
                <>
                  <p className="sr-only" role="status">Loading your details</p>
                  {[0, 1, 2, 3, 4, 5].map((row) => <Skeleton className={row % 2 ? "h-4 w-3/5" : "h-4 w-4/5"} key={row} />)}
                </>
              )}
            </div>
          </Card>
        )}

        <div className="flex min-w-0 flex-col gap-5">
          {profile && <NotificationPreference initial={profile.notifyOnVerification !== false} />}
          <Card>
            <CardHeader title="Change password" />
            <div className="px-6 pb-6 max-md:px-4">
              <ChangePasswordForm onChanged={() => "Your password has been changed. Use it the next time you sign in."} />
            </div>
          </Card>
          {/* On phones the top bar has no room for it, and the menu is one step further. */}
          <Button className="md:hidden" onClick={() => { logout(); router.replace("/login"); }}>Sign out</Button>
        </div>
      </div>
    </div>
  );
}

/** "Notify me when my certificates are verified": saved as soon as it is switched, with feedback. */
function NotificationPreference({ initial }: { initial: boolean }) {
  const labelId = useId();
  const hintId = useId();
  const [enabled, setEnabled] = useState(initial);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  async function toggle() {
    const next = !enabled;
    setEnabled(next);
    setIsSaving(true);
    setFeedback(null);
    try {
      const saved = await updateStudentPreferences({ notifyOnVerification: next });
      setEnabled(saved.notifyOnVerification);
      setFeedback({ tone: "success", text: saved.notifyOnVerification ? "Saved. You will be notified when your certificates are verified." : "Saved. You will no longer be notified when your certificates are verified." });
    } catch (saveError) {
      setEnabled(!next);
      setFeedback({ tone: "danger", text: saveError instanceof Error ? `Not saved: ${saveError.message}` : "Not saved. Please try again." });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader className="pb-1!" title="Notifications" />
      <div className="flex flex-col gap-2 px-6 pb-5 max-md:px-4">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[15px]/[22px]" id={labelId}>Notify me when my certificates are verified</span>
          <Switch aria-describedby={hintId} aria-labelledby={labelId} checked={enabled} disabled={isSaving} onClick={() => void toggle()} />
        </div>
        <p className="text-code text-neutral-600" id={hintId}>Notifications appear under the bell and on the Notifications page. Nothing is emailed.</p>
        {feedback && <Alert className="mt-1" tone={feedback.tone}>{feedback.text}</Alert>}
      </div>
    </Card>
  );
}
