/**
 * Every date, time and number shown in the interface. British English, 24-hour clock, Mauritius time (UTC+4).
 *
 * There are two kinds of date:
 * - calendar dates (issue date, graduation date, date of birth) are stored as UTC midnight. They have no time zone and
 *   are read in UTC, so they never move by a day;
 * - moments (a verification, a request, an administrator's action) are shown in Mauritius time.
 */

const MAURITIUS = "Indian/Mauritius";

type DateInput = string | number | Date;

/** "2 December 2026" or "2 Dec 2026". */
function dateFormatter(month: "long" | "short", timeZone: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month, year: "numeric", timeZone });
}

const formatters = {
  calendarLong: dateFormatter("long", "UTC"),
  calendarShort: dateFormatter("short", "UTC"),
  momentLong: dateFormatter("long", MAURITIUS),
  momentShort: dateFormatter("short", MAURITIUS),
};
const timeFormatter = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: MAURITIUS });
const numberFormatter = new Intl.NumberFormat("en-GB");

function format(formatter: Intl.DateTimeFormat, value: DateInput) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  // Some browsers write "Sept"; the compact format always uses three letters.
  return formatter.format(date).replace(/\bSept\b/, "Sep");
}

/** A calendar date in full: "14 July 2026". */
export const formatDate = (value: DateInput) => format(formatters.calendarLong, value);

/** A calendar date for tables: "14 Jul 2026". */
export const formatDateShort = (value: DateInput) => format(formatters.calendarShort, value);

const dayMonthFormatter = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** A calendar date without its year, for the axis of a chart: "14 Jul". */
export function formatDayMonth(value: DateInput) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown date" : dayMonthFormatter.format(date).replace(/\bSept\b/, "Sep");
}

/** The day something happened, in full: "2 December 2026". */
export const formatDay = (value: DateInput) => format(formatters.momentLong, value);

/** The day something happened, for tables: "2 Dec 2026". */
export const formatDayShort = (value: DateInput) => format(formatters.momentShort, value);

/** The time something happened, with its zone: "14:32 MUT". */
export function formatTime(value: DateInput, { zone = true }: { zone?: boolean } = {}) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown time";
  return `${timeFormatter.format(date)}${zone ? " MUT" : ""}`;
}

/** An exact moment in full: "2 December 2026, 14:32 MUT". */
export const formatMoment = (value: DateInput) => `${formatDay(value)}, ${formatTime(value)}`;

/** An exact moment for tables and logs: "2 Dec 2026, 14:32 MUT". */
export const formatMomentShort = (value: DateInput) => `${formatDayShort(value)}, ${formatTime(value)}`;

const weekdayFormatter = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: MAURITIUS });

/** "Friday 4 December". */
export const formatWeekday = (value: DateInput) => weekdayFormatter.format(new Date(value)).replace(",", "");

/** "Morning", "Afternoon" or "Evening", by the clock in Mauritius. */
export function partOfDay(value: DateInput) {
  const hour = Number(formatTime(value, { zone: false }).slice(0, 2));
  return hour < 12 ? "Morning" : hour < 18 ? "Afternoon" : "Evening";
}

const words = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];

/** "Three" up to ten, then digits: for titles that start with a number. */
export const numberWord = (value: number) => words[value] ?? formatNumber(value);

/** "1,234". */
export const formatNumber = (value: number) => numberFormatter.format(value);

/** "1 student", "214 students". */
export const formatCount = (count: number, singular: string, plural = `${singular}s`) => `${formatNumber(count)} ${count === 1 ? singular : plural}`;

/** The start and end of an ID or address: "3f2b8c1e…5a6b". The full value stays available on hover and on copy. */
export function shortenMiddle(value: string, start = 8, end = 4) {
  return value.length > start + end + 1 ? `${value.slice(0, start)}…${value.slice(-end)}` : value;
}

/** "EU" for "Example University": at most two letters, for a round or square sign next to the full name. */
export function initialsOf(name: string) {
  const words = name.split(/[\s@.]+/).filter(Boolean);
  return `${words[0]?.[0] ?? "?"}${words.length > 1 ? words[1][0] : ""}`.toUpperCase();
}
