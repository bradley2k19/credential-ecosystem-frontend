import type { Metadata } from "next";
import { AdminAuditLog } from "@/components/AdminAuditLog";

export const metadata: Metadata = { title: "Audit log" };

export default function AdminAuditLogPage() {
  return <AdminAuditLog />;
}
