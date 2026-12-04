import type { Metadata } from "next";
import { AdminOverview } from "@/components/AdminOverview";

export const metadata: Metadata = { title: "Overview" };

export default function AdminDashboardPage() {
  return <AdminOverview />;
}
