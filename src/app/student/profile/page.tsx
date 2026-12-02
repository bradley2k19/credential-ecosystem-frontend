import type { Metadata } from "next";
import { StudentProfilePanel } from "@/components/StudentProfilePanel";

export const metadata: Metadata = { title: "Profile" };

export default function StudentProfilePage() {
  return <StudentProfilePanel />;
}
