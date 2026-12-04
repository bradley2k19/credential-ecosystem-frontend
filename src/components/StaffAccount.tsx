"use client";

import { ChangePasswordForm } from "@/components/ChangePasswordForm";
import { Aside, Block, BlockHeader, KeyValueList } from "@/components/ui/Block";
import { Accent, PageHeader } from "@/components/ui/PageHeader";
import { useAuth } from "@/context/AuthContext";

/** The staff member's own account. Only the session is known here: the staff area calls the student endpoints alone. */
export function StaffAccount() {
  const { user } = useAuth();
  return (
    <div className="flex flex-col gap-9">
      <PageHeader description="Your sign-in details as a staff member, and your password." label="My account" lines={["Your account,", <Accent key="accent">your password.</Accent>]} />
      <div className="grid items-start gap-x-14 gap-y-9 lg:grid-cols-2">
        <Block className="flex flex-col gap-5">
          <div>
            <BlockHeader title="Details" />
            <KeyValueList items={[{ label: "Email", value: user?.email ?? "", mono: true }, { label: "Role", value: "Staff, students only" }]} />
          </div>
          <Aside>To change your name or email, ask the person who manages your institution’s account.</Aside>
        </Block>
        <Block>
          <BlockHeader title="Change password" />
          <ChangePasswordForm onChanged={() => "Your password has been changed. Use it the next time you sign in."} />
        </Block>
      </div>
    </div>
  );
}
