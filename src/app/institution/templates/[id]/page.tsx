import type { Metadata } from "next";
import { TemplateEditor } from "@/components/templates/TemplateEditor";

export const metadata: Metadata = { title: "Edit template" };

export default async function EditTemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TemplateEditor key={id} templateId={id} />;
}
