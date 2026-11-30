import { redirect } from "next/navigation";

/** The staff workspace starts at Students. */
export default function StaffIndexPage() {
  redirect("/staff/students");
}
