import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShowcaseLoader } from "@/components/design-system/ShowcaseLoader";

export const metadata: Metadata = { title: "Design system", robots: { index: false } };

/** The living style guide. It exists only in development: a production build answers 404 here. */
export default function DesignSystemPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <ShowcaseLoader />;
}
