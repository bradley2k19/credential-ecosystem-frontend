import { InstitutionStudentsPanel } from "@/components/InstitutionStudentsPanel";

/** The same student list, add and edit as the owner's Students page, with the same API. */
export default function StaffStudentsPage() {
  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-700">Institution staff</p>
      <h1 className="mt-2 text-3xl font-semibold text-slate-950">Students</h1>
      <InstitutionStudentsPanel />
    </section>
  );
}
