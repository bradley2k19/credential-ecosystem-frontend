// Spreadsheet apps treat a leading =, +, -, @, tab or carriage return as the start of a formula.
const formulaTrigger = /^[=+\-@\t\r]/;

/** Escapes one CSV field (RFC 4180) and neutralises spreadsheet formula injection, as the server's exports do. */
export function csvField(value: string | null | undefined) {
  if (value === null || value === undefined) return "";
  const safe = formulaTrigger.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** A CSV document with CRLF line endings and a byte order mark, so Excel reads it as UTF-8. */
export function toCsv(header: string[], rows: (string | null | undefined)[][]) {
  return `﻿${[header, ...rows].map((row) => row.map(csvField).join(",")).join("\r\n")}\r\n`;
}

/** Saves a file made in the browser. Nothing is sent anywhere. */
export function saveFile(contents: Blob | string, fileName: string, type = "text/csv;charset=utf-8") {
  const blob = typeof contents === "string" ? new Blob([contents], { type }) : contents;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/** Today's date in the browser's time zone as YYYY-MM-DD, for file names and date inputs. */
export function localDateStamp(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
