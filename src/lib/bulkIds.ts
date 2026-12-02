import { normaliseCertificateUid } from "@/lib/verification";

/** The most IDs one bulk run accepts (10 requests of 10). */
export const BULK_MAX_IDS = 100;

// Anything shaped like a UUID; the server makes the exact check (and answers invalid_format otherwise).
const idShape = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;
// A value that was probably meant to be an ID but is not one (a typo, a missing character).
const attemptedId = /^[0-9a-f-]{20,}$/i;

export interface ParsedIds {
  /** Unique IDs, in the order first seen. */
  ids: string[];
  /** Every ID found, duplicates included. */
  found: number;
  duplicates: number;
  /** Values that look like mistyped IDs; they are not checked. */
  malformed: string[];
}

/**
 * Reads certificate IDs from pasted text or a .txt/.csv file: one or more per line, separated by spaces, commas,
 * semicolons or tabs, optionally quoted, or inside verification links. Other words (headers, names, dates) are
 * ignored. Trimmed, put in lower case (as the server stores them) and de-duplicated, keeping the first.
 */
export function parseCertificateIds(text: string): ParsedIds {
  const found: string[] = [];
  const malformed: string[] = [];
  for (const raw of text.split(/[\s,;|]+/)) {
    const value = raw.replace(/^["']+|["']+$/g, "").trim();
    if (!value) continue;
    const ids = value.match(idShape);
    if (ids) found.push(...ids.map(normaliseCertificateUid));
    else if (attemptedId.test(value) && value.includes("-")) malformed.push(value);
  }
  const ids = [...new Set(found)];
  return { ids, found: found.length, duplicates: found.length - ids.length, malformed: [...new Set(malformed)] };
}

/** "3f2b8c1e…5a6b": enough to tell IDs apart in a table; the full ID is shown on hover. */
export function shortenId(id: string) {
  return id.length > 16 ? `${id.slice(0, 8)}…${id.slice(-4)}` : id;
}

export function chunk<T>(items: T[], size: number): T[][] {
  const groups: T[][] = [];
  for (let index = 0; index < items.length; index += size) groups.push(items.slice(index, index + size));
  return groups;
}
