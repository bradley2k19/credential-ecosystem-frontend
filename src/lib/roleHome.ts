import type { UserRole } from "@/lib/session";

/** Where each role lands after signing in, and where staff are sent back to from pages that are not theirs. */
export const ROLE_HOME: Record<UserRole, string> = {
  institution: "/institution/dashboard",
  institution_staff: "/staff/students",
  student: "/student/dashboard",
  employer: "/employer/dashboard",
  admin: "/admin/dashboard",
};
