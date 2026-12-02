import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthFrame } from "@/components/public/AuthFrame";

export const metadata: Metadata = { title: "Choose a new password" };

export default function ChangePasswordLayout({ children }: { children: ReactNode }) {
  return <AuthFrame>{children}</AuthFrame>;
}
