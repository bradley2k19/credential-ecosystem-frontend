import type { Metadata } from "next";
import { StudentCorrections } from "@/components/corrections/StudentCorrections";

export const metadata: Metadata = { title: "Corrections" };

export default async function StudentCorrectionsPage({ searchParams }: { searchParams: Promise<{ request?: string | string[] }> }) {
  const { request } = await searchParams;
  // ?request=<id> (from a notification) highlights that request.
  const highlightId = typeof request === "string" ? request : undefined;
  return <StudentCorrections highlightId={highlightId} key={highlightId} />;
}
