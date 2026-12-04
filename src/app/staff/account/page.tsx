import type { Metadata } from "next";
import { StaffAccount } from "@/components/StaffAccount";

export const metadata: Metadata = { title: "My account" };

export default function StaffAccountPage() {
  return <StaffAccount />;
}
