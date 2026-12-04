import type { Metadata } from "next";
import { TemplateManager } from "@/components/templates/TemplateManager";

export const metadata: Metadata = { title: "Templates" };

export default function InstitutionTemplatesPage() {
  return <TemplateManager />;
}
