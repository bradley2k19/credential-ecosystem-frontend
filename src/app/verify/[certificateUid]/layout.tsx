import type { ReactNode } from "react";
import { PublicFrame } from "@/components/public/PublicFrame";

export default function VerificationResultLayout({ children }: { children: ReactNode }) {
  return <PublicFrame>{children}</PublicFrame>;
}
