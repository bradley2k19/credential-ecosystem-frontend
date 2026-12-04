"use client";

import { clsx } from "clsx";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { emptyStudentDraft, StudentAddDrawer, type StudentDraft } from "@/components/StudentAddDrawer";
import { StudentEditDialog } from "@/components/StudentEditDialog";
import { Alert } from "@/components/ui/Alert";
import { Aside, Block } from "@/components/ui/Block";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Accent, PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { SearchInput } from "@/components/ui/SearchInput";
import { SecretReveal } from "@/components/ui/SecretReveal";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { getInstitutionStudent, type CreateStudentResponse, type StudentRecord } from "@/lib/api";
import { formatCount } from "@/lib/format";
import { STUDENTS_PER_PAGE, useStudentList } from "@/lib/useStudentList";

/**
 * The Students page, the same for the institution's owner and its staff member: the list, adding a student (which ends
 * with their sign-in details, shown once) and editing one.
 *
 * `editStudentId` opens the edit dialog for that student (from "Edit student details first" while correcting a
 * certificate); `returnTo` is where to go back afterwards (a page of this workspace only).
 */
export function InstitutionStudentsPanel({ description, editStudentId, returnTo }: { description: string; editStudentId?: string; returnTo?: string }) {
  const list = useStudentList();
  const [isAdding, setIsAdding] = useState(false);
  const [draft, setDraft] = useState<StudentDraft>(emptyStudentDraft);
  const [created, setCreated] = useState<CreateStudentResponse | null>(null);
  const [editing, setEditing] = useState<StudentRecord | null>(null);
  const [editError, setEditError] = useState("");
  const [saved, setSaved] = useState<StudentRecord | null>(null);

  // Opening straight into the edit dialog for one student (it may not be on the first page of the list).
  useEffect(() => {
    if (!editStudentId) return;
    let active = true;
    void getInstitutionStudent(editStudentId)
      .then((student) => { if (active) setEditing(student); })
      .catch((loadError: unknown) => { if (active) setEditError(loadError instanceof Error ? loadError.message : "Please try again."); });
    return () => { active = false; };
  }, [editStudentId]);

  function handleCreated(response: CreateStudentResponse) {
    setCreated(response);
    setSaved(null);
    setDraft(emptyStudentDraft);
    setIsAdding(false);
    // The newest student comes first.
    list.changeSearch("");
    list.reload();
  }

  function handleSaved(student: StudentRecord) {
    setEditing(null);
    setSaved(student);
    list.reload();
  }

  const openAddForm = () => setIsAdding(true);
  const addButton = (label = "Add student") => <Button className="rounded-none!" icon={<Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />} onClick={openAddForm} size="lg" variant="primary">{label}</Button>;
  const isEmpty = !list.isFirstLoad && !list.error && list.total === 0;

  return (
    <div className="flex flex-col gap-7">
      <PageHeader actions={addButton()} description={description} lines={[list.isFirstLoad || list.error || list.query ? "Your students." : `${formatCount(list.total, "student")}.`, <>Keep them <Accent>right.</Accent></>]} />

      {created && <SecretReveal email={created.email} key={created.id} onDismiss={() => setCreated(null)} password={created.temporaryPassword} testId="student-temporary-password" title={`${created.fullName} was added. Here are their sign-in details.`} />}
      {saved && (
        <Alert action={returnTo && <Link className="text-link font-semibold" href={returnTo}>Continue the correction</Link>} data-student-saved="" tone="success">
          Saved the details of {saved.fullName}. Certificates issued from now on use them; certificates already issued keep theirs.
        </Alert>
      )}
      {editError && <Alert tone="danger"><strong className="font-semibold">That student could not be opened.</strong> {editError}</Alert>}

      <Block aria-label="Student list">
        {(!isEmpty || list.query) && (
          <div className="flex flex-wrap items-end gap-x-6 gap-y-3 pt-5 pb-6" role="search">
            <SearchInput className="max-w-[560px] flex-1 basis-64 [&_input]:min-h-[52px] [&_input]:rounded-none [&_input]:border-2 [&_input]:border-charcoal [&_input]:text-[17px]" label="Search students" onValueChange={list.changeSearch} placeholder="Search by name or student number" value={list.search} />
            <p aria-live="polite" className="mono-label text-neutral-600 md:ml-auto">
              {list.isFirstLoad || list.error ? "" : list.query ? `${formatCount(list.total, "match", "matches")} for “${list.query}”` : formatCount(list.total, "student")}
            </p>
          </div>
        )}

        {list.error ? (
          <ErrorState className="mt-5" onRetry={list.reload} title="We could not load your students">{list.error}</ErrorState>
        ) : isEmpty ? (
          list.query ? (
            <EmptyState action={<Button onClick={() => list.changeSearch("")}>Clear search</Button>} drawing="search" title={`No students match “${list.query}”`}>Check the spelling, or search by student number instead.</EmptyState>
          ) : (
            <EmptyState action={addButton("Add your first student")} drawing="students" title="No students yet">Add your students so you can issue their certificates. Each one gets a temporary password for you to share.</EmptyState>
          )
        ) : (
          <div className={clsx("transition-opacity duration-(--duration-fast)", list.isStale && "opacity-60")}>
            <DataTable
              caption="Students"
              columns={studentColumns((student) => { setSaved(null); setEditing(student); })}
              highlightedKey={created?.id ?? saved?.id}
              loading={list.isFirstLoad}
              minWidth={640}
              rowKey={(student) => student.id}
              rowProps={(student) => ({ "data-student-row": student.id })}
              rows={list.rows}
            />
            {!list.isFirstLoad && <Pagination disabled={list.isStale} onPageChange={list.setPage} page={list.page} pageSize={STUDENTS_PER_PAGE} total={list.total} />}
          </div>
        )}
        {list.query && !list.isSearchComplete && <p className="pb-2 text-body-sm text-neutral-600">Only the 2,000 most recently added students are searched.</p>}
      </Block>
      {!isEmpty && <Aside>Names appear on certificates exactly as written here. Check spelling and accents before a certificate is issued.</Aside>}

      {isAdding && <StudentAddDrawer draft={draft} onClose={() => setIsAdding(false)} onCreated={handleCreated} onDraftChange={setDraft} />}
      {editing && <StudentEditDialog onClose={() => setEditing(null)} onSaved={handleSaved} student={editing} />}
    </div>
  );
}

function studentColumns(onEdit: (student: StudentRecord) => void): Column<StudentRecord>[] {
  return [
    {
      id: "name",
      header: "Name",
      className: "wrap-anywhere md:max-w-[340px]",
      cell: (student) => <><span className="text-[18px]/6 font-semibold">{student.fullName}</span><span className="block text-body-sm text-neutral-600">{student.user.email}</span></>,
    },
    { id: "number", header: "Student number", className: "font-mono text-body-sm/[22px] whitespace-nowrap", cell: (student) => student.studentNumber },
    // On a phone card the programme and the year share a line: "Software Engineering · enrolled 2022".
    { id: "programme", header: "Programme", className: "max-md:basis-auto!", cell: (student) => student.programName },
    { id: "year", header: "Enrolled", className: "md:font-mono md:text-body-sm/[22px] max-md:basis-auto!", cell: (student) => <><span className="md:hidden">· enrolled </span>{student.enrollmentYear}</> },
    {
      id: "actions",
      header: "Actions",
      headerHidden: true,
      align: "end",
      cell: (student) => <button aria-label={`Edit ${student.fullName}`} className="text-link rounded-sm font-semibold max-md:min-h-11 max-md:pr-4" onClick={() => onEdit(student)} type="button">Edit</button>,
    },
  ];
}
