import { useCallback, useEffect, useState } from "react";
import { getInstitutionStudents, type StudentRecord } from "@/lib/api";

export const STUDENTS_PER_PAGE = 20;
/** The most the API returns at once, and how many such requests a search may make. */
const SEARCH_BATCH = 100;
const SEARCH_MAX_BATCHES = 20;
const SEARCH_DELAY_MS = 250;

/** Lower case without accents, so "reunion" finds "Réunion". */
const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Whether a text contains every word of a search, ignoring accents and case. */
export function matchesWords(text: string, search: string) {
  const searched = plain(text);
  return plain(search.trim()).split(/\s+/).every((word) => searched.includes(word));
}

/** Every student, newest first, up to the search limit. */
export async function fetchAllStudents() {
  const first = await getInstitutionStudents(1, SEARCH_BATCH);
  const students = [...first.students];
  for (let page = 2; page <= Math.min(first.pagination.totalPages, SEARCH_MAX_BATCHES); page += 1) {
    students.push(...(await getInstitutionStudents(page, SEARCH_BATCH)).students);
  }
  return { students, isComplete: first.pagination.totalPages <= SEARCH_MAX_BATCHES };
}

interface Loaded {
  /** What was asked for, so an answer is never shown for another question. */
  key: string;
  rows: StudentRecord[];
  total: number;
  isComplete: boolean;
}

/**
 * The institution's students, one page at a time, newest first. The API has no student search, so a search reads the
 * whole list once (in batches) and filters it here by name, student number and login email.
 */
export function useStudentList() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  // The search that is applied: what was typed, once typing pauses.
  const [query, setQuery] = useState("");
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [everyone, setEveryone] = useState<{ students: StudentRecord[]; isComplete: boolean } | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(search.trim()), SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [search]);

  const key = `${query}|${page}|${version}`;

  useEffect(() => {
    let active = true;
    async function load(): Promise<Loaded> {
      if (!query) {
        const response = await getInstitutionStudents(page, STUDENTS_PER_PAGE);
        return { key, rows: response.students, total: response.pagination.total, isComplete: true };
      }
      const all = everyone ?? await fetchAllStudents();
      if (active && !everyone) setEveryone(all);
      const matches = all.students.filter((student) => matchesWords(`${student.fullName} ${student.studentNumber} ${student.user.email}`, query));
      return { key, rows: matches.slice((page - 1) * STUDENTS_PER_PAGE, page * STUDENTS_PER_PAGE), total: matches.length, isComplete: all.isComplete };
    }
    void load()
      .then((next) => { if (active) { setLoaded(next); setError(""); } })
      .catch((loadError: unknown) => { if (active) setError(loadError instanceof Error ? loadError.message : "Students could not be loaded."); });
    return () => { active = false; };
  }, [everyone, key, page, query]);

  /** Reads the list again: after a change, or after a failure. */
  const reload = useCallback(() => {
    setError("");
    setEveryone(null);
    setVersion((current) => current + 1);
  }, []);

  function changeSearch(next: string) {
    setSearch(next);
    setPage(1);
    if (!next.trim()) setQuery("");
  }

  return {
    rows: loaded?.rows ?? [],
    total: loaded?.total ?? 0,
    isSearchComplete: loaded?.isComplete ?? true,
    /** Nothing has been loaded yet: show the skeleton. */
    isFirstLoad: !loaded && !error,
    /** The rows shown belong to the previous page or search. */
    isStale: Boolean(loaded) && loaded?.key !== key && !error,
    error,
    page,
    setPage,
    search,
    query,
    changeSearch,
    reload,
  };
}
