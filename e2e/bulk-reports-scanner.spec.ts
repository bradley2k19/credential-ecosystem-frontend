import { expect, test, type Page, type Route } from "@playwright/test";
import fs from "fs";
import QRCode from "qrcode";

/**
 * Browser checks for employer bulk verification, employer reports and the QR scanner. Every API call is answered
 * by the in-browser mock below, and the camera is a canvas stream showing a generated QR code, so no backend,
 * database or camera is needed. Run against any running frontend (see README.md).
 */

// The mock's records are loose JSON on purpose (they mirror the server's responses).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = Record<string, any>;

const EMPLOYER_USER = { id: "employer-user", email: "hr@example.test", role: "employer" };
const uidFor = (index: number) => `55555555-0000-4000-8000-${String(index).padStart(12, "0")}`;
const SCANNED_UID = "66666666-0000-4000-8000-000000000001";

function summaryFor(uid: string, overrides: Json = {}) {
  return { certificateType: "Bachelor of Science", programName: "Computer Science", studentName: `Student ${uid.slice(-3)}`, studentNumber: `STU-${uid.slice(-3)}`, institutionName: "Example University", issueDate: "2026-09-16T00:00:00.000Z", ...overrides };
}

// What the verification page draws a certificate from (the classic design's defaults).
const RENDER_SNAPSHOT = {
  snapshotVersion: 1,
  template: { id: null, name: "Classic (built-in)" },
  design: {},
  institution: { name: "Example University", brandColor: "#129187", logoAssetId: null, sealAssetId: null },
  signatories: [{ name: "Grace Hopper", title: "Registrar", signatureAssetId: null }],
};

function mockState() {
  return {
    // Batch outcome per certificate ID (valid when absent), and per-ID summary overrides.
    outcomes: {} as Record<string, string>,
    summaries: {} as Record<string, Json>,
    // IDs the server skips the first time it sees them, or every time.
    skipOnce: new Set<string>(),
    skipAlways: new Set<string>(),
    seen: new Set<string>(),
    // 1-based batch request numbers answered 503 or 429.
    failRequests: [] as number[],
    rateLimitRequest: 0,
    batchDelayMs: 150,
    batchRequests: [] as { ids: string[]; startedAt: number; endedAt: number }[],
    // Reports.
    summary: null as Json | null,
    csvDelayMs: 0,
    // Single verification: how long it takes to answer.
    verifyDelayMs: 0,
    csvError: null as { status: number; error: string } | null,
    calls: [] as { method: string; path: string; search: string; body: Json; authorization: string | null }[],
  };
}
type MockState = ReturnType<typeof mockState>;

function reportSummary(from: string, to: string, overrides: Json = {}) {
  const days: { date: string; count: number }[] = [];
  for (let day = Date.parse(`${from}T00:00:00Z`); day <= Date.parse(`${to}T00:00:00Z`); day += 86_400_000) days.push({ date: new Date(day).toISOString().slice(0, 10), count: 0 });
  days[days.length - 1].count = 4;
  if (days.length > 3) days[days.length - 3].count = 2;
  return {
    range: { from, to, days: days.length },
    totals: { verifications: 6, distinctCertificates: 5 },
    byResult: { VALID: 3, REVOKED: 1, TAMPERED: 1, PENDING_CHAIN: 0, NOT_FOUND: 1 },
    byMethod: { QR: 2, MANUAL_ID: 4 },
    topInstitutions: [{ name: "Example University", certificates: 3 }, { name: "Other College", certificates: 1 }],
    perDay: days,
    ...overrides,
  };
}

async function installMock(page: Page, state: MockState, origin: string) {
  const cors = { "access-control-allow-origin": origin, "access-control-allow-headers": "Authorization, Content-Type", "access-control-allow-methods": "GET, POST, OPTIONS", "access-control-expose-headers": "Content-Disposition, Retry-After" };
  await page.route((url) => url.pathname.startsWith("/api/"), async (route: Route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const url = new URL(request.url());
    const path = url.pathname;
    const method = request.method();
    const body: Json = request.postData() ? JSON.parse(request.postData()!) : {};
    state.calls.push({ method, path, search: url.search, body, authorization: request.headers().authorization ?? null });
    const reply = (json: unknown, status = 200, headers: Record<string, string> = {}) => route.fulfill({ status, json, headers: { ...cors, ...headers } });

    if (method === "GET" && path.startsWith("/api/notifications")) return reply({ unreadCount: 0, notifications: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 1 } });

    if (method === "POST" && path === "/api/employers/verify-batch") {
      const ids: string[] = body.certificateUids;
      const startedAt = Date.now();
      const number = state.batchRequests.length + 1;
      const record = { ids, startedAt, endedAt: 0 };
      state.batchRequests.push(record);
      await new Promise((resolve) => setTimeout(resolve, state.batchDelayMs));
      record.endedAt = Date.now();
      if (state.rateLimitRequest === number) return reply({ error: "Too many bulk verification requests. Please wait a few minutes and try again.", retryAfterSeconds: 300 }, 429, { "Retry-After": "300" });
      if (state.failRequests.includes(number)) return reply({ error: "Batch verification is temporarily unavailable" }, 503);
      const results: Json[] = [];
      const skipped: string[] = [];
      for (const id of ids) {
        const firstTime = !state.seen.has(id);
        state.seen.add(id);
        if (state.skipAlways.has(id) || (firstTime && state.skipOnce.has(id))) { skipped.push(id); continue; }
        const result = state.outcomes[id] ?? "valid";
        results.push(["valid", "revoked", "pending-chain"].includes(result) ? { certificateUid: id, result, summary: summaryFor(id, state.summaries[id]) } : { certificateUid: id, result });
      }
      return reply({ results, skipped });
    }

    if (method === "GET" && path === "/api/employers/reports/summary") {
      const from = url.searchParams.get("from")!;
      const to = url.searchParams.get("to")!;
      return reply(state.summary ?? reportSummary(from, to));
    }
    if (method === "GET" && path === "/api/employers/reports/verifications.csv") {
      await new Promise((resolve) => setTimeout(resolve, state.csvDelayMs));
      if (state.csvError) return reply({ error: state.csvError.error }, state.csvError.status);
      return route.fulfill({
        status: 200,
        headers: { ...cors, "content-type": "text/csv; charset=utf-8", "content-disposition": "attachment; filename=\"verification-report-2026-11-29.csv\"" },
        body: "﻿Verified at,Certificate ID,Result\r\n2026-11-29T10:00:00.000Z,abc,Valid\r\n",
      });
    }

    const verify = /^\/api\/verify\/([^/]+)$/.exec(path);
    if (method === "GET" && verify) {
      await new Promise((resolve) => setTimeout(resolve, state.verifyDelayMs));
      const uid = decodeURIComponent(verify[1]);
      // The same outcome the batch gave (valid when none was set), with the certificate as issued.
      const revoked = state.outcomes[uid] === "revoked";
      const certificate = { certificateUid: uid, studentName: "Ada Lovelace", studentNumber: "STU-001", certificateType: "Bachelor of Science", programName: "Computer Science", classification: "First Class Honours", issueDate: "2026-09-16T00:00:00.000Z", institutionName: "Example University" };
      return reply({
        result: revoked ? "revoked" : "valid",
        message: revoked ? "This certificate is revoked." : "Certificate verified successfully.",
        certificate,
        ...(revoked ? { revokedReason: "Issued in error", revocation: { onChain: true, statusMismatch: false } } : {}),
        render: { snapshot: RENDER_SNAPSHOT, snapshotIsFallback: false, data: { ...certificate, graduationDate: "2026-06-30T00:00:00.000Z" } },
      });
    }
    return reply({ error: `mock: no route for ${method} ${path}` }, 404);
  });
}

/** Signs this tab in as an employer (sessionStorage) and installs the mock API. */
async function openAsEmployer(page: Page, state: MockState, baseURL: string) {
  await page.addInitScript(({ token, user }) => {
    if (sessionStorage.getItem("__seeded")) return;
    sessionStorage.setItem("__seeded", "1");
    sessionStorage.setItem("credential-ecosystem-token", token);
    sessionStorage.setItem("credential-ecosystem-user", user);
  }, { token: "mock-token", user: JSON.stringify(EMPLOYER_USER) });
  await installMock(page, state, new URL(baseURL).origin);
}

const callsTo = (state: MockState, method: string, path: string | RegExp) =>
  state.calls.filter((call) => call.method === method && (typeof path === "string" ? call.path === path : path.test(call.path)));

test.describe("employer navigation", () => {
  test("the sidebar has Bulk verify and Reports", async ({ page, baseURL }) => {
    const state = mockState();
    await openAsEmployer(page, state, baseURL!);
    await page.goto("/employer/dashboard");
    const nav = page.locator("aside");
    await expect(nav.getByRole("link", { name: "Bulk verify" })).toHaveAttribute("href", "/employer/bulk");
    await expect(nav.getByRole("link", { name: "Reports" })).toHaveAttribute("href", "/employer/reports");
    await nav.getByRole("link", { name: "Bulk verify" }).click();
    await expect(page.getByRole("heading", { name: "Bulk verify" })).toBeVisible();
    await nav.getByRole("link", { name: "Reports" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "What your checks found." })).toBeVisible();
  });
});

test.describe("bulk verification", () => {
  const ids = Array.from({ length: 25 }, (_, index) => uidFor(index + 1));

  test("parses, removes duplicates, sends groups of 10 one after another, and shows progress and results", async ({ page, baseURL }) => {
    const state = mockState();
    Object.assign(state.outcomes, { [ids[1]]: "revoked", [ids[2]]: "tampered", [ids[3]]: "pending-chain", [ids[4]]: "not_found", [ids[5]]: "invalid_format" });
    await openAsEmployer(page, state, baseURL!);
    await page.goto("/employer/bulk");

    // Mixed separators, quotes, a link, two duplicates and a mistyped ID.
    const text = [
      ids.slice(0, 10).join("\n"),
      ids.slice(10, 20).map((id) => `"${id}"`).join(", "),
      `${baseURL}/verify/${ids[20]}?m=qr ${ids.slice(21).join(" ; ")}`,
      `${ids[0]}\n${ids[1]}\n55555555-0000-4000-8000-00000000001`,
    ].join("\n");
    await page.getByLabel("Certificate IDs").fill(text);
    await expect(page.getByTestId("bulk-parse-summary")).toHaveText("27 IDs found, 2 duplicates removed.");
    await expect(page.getByText("1 entry doesn't look like a certificate ID and won't be checked: 55555555-0000-4000-8000-00000000001")).toBeVisible();

    await page.getByRole("button", { name: "Verify all 25" }).click();
    await expect(page.getByTestId("bulk-progress-text")).toContainText("sending group 1 of 3");
    await expect(page.getByTestId("bulk-progress-text")).toHaveText("Checked 25 of 25");
    await expect(page.getByRole("progressbar", { name: "Verification progress" })).toHaveAttribute("aria-valuenow", "25");

    // Three requests (10, 10, 5), each sent only after the previous one finished, in the pasted order.
    expect(state.batchRequests.map((request) => request.ids.length)).toEqual([10, 10, 5]);
    expect(state.batchRequests.flatMap((request) => request.ids)).toEqual(ids);
    for (let index = 1; index < state.batchRequests.length; index += 1) {
      expect(state.batchRequests[index].startedAt).toBeGreaterThanOrEqual(state.batchRequests[index - 1].endedAt);
    }
    expect(callsTo(state, "POST", "/api/employers/verify-batch").every((call) => call.authorization === "Bearer mock-token")).toBe(true);

    // Counts per result and the filter.
    const filters = page.getByRole("group", { name: "Filter results" });
    await expect(filters.getByRole("button")).toHaveText(["All (25)", "Valid (20)", "Revoked (1)", "Tampered (1)", "Not yet confirmed (1)", "Not found (1)", "Invalid ID (1)"]);
    const rows = page.getByTestId("bulk-result-row");
    await expect(rows).toHaveCount(25);
    await filters.getByRole("button", { name: /^Tampered/ }).click();
    await expect(filters.getByRole("button", { name: /^Tampered/ })).toHaveAttribute("aria-pressed", "true");
    await expect(rows).toHaveCount(1);
    // A tampered row shows only the warning: no details and no link.
    await expect(rows.first()).toContainText("Do not trust this certificate");
    await expect(rows.first().getByRole("button", { name: /Full verification/ })).toHaveCount(0);
    await expect(rows.first()).not.toContainText("Example University");

    await filters.getByRole("button", { name: /^Valid/ }).click();
    await expect(rows).toHaveCount(20);
    const first = rows.first();
    await expect(first.getByTitle(ids[0], { exact: true })).toBeVisible();
    await expect(first.getByTitle(ids[0], { exact: true }).locator("[aria-hidden=true]")).toHaveText("55555555…0001");
    await expect(first).toContainText("Bachelor of Science, Computer Science");
    await expect(first).toContainText("Student 001 (STU-001)");
    // The badge uses the verification colours.
    await expect(first.getByText("Valid", { exact: true })).toHaveClass(/bg-success-50/);

    await filters.getByRole("button", { name: /^Not found/ }).click();
    await expect(rows.first()).toContainText("No certificate exists with this ID.");
    await expect(rows.first().getByRole("button", { name: /Full verification/ })).toHaveCount(0);
    await filters.getByRole("button", { name: /^Invalid ID/ }).click();
    await expect(rows.first()).toContainText("This isn't a valid certificate ID.");
  });

  test("Full verification opens a dialog on this page that verifies with the employer's token", async ({ page, context, baseURL }) => {
    const state = mockState();
    state.outcomes[ids[1]] = "revoked";
    await openAsEmployer(page, state, baseURL!);
    await page.goto("/employer/bulk");
    await page.getByLabel("Certificate IDs").fill(ids.slice(0, 3).join("\n"));
    await page.getByRole("button", { name: "Verify all 3" }).click();
    await expect(page.getByTestId("bulk-progress-text")).toHaveText("Checked 3 of 3");
    const rows = page.getByTestId("bulk-result-row");
    const tableBefore = await page.locator("table").innerText();

    // Valid: a loading state, then the shared result with the certificate as issued.
    state.verifyDelayMs = 600;
    await rows.nth(0).getByRole("button", { name: `Full verification of ${ids[0]}` }).click();
    const dialog = page.getByTestId("full-verification-dialog");
    await expect(dialog.getByRole("heading", { name: "Full verification" })).toBeVisible();
    await expect(dialog.getByRole("status")).toContainText(`Verifying ${ids[0]}`);
    await expect(dialog.getByRole("heading", { name: "Valid certificate" })).toBeVisible();
    await expect(dialog.getByRole("status")).toHaveCount(0);
    await expect(dialog.getByText(`Certificate ID checked: ${ids[0]}`)).toBeVisible();
    await expect(dialog.getByText("As issued, in Example University’s certificate design")).toBeVisible();
    await expect(dialog.locator("[data-certificate-page]")).toBeVisible();
    await expect(dialog.locator("[data-certificate-unavailable]")).toHaveCount(0);
    await expect(dialog.getByText("Opening this records a verification in your organisation's history.")).toBeVisible();

    // The existing single verification, in this tab, with the employer's token, as a typed ID. No new tab.
    const calls = callsTo(state, "GET", `/api/verify/${ids[0]}`);
    expect(calls).toHaveLength(1);
    expect(calls[0].search).toBe("?method=manual_id");
    expect(calls[0].authorization).toBe("Bearer mock-token");
    expect(context.pages()).toHaveLength(1);

    await dialog.getByRole("button", { name: "Close", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    expect(await page.locator("table").innerText(), "the results table is unchanged").toBe(tableBefore);

    // Revoked: the revocation and the certificate; Escape closes it.
    state.verifyDelayMs = 0;
    await rows.nth(1).getByRole("button", { name: /Full verification/ }).click();
    await expect(dialog.getByRole("heading", { name: "Revoked certificate" })).toBeVisible();
    await expect(dialog.getByText("Reason given by the issuer: Issued in error")).toBeVisible();
    await expect(dialog.locator("[data-certificate-page]")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    expect(await page.locator("table").innerText()).toBe(tableBefore);

    // Closed while still loading: the late answer never reopens the dialog.
    state.verifyDelayMs = 800;
    await rows.nth(2).getByRole("button", { name: /Full verification/ }).click();
    await expect(dialog.getByRole("status")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await page.waitForTimeout(1200);
    await expect(dialog).toHaveCount(0);
    expect(callsTo(state, "GET", /^\/api\/verify\//)).toHaveLength(3);
    // Opening the dialog never sends another batch request.
    expect(state.batchRequests).toHaveLength(1);
  });

  test("Full verification shows a failed request as an error, not a result", async ({ page, baseURL }) => {
    const state = mockState();
    await openAsEmployer(page, state, baseURL!);
    await page.route((url) => url.pathname.startsWith("/api/verify/"), (route) => route.fulfill({
      status: 503,
      json: { error: "Certificate verification is temporarily unavailable" },
      headers: { "access-control-allow-origin": new URL(baseURL!).origin },
    }));
    await page.goto("/employer/bulk");
    await page.getByLabel("Certificate IDs").fill(ids[0]);
    await page.getByRole("button", { name: "Verify all 1" }).click();
    await page.getByRole("button", { name: /Full verification/ }).click();
    const dialog = page.getByTestId("full-verification-dialog");
    await expect(dialog.getByRole("alert")).toContainText("The check did not finish");
    await expect(dialog.getByRole("alert")).toContainText("Certificate verification is temporarily unavailable");
    await dialog.getByRole("button", { name: "Close", exact: true }).click();
    await expect(dialog).toHaveCount(0);
  });

  test("skipped IDs are sent once more; still skipped, the group fails with its own retry button", async ({ page, baseURL }) => {
    const state = mockState();
    state.skipOnce = new Set([ids[2], ids[3]]);
    state.skipAlways = new Set([ids[14]]);
    await openAsEmployer(page, state, baseURL!);
    await page.goto("/employer/bulk");
    await page.getByLabel("Certificate IDs").fill(ids.slice(0, 20).join("\n"));
    await page.getByRole("button", { name: "Verify all 20" }).click();

    await expect(page.getByText("Group 2 of 2: 1 ID was not checked in time.")).toBeVisible();
    // Group 1, then its two skipped IDs once more; group 2, then its skipped ID once more (and no third time).
    expect(state.batchRequests.map((request) => request.ids)).toEqual([ids.slice(0, 10), [ids[2], ids[3]], ids.slice(10, 20), [ids[14]]]);
    await expect(page.getByTestId("bulk-progress-text")).toHaveText("Checked 19 of 20");

    state.skipAlways.clear();
    await page.getByRole("button", { name: "Retry group 2" }).click();
    await expect(page.getByTestId("bulk-progress-text")).toHaveText("Checked 20 of 20");
    await expect(page.getByRole("button", { name: "Retry group 2" })).toHaveCount(0);
    expect(state.batchRequests.at(-1)!.ids).toEqual([ids[14]]);
  });

  test("a failed group gets a retry button and the run goes on to the next group", async ({ page, baseURL }) => {
    const state = mockState();
    state.failRequests = [2];
    await openAsEmployer(page, state, baseURL!);
    await page.goto("/employer/bulk");
    await page.getByLabel("Certificate IDs").fill(ids.join("\n"));
    await page.getByRole("button", { name: "Verify all 25" }).click();

    await expect(page.getByText("Group 2 of 3: Batch verification is temporarily unavailable")).toBeVisible();
    await expect(page.getByTestId("bulk-progress-text")).toHaveText("Checked 15 of 25");
    expect(state.batchRequests.map((request) => request.ids.length)).toEqual([10, 10, 5]);

    await page.getByRole("button", { name: "Retry group 2" }).click();
    await expect(page.getByTestId("bulk-progress-text")).toHaveText("Checked 25 of 25");
    expect(state.batchRequests.at(-1)!.ids).toEqual(ids.slice(10, 20));
  });

  test("too many requests: shows the wait, stops cleanly, and can continue later", async ({ page, baseURL }) => {
    const state = mockState();
    state.rateLimitRequest = 2;
    await openAsEmployer(page, state, baseURL!);
    await page.goto("/employer/bulk");
    await page.getByLabel("Certificate IDs").fill(ids.join("\n"));
    await page.getByRole("button", { name: "Verify all 25" }).click();

    const alert = page.getByRole("alert").filter({ hasText: "Too many bulk verification requests" });
    await expect(alert).toContainText("Too many bulk verification requests. Please try again in about 5 minutes. The run has stopped; results so far are kept.");
    await expect(page.getByTestId("bulk-progress-text")).toHaveText("Checked 10 of 25");
    await page.waitForTimeout(500);
    expect(state.batchRequests).toHaveLength(2);

    state.rateLimitRequest = 0;
    await alert.getByRole("button", { name: "Verify the remaining 15" }).click();
    await expect(page.getByTestId("bulk-progress-text")).toHaveText("Checked 25 of 25");
    expect(state.batchRequests.slice(2).map((request) => request.ids)).toEqual([ids.slice(10, 20), ids.slice(20)]);
  });

  test("a row whose group failed is no verdict: dashed, with its own Try again; capitals are the same ID", async ({ page, baseURL }) => {
    const state = mockState();
    state.failRequests = [1];
    await openAsEmployer(page, state, baseURL!);
    await page.goto("/employer/bulk");
    await page.getByLabel("Certificate IDs").fill(`${ids[0]}\n${ids[0].toUpperCase()}\n${ids[1].toUpperCase()}`);
    await expect(page.getByTestId("bulk-parse-summary")).toHaveText("3 IDs found, 1 duplicate removed.");
    await page.getByRole("button", { name: "Verify all 2" }).click();
    const rows = page.getByTestId("bulk-result-row");
    await expect(rows.first()).toContainText("This one could not be checked. It says nothing about the certificate.");
    await expect(rows.first()).toHaveAttribute("data-result", "unchecked");
    await expect(rows.first().locator("[class*='bg-success'], [class*='bg-danger']")).toHaveCount(0);
    await rows.first().getByRole("button", { name: `Try again with ${ids[0]}` }).click();
    await expect(page.getByTestId("bulk-progress-text")).toHaveText("Checked 2 of 2");
    expect(state.batchRequests.at(-1)!.ids).toEqual([ids[0], ids[1]]);
  });

  test("at most 100 IDs, and a .csv file can be loaded", async ({ page, baseURL }) => {
    const state = mockState();
    await openAsEmployer(page, state, baseURL!);
    await page.goto("/employer/bulk");
    await page.getByLabel("Certificate IDs").fill(Array.from({ length: 101 }, (_, index) => uidFor(index + 1)).join("\n"));
    await expect(page.getByText("You can verify up to 100 IDs at a time. Remove 1 and try again.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Verify all" })).toBeDisabled();

    const csv = `Certificate ID,Student\r\n${uidFor(1)},Ada\r\n${uidFor(2)},Grace\r\n${uidFor(1)},Ada again\r\n`;
    await page.getByLabel("Load a file").setInputFiles({ name: "ids.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
    await expect(page.getByText("Loaded ids.csv.")).toBeVisible();
    await expect(page.getByTestId("bulk-parse-summary")).toHaveText("3 IDs found, 1 duplicate removed.");
    await expect(page.getByRole("button", { name: "Verify all 2" })).toBeEnabled();
    expect(callsTo(state, "POST", "/api/employers/verify-batch")).toHaveLength(0);
  });

  test("results download as CSV made in the browser, with formulas neutralised", async ({ page, baseURL }) => {
    const state = mockState();
    state.outcomes[uidFor(2)] = "tampered";
    state.summaries[uidFor(1)] = { studentName: "=HYPERLINK(\"http://evil.example\")", institutionName: "+Uni, \"North\"" };
    await openAsEmployer(page, state, baseURL!);
    await page.goto("/employer/bulk");
    await page.getByLabel("Certificate IDs").fill([uidFor(1), uidFor(2), uidFor(3)].join("\n"));
    await page.getByRole("button", { name: "Verify all 3" }).click();
    await expect(page.getByTestId("bulk-progress-text")).toHaveText("Checked 3 of 3");

    const requestsBefore = state.calls.length;
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download results (CSV)" }).click()]);
    expect(download.suggestedFilename()).toMatch(/^bulk-verification-\d{4}-\d{2}-\d{2}\.csv$/);
    const bytes = fs.readFileSync((await download.path())!);
    expect([...bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(bytes.toString("utf8").slice(1).split("\r\n")).toEqual([
      "Certificate ID,Result,Certificate type,Programme,Student,Institution",
      `${uidFor(1)},Valid,Bachelor of Science,Computer Science,"'=HYPERLINK(""http://evil.example"")","'+Uni, ""North"""`,
      `${uidFor(2)},Tampered,,,,`,
      `${uidFor(3)},Valid,Bachelor of Science,Computer Science,Student 003,Example University`,
      "",
    ]);
    expect(state.calls.length, "the CSV is made in the browser").toBe(requestsBefore);
  });
});

test.describe("employer reports", () => {
  test("loads the last 30 days with cards, daily bars and top institutions; refuses ranges over 90 days", async ({ page, baseURL }) => {
    const state = mockState();
    await openAsEmployer(page, state, baseURL!);
    await page.goto("/employer/reports");

    const summary = page.getByTestId("employer-report-summary");
    await expect(summary).toBeVisible();
    const first = callsTo(state, "GET", "/api/employers/reports/summary")[0];
    const query = new URLSearchParams(first.search);
    expect((Date.parse(`${query.get("to")}T00:00:00Z`) - Date.parse(`${query.get("from")}T00:00:00Z`)) / 86_400_000 + 1).toBe(30);
    expect(first.authorization).toBe("Bearer mock-token");

    const card = (label: string) => summary.locator("p, dt", { hasText: new RegExp(`^${label}$`) }).locator("..");
    await expect(card("Checks")).toContainText("6");
    await expect(card("Checks")).toContainText("5 different certificates");
    await expect(card("By QR code")).toContainText("2");
    await expect(card("By certificate ID")).toContainText("4");
    await expect(summary.getByText("Example University")).toBeVisible();
    await expect(summary.getByText("3 certificates")).toBeVisible();
    const bars = page.getByTestId("daily-chart").locator("[data-date]");
    await expect(bars).toHaveCount(30);
    await expect(bars.last()).toHaveAttribute("data-count", "4");
    await expect(page.getByTestId("daily-chart")).toHaveAttribute("aria-label", /busiest day was .* with 4/);

    // Over 90 days: refused here, with no request.
    const requests = callsTo(state, "GET", "/api/employers/reports/summary").length;
    await page.getByLabel("From").fill("2026-01-01");
    await page.getByLabel("To").fill("2026-06-30");
    await page.getByRole("button", { name: "Show report" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Choose a range of at most 90 days." })).toBeVisible();
    expect(callsTo(state, "GET", "/api/employers/reports/summary")).toHaveLength(requests);

    await page.getByLabel("From").fill("2026-06-01");
    await page.getByRole("button", { name: "Show report" }).click();
    await expect(bars).toHaveCount(30);
    expect(callsTo(state, "GET", "/api/employers/reports/summary").at(-1)!.search).toBe("?from=2026-06-01&to=2026-06-30");
  });

  test("an empty period shows an empty state", async ({ page, baseURL }) => {
    const state = mockState();
    state.summary = reportSummary("2026-11-01", "2026-11-30", { totals: { verifications: 0, distinctCertificates: 0 }, byResult: { VALID: 0, REVOKED: 0, TAMPERED: 0, PENDING_CHAIN: 0, NOT_FOUND: 0 }, byMethod: { QR: 0, MANUAL_ID: 0 }, topInstitutions: [] });
    await openAsEmployer(page, state, baseURL!);
    await page.goto("/employer/reports");
    await expect(page.getByText("No verifications in these dates.")).toBeVisible();
    await expect(page.getByTestId("daily-chart")).toHaveCount(0);
  });

  test("the CSV download sends the token and filters, shows progress and the server's error", async ({ page, baseURL }) => {
    const state = mockState();
    state.csvDelayMs = 700;
    await openAsEmployer(page, state, baseURL!);
    await page.goto("/employer/reports");
    await page.getByLabel("Result").selectOption("TAMPERED");

    const downloadButton = page.getByRole("button", { name: /Download CSV|Preparing download/ });
    const downloading = page.waitForEvent("download");
    await downloadButton.click();
    await expect(page.getByRole("button", { name: "Preparing download…" })).toBeDisabled();
    const download = await downloading;
    expect(download.suggestedFilename()).toMatch(/^verification-report-\d{4}-\d{2}-\d{2}\.csv$/);
    const call = callsTo(state, "GET", "/api/employers/reports/verifications.csv")[0];
    expect(call.authorization).toBe("Bearer mock-token");
    const query = new URLSearchParams(call.search);
    expect(query.get("result")).toBe("TAMPERED");
    expect(query.get("from")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(query.get("to")).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    state.csvDelayMs = 0;
    state.csvError = { status: 400, error: "This report would contain 12,000 verifications, more than the limit of 10,000. Choose a shorter date range or a result filter and try again." };
    await page.getByRole("button", { name: "Download CSV" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "12,000 verifications" })).toBeVisible();
  });
});

// ---------------------------------------------------------------------------------------------------------------
// The QR scanner. The camera is a canvas stream drawing a QR image that a test can swap.

type CameraMode = "camera" | "denied" | "no-camera" | "unsupported" | "insecure";

async function fakeCamera(page: Page, mode: CameraMode, qrDataUrl = "") {
  await page.addInitScript(({ mode, qrDataUrl }) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const testWindow = window as any;
    testWindow.__cameraStreams = [];
    if (mode === "insecure") Object.defineProperty(window, "isSecureContext", { get: () => false });
    if (mode === "unsupported") Object.defineProperty(navigator, "mediaDevices", { get: () => undefined });
    if (mode === "insecure" || mode === "unsupported") return;
    const image = new Image();
    image.src = qrDataUrl;
    testWindow.__setQr = (dataUrl: string) => { image.src = dataUrl; };
    navigator.mediaDevices.getUserMedia = async (constraints?: MediaStreamConstraints) => {
      testWindow.__cameraConstraints = constraints;
      if (mode === "denied") throw new DOMException("Permission denied", "NotAllowedError");
      if (mode === "no-camera") throw new DOMException("Requested device not found", "NotFoundError");
      const canvas = document.createElement("canvas");
      canvas.width = 640;
      canvas.height = 480;
      const context = canvas.getContext("2d")!;
      const draw = () => {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        if (image.complete && image.naturalWidth) context.drawImage(image, 170, 90, 300, 300);
      };
      draw();
      setInterval(draw, 50);
      const stream = canvas.captureStream(20);
      testWindow.__cameraStreams.push(stream);
      return stream;
    };
  }, { mode, qrDataUrl });
}

// A 1x1 white PNG: an image with no QR code in it.
const BLANK_PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=";
const qrDataUrl = (text: string) => QRCode.toDataURL(text, { width: 400, margin: 4 });
const qrPng = async (text: string) => QRCode.toBuffer(text, { width: 400, margin: 4 });
const cameraState = (page: Page) => page.evaluate(() => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const streams: MediaStream[] = (window as any).__cameraStreams ?? [];
  return { streams: streams.length, live: streams.flatMap((stream) => stream.getTracks()).filter((track) => track.readyState === "live").length };
});

test.describe("QR scanner", () => {
  test("employer: refuses other addresses and keeps scanning, then verifies a valid link in place as a QR scan", async ({ page, baseURL }) => {
    const state = mockState();
    await fakeCamera(page, "camera", await qrDataUrl(`https://evil.example/verify/${SCANNED_UID}?m=qr`));
    await openAsEmployer(page, state, baseURL!);
    const foreignRequests: string[] = [];
    page.on("request", (request) => { if (!request.url().startsWith(baseURL!) && !new URL(request.url()).pathname.startsWith("/api/")) foreignRequests.push(request.url()); });
    await page.goto("/employer/dashboard");

    // The decoder is loaded only when the scanner opens.
    const scripts: string[] = [];
    page.on("request", (request) => { if (request.resourceType() === "script") scripts.push(request.url()); });
    await page.getByRole("button", { name: "Scan the QR code" }).click();
    const dialog = page.getByTestId("qr-scanner-dialog");
    await expect(dialog).toBeVisible();
    await expect.poll(() => scripts.length, { message: "a script chunk loads when the scanner opens" }).toBeGreaterThan(0);

    await expect(dialog.getByRole("alert")).toHaveText("This QR code is not a certificate from this system.");
    await expect(dialog).toBeVisible();
    expect(await cameraState(page)).toEqual({ streams: 1, live: 1 });
    expect(await page.evaluate(() => JSON.stringify((window as unknown as { __cameraConstraints: unknown }).__cameraConstraints))).toContain("\"facingMode\":{\"ideal\":\"environment\"}");

    // Plain text is refused too.
    await page.evaluate(async (dataUrl) => (window as unknown as { __setQr: (url: string) => void }).__setQr(dataUrl), await qrDataUrl("hello there"));
    await page.waitForTimeout(600);
    await expect(dialog).toBeVisible();

    await page.evaluate(async (dataUrl) => (window as unknown as { __setQr: (url: string) => void }).__setQr(dataUrl), await qrDataUrl(`${baseURL}/verify/${SCANNED_UID}?m=qr`));
    await expect(dialog).toHaveCount(0);
    expect(await cameraState(page), "the camera stops on accept").toEqual({ streams: 1, live: 0 });
    await expect(page.getByLabel("Certificate ID")).toHaveValue(SCANNED_UID);
    await expect(page.getByRole("heading", { name: "Valid certificate" })).toBeVisible();
    const verifyCalls = callsTo(state, "GET", `/api/verify/${SCANNED_UID}`);
    expect(verifyCalls).toHaveLength(1);
    expect(verifyCalls[0].search).toBe("?method=qr");
    // Nothing else went to the server (no frames), and the scanned address was never opened.
    expect(state.calls.filter((call) => !call.path.startsWith("/api/notifications") && !call.path.startsWith("/api/verify/"))).toEqual([]);
    expect(foreignRequests).toEqual([]);
  });

  test("closing the scanner stops the camera (its close button and Escape)", async ({ page, baseURL }) => {
    const state = mockState();
    await fakeCamera(page, "camera", await qrDataUrl("not a certificate"));
    await openAsEmployer(page, state, baseURL!);
    await page.goto("/employer/dashboard");
    const dialog = page.getByTestId("qr-scanner-dialog");

    await page.getByRole("button", { name: "Scan the QR code" }).click();
    // The scanner is loaded when it is opened.
    await expect(dialog).toBeVisible();
    await expect(dialog.getByTestId("qr-scanner-camera-message")).toHaveCount(0);
    expect(await cameraState(page)).toEqual({ streams: 1, live: 1 });
    await dialog.getByRole("button", { name: "Close scanner" }).click();
    await expect(dialog).toHaveCount(0);
    expect(await cameraState(page)).toEqual({ streams: 1, live: 0 });

    await page.getByRole("button", { name: "Scan the QR code" }).click();
    await expect.poll(async () => (await cameraState(page)).live).toBe(1);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    expect(await cameraState(page)).toEqual({ streams: 2, live: 0 });
    expect(callsTo(state, "GET", /^\/api\/verify\//)).toHaveLength(0);
  });

  test("public page: a photo of a valid code opens /verify/<id>?m=qr; other photos are refused in place", async ({ page, baseURL }) => {
    const state = mockState();
    await fakeCamera(page, "denied");
    await installMock(page, state, new URL(baseURL!).origin);
    await page.goto("/verify");
    await page.getByRole("button", { name: "Scan the QR code" }).click();
    const dialog = page.getByTestId("qr-scanner-dialog");
    await expect(dialog.getByTestId("qr-scanner-camera-message")).toContainText("Camera access was blocked.");
    await expect(dialog.getByRole("button", { name: "Try the camera again" })).toBeVisible();

    const photo = dialog.getByLabel("Choose a photo");
    await photo.setInputFiles({ name: "other.png", mimeType: "image/png", buffer: await qrPng(`https://evil.example/verify/${SCANNED_UID}`) });
    await expect(dialog.getByRole("alert")).toHaveText("This QR code is not a certificate from this system.");
    await photo.setInputFiles({ name: "blank.png", mimeType: "image/png", buffer: Buffer.from(BLANK_PNG, "base64") });
    await expect(dialog.getByRole("alert")).toHaveText(/No QR code was found in this photo/);
    expect(state.calls).toEqual([]);

    await photo.setInputFiles({ name: "certificate.png", mimeType: "image/png", buffer: await qrPng(SCANNED_UID) });
    await page.waitForURL(`**/verify/${SCANNED_UID}?m=qr`);
    await expect(page.getByRole("heading", { name: "Valid certificate" })).toBeVisible();
    expect(callsTo(state, "GET", `/api/verify/${SCANNED_UID}`)[0].search).toBe("?method=qr");
  });

  test("public page: a photo can be read without opening the camera", async ({ page, baseURL }) => {
    const state = mockState();
    await fakeCamera(page, "camera", await qrDataUrl("not used"));
    await installMock(page, state, new URL(baseURL!).origin);
    await page.goto("/verify");
    const photo = page.getByLabel("Upload a photo of it");
    await photo.setInputFiles({ name: "other.png", mimeType: "image/png", buffer: await qrPng(`https://evil.example/verify/${SCANNED_UID}`) });
    await expect(page.locator("form").getByRole("alert")).toHaveText("This QR code is not a certificate from this system.");
    await photo.setInputFiles({ name: "blank.png", mimeType: "image/png", buffer: Buffer.from(BLANK_PNG, "base64") });
    await expect(page.locator("form").getByRole("alert")).toHaveText(/No QR code was found in this photo/);
    expect(state.calls).toEqual([]);
    await photo.setInputFiles({ name: "certificate.png", mimeType: "image/png", buffer: await qrPng(SCANNED_UID) });
    await page.waitForURL(`**/verify/${SCANNED_UID}?m=qr`);
    await expect(page.getByRole("heading", { name: "Valid certificate" })).toBeVisible();
    expect(await cameraState(page)).toEqual({ streams: 0, live: 0 });
  });

  test("no camera, an unsupported browser and an insecure page each explain themselves and keep the photo option", async ({ browser, baseURL }) => {
    const messages: Record<string, string> = {
      "no-camera": "No camera was found on this device.",
      unsupported: "This browser can't use a camera for scanning.",
      insecure: "The camera can only be used on a secure (https) page.",
    };
    for (const [mode, message] of Object.entries(messages)) {
      const page = await browser.newPage();
      await fakeCamera(page, mode as CameraMode);
      await installMock(page, mockState(), new URL(baseURL!).origin);
      await page.goto(`${baseURL}/verify`);
      await page.getByRole("button", { name: "Scan the QR code" }).click();
      const dialog = page.getByTestId("qr-scanner-dialog");
      await expect(dialog.getByTestId("qr-scanner-camera-message"), mode).toContainText(message);
      await expect(dialog.getByLabel("Choose a photo"), mode).toBeAttached();
      await page.close();
    }
  });

  test("fits a phone screen", async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 375, height: 740 });
    await fakeCamera(page, "camera", await qrDataUrl("nothing"));
    await installMock(page, mockState(), new URL(baseURL!).origin);
    await page.goto("/verify");
    await page.getByRole("button", { name: "Scan the QR code" }).click();
    const dialog = page.getByTestId("qr-scanner-dialog");
    await expect(dialog.getByTestId("qr-scanner-video")).toBeVisible();
    const box = (await dialog.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(375);
    expect(box.y + box.height).toBeLessThanOrEqual(740);
    for (const [name, button] of [["photo", dialog.getByText("Choose a photo instead", { exact: true })], ["close", dialog.getByRole("button", { name: "Close scanner" })]] as const) {
      const control = (await button.boundingBox())!;
      expect(control.x + control.width, name).toBeLessThanOrEqual(375);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });
});
