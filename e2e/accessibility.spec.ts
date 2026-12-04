import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { installFakeWallet, installMockApi, mockState, refuseCamera, signInAs, UIDS, type MockState, type Role } from "./support/mockApi";

/**
 * Automatic accessibility checks (axe, WCAG 2.2 A and AA) and the "no sideways scroll at 375 px" rule. Every API call is
 * answered in the browser; run against any running frontend. Axe finds only part of the problems: keyboard use and
 * focus are covered in redesign.spec.ts.
 */

interface View {
  name: string;
  url: string;
  role?: Role;
  /** Changes to the signed-in user (a temporary password still in use). */
  user?: Record<string, unknown>;
  state?: Partial<MockState>;
  wallet?: Parameters<typeof installFakeWallet>[1];
  /** Brings the page into the state to check. */
  before?: (page: Page) => Promise<void>;
  /** Parts that are not the interface: the certificate drawn from the institution's own design. */
  exclude?: string;
  /** Only this part, for a page whose content is not migrated yet. */
  include?: string;
  /** The widths to check at; 375 and 1440 by default. */
  widths?: number[];
}

const CERTIFICATE = "[data-certificate-page]";

async function registerEmployer(page: Page) {
  for (const [label, value] of Object.entries({ "Work email": "talent@example.test", Password: "a long password", "Company name": "Island Software Ltd", "Registration number": "C07012345", Industry: "Information technology", "Contact email": "hr@example.test" })) {
    await page.getByLabel(label, { exact: true }).fill(value);
  }
  await page.getByRole("button", { name: "Create account" }).click();
  await page.locator("[data-registered]").waitFor();
}

const views: View[] = [
  // Public pages.
  { name: "home", url: "/", widths: [375, 900, 1440] },
  { name: "no such page", url: "/no-such-page" },
  { name: "sign in", url: "/login" },
  {
    name: "sign in, too many attempts", url: "/login", state: { loginRateLimited: true },
    before: async (page) => {
      await page.getByLabel("Email").fill("registry@example.test");
      await page.getByLabel("Password", { exact: true }).fill("wrong password");
      await page.getByRole("button", { name: "Sign in" }).click();
      await page.getByRole("alert").filter({ hasText: "Too many attempts" }).waitFor();
    },
  },
  {
    name: "home, menu open", url: "/", widths: [375],
    before: (page) => page.getByRole("banner").locator("summary").click(),
  },
  { name: "register an institution", url: "/register/institution" },
  {
    name: "register an institution, problems", url: "/register/institution",
    before: async (page) => {
      await page.getByRole("button", { name: "Register institution" }).click();
      await page.getByRole("alert").filter({ hasText: "There are 6 problems" }).waitFor();
    },
  },
  { name: "registered an employer", url: "/register/employer", before: registerEmployer },
  { name: "register an employer", url: "/register/employer" },
  { name: "verify", url: "/verify", widths: [375, 900, 1440] },
  {
    name: "verify, scanner without a camera", url: "/verify",
    before: async (page) => {
      await refuseCamera(page);
      await page.getByRole("button", { name: "Scan the QR code" }).click();
      await page.getByTestId("qr-scanner-camera-message").filter({ hasText: "Camera access was blocked." }).waitFor();
    },
  },
  { name: "forced password change", url: "/change-password", role: "student", user: { mustChangePassword: true } },
  // The five verdicts, and the two states that are not verdicts.
  { name: "verdict: valid", url: `/verify/${UIDS.valid}`, exclude: CERTIFICATE, before: (page) => page.locator(CERTIFICATE).waitFor() },
  { name: "verdict: revoked", url: `/verify/${UIDS.revoked}`, exclude: CERTIFICATE, before: (page) => page.locator(CERTIFICATE).waitFor() },
  { name: "verdict: revoked, records disagree", url: `/verify/${UIDS.revokedMismatch}`, exclude: CERTIFICATE, before: (page) => page.locator(CERTIFICATE).waitFor() },
  { name: "verdict: tampered", url: `/verify/${UIDS.tampered}`, before: (page) => page.locator("[data-verdict=tampered]").waitFor() },
  { name: "verdict: pending", url: `/verify/${UIDS.pending}`, before: (page) => page.locator("[data-verdict=pending-chain]").waitFor() },
  { name: "verdict: not found", url: `/verify/${UIDS.notFound}`, before: (page) => page.locator("[data-verdict=not_found]").waitFor() },
  { name: "not a verdict: could not complete", url: `/verify/${UIDS.error}`, before: (page) => page.locator("[data-not-completed]").waitFor() },
  { name: "not a verdict: rate limited", url: `/verify/${UIDS.rateLimited}`, before: (page) => page.locator("[data-rate-limited]").waitFor() },
  // Student.
  { name: "student: my certificates", url: "/student/dashboard", role: "student", before: (page) => page.getByRole("main").getByRole("link").first().waitFor() },
  { name: "student: certificate", url: "/student/certificates/cert-1", role: "student", exclude: CERTIFICATE, before: (page) => page.locator(CERTIFICATE).waitFor(), widths: [375, 900, 1440] },
  { name: "student: revoked certificate", url: "/student/certificates/cert-2", role: "student", exclude: CERTIFICATE, before: (page) => page.locator(CERTIFICATE).waitFor() },
  { name: "student: history", url: "/student/history", role: "student", before: (page) => page.locator("[data-check]").first().waitFor() },
  { name: "student: corrections", url: "/student/corrections", role: "student", before: (page) => page.locator("[data-corrections-list]").waitFor(), widths: [375, 900, 1440] },
  {
    name: "student: request a correction", url: "/student/corrections", role: "student",
    before: async (page) => {
      await page.locator("[data-corrections-list]").waitFor();
      await page.getByRole("button", { name: "Request a correction" }).click();
      await page.getByTestId("correction-request-dialog").waitFor();
    },
  },
  { name: "student: notifications", url: "/student/notifications", role: "student", before: (page) => page.locator("[data-notifications-list]").waitFor() },
  { name: "student: profile", url: "/student/profile", role: "student", before: (page) => page.getByRole("switch").waitFor() },
  // Employer.
  {
    name: "employer: verify, revoked", url: "/employer/dashboard", role: "employer", exclude: CERTIFICATE, widths: [375, 900, 1440],
    before: async (page) => {
      await page.getByLabel("Certificate ID").fill(UIDS.revoked);
      await page.getByRole("button", { name: "Verify", exact: true }).click();
      await page.locator(CERTIFICATE).waitFor();
    },
  },
  {
    name: "employer: bulk, results", url: "/employer/bulk", role: "employer", widths: [375, 900, 1440],
    before: async (page) => {
      await page.getByLabel("Certificate IDs").fill(`${Object.values(UIDS).join("\n")}\n55555555-0000-4000-8000-00000000001`);
      await page.getByRole("button", { name: /^Verify all/ }).click();
      await page.getByRole("button", { name: /^Verify all/ }).waitFor();
    },
  },
  { name: "employer: history", url: "/employer/history", role: "employer", before: (page) => page.locator("[data-check]").first().waitFor() },
  {
    name: "employer: reports", url: "/employer/reports", role: "employer",
    before: async (page) => {
      await page.getByTestId("employer-report-summary").waitFor();
      await page.getByText("Show as a table").click();
    },
  },
  // Institution: the overview, a table page, its forms, and the editor.
  { name: "institution overview", url: "/institution/dashboard", role: "institution", wallet: {}, before: (page) => page.locator("[data-wallet-state=ready]").waitFor() },
  { name: "institution overview, wrong network", url: "/institution/dashboard", role: "institution", wallet: { chainId: "0x1" }, before: (page) => page.locator("[data-wallet-state=wrong_network]").waitFor() },
  { name: "students (table)", url: "/institution/students", role: "institution", before: (page) => page.locator("[data-student-row]").first().waitFor() },
  {
    name: "add a student (form with errors)", url: "/institution/students", role: "institution",
    before: async (page) => {
      await page.getByRole("button", { name: "Add student" }).click();
      await page.getByTestId("student-add-drawer").getByRole("button", { name: "Add student" }).click();
      await page.getByText("Enter the student number.").waitFor();
    },
  },
  {
    name: "edit a student (dialog)", url: "/institution/students", role: "institution",
    before: async (page) => {
      await page.getByRole("button", { name: "Edit Nadia Bhunjun", exact: true }).click();
      await page.getByTestId("student-edit-dialog").waitFor();
    },
  },
  {
    name: "certificates", url: "/institution/certificates", role: "institution", exclude: CERTIFICATE, widths: [375, 900, 1440],
    before: async (page) => {
      await page.locator("[data-certificate-row]").first().waitFor();
      await page.getByRole("button", { name: "Create and issue certificate" }).click();
      await page.getByText("Choose the student.").waitFor();
    },
  },
  {
    name: "certificates: revoke", url: "/institution/certificates", role: "institution", exclude: CERTIFICATE, include: "dialog[open]",
    before: async (page) => {
      await page.locator("[data-certificate-row=cert-1]").getByRole("button", { name: /^Revoke/ }).click();
      await page.getByTestId("revoke-dialog").getByRole("button", { name: "Revoke certificate" }).click();
      await page.getByText("Enter a reason for revoking this certificate.").waitFor();
    },
  },
  {
    name: "certificates: not recorded yet", url: "/institution/certificates", role: "institution", wallet: {}, exclude: CERTIFICATE, include: "dialog[open]",
    before: async (page) => {
      await page.locator("[data-certificate-row]").getByRole("button", { name: /^Retry on-chain step/ }).first().click();
      await page.getByTestId("on-chain-progress").getByRole("alert").waitFor();
    },
  },
  { name: "templates", url: "/institution/templates", role: "institution", exclude: CERTIFICATE, before: (page) => page.locator(CERTIFICATE).first().waitFor() },
  {
    name: "corrections, one open", url: "/institution/corrections", role: "institution", exclude: CERTIFICATE, widths: [375, 900, 1440],
    before: async (page) => {
      await page.locator("[data-correction-row]").first().getByRole("button", { name: /^Open/ }).click();
      await page.getByTestId("correction-detail").getByRole("button", { name: "Approve" }).click();
    },
  },
  { name: "verification activity", url: "/institution/verifications", role: "institution", before: (page) => page.locator("[data-check]").first().waitFor() },
  { name: "reports", url: "/institution/reports", role: "institution", before: (page) => page.getByText("1,284").waitFor() },
  {
    name: "profile", url: "/institution/profile", role: "institution",
    before: async (page) => { await page.getByRole("button", { name: "Add signatory" }).click(); await page.getByRole("heading", { name: "New signatory" }).waitFor(); await page.evaluate(() => window.scrollTo(0, 0)); },
  },
  { name: "staff", url: "/institution/staff", role: "institution", before: (page) => page.getByTestId("activity-item").first().waitFor() },
  { name: "institution notifications", url: "/institution/notifications", role: "institution", before: (page) => page.locator("[data-notifications-list]").waitFor() },
  { name: "staff account", url: "/staff/account", role: "institution_staff", before: (page) => page.getByRole("button", { name: "Change password" }).waitFor() },
  // Administrator.
  { name: "admin: overview", url: "/admin/dashboard", role: "admin", before: (page) => page.getByRole("link", { name: /^Review/ }).waitFor() },
  { name: "admin: institutions", url: "/admin/institutions", role: "admin", widths: [375, 900, 1440], before: (page) => page.locator("[data-institution-row]").first().waitFor() },
  {
    name: "admin: verify an institution", url: "/admin/institutions", role: "admin", include: "dialog[open]",
    before: async (page) => { await page.locator("[data-institution-row=inst-3]").getByRole("button", { name: /^Verify/ }).click(); await page.getByTestId("admin-action-dialog").waitFor(); },
  },
  { name: "admin: audit log", url: "/admin/audit-log", role: "admin", before: (page) => page.locator("[data-security-entry]").waitFor() },
  { name: "template editor", url: "/institution/templates/new?starter=classic", role: "institution", exclude: CERTIFICATE, before: (page) => page.locator("[data-testid=template-editor]").waitFor({ state: "attached" }) },
  {
    name: "notification panel", url: "/institution/students", role: "institution",
    before: async (page) => {
      await page.getByRole("button", { name: /^Notifications/ }).click();
      await page.locator("[data-notification-item]").first().waitFor();
    },
  },
];

// The charcoal navigation in all its forms, for every role: the sidebar, the rail, and the phone drawer.
const roleHomes: { role: Role; home: string }[] = [
  { role: "institution", home: "/institution/dashboard" },
  { role: "institution_staff", home: "/staff/students" },
  { role: "student", home: "/student/dashboard" },
  { role: "employer", home: "/employer/dashboard" },
  { role: "admin", home: "/admin/dashboard" },
];
views.push(...roleHomes.flatMap(({ role, home }): View[] => [
  { name: `navigation: ${role} sidebar`, url: home, role, include: "aside", widths: [1440], before: (page) => page.locator("aside[data-sidebar-state=expanded]").waitFor() },
  { name: `navigation: ${role} rail`, url: home, role, include: "aside", widths: [900], before: (page) => page.locator("aside[data-sidebar-state=rail]").waitFor() },
  { name: `navigation: ${role} phone menu`, url: home, role, include: "dialog[open]", widths: [375], before: (page) => page.getByRole("button", { name: "Open menu" }).click() },
]));

async function openView(page: Page, view: View) {
  await installMockApi(page, mockState(view.state));
  if (view.role) await signInAs(page, view.role, view.user);
  if (view.wallet) await installFakeWallet(page, view.wallet);
  await page.goto(view.url);
  await view.before?.(page);
}

test.describe("axe, WCAG 2.2 AA", () => {
  // Colours are checked as they end up, not in the middle of a transition.
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  for (const width of [375, 900, 1440]) {
    for (const view of views.filter((item) => (item.widths ?? [375, 1440]).includes(width))) {
      test(`${view.name} at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await openView(page, view);
        await page.evaluate(() => document.fonts.ready);
        const builder = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]);
        if (view.exclude) builder.exclude(view.exclude);
        if (view.include) builder.include(view.include);
        const { violations } = await builder.analyze();
        expect(violations.map((violation) => `${violation.id}: ${violation.help}\n  ${violation.nodes.slice(0, 4).map((node) => `${node.target.join(" ")} ${node.failureSummary?.split("\n").slice(1, 3).join(" ")}`).join("\n  ")}`)).toEqual([]);
      });
    }
  }
});

test.describe("nothing scrolls sideways at 375 px", () => {
  const pages: { url: string; role?: Role }[] = [
    ...["/", "/login", "/register/institution", "/register/employer", "/verify", ...Object.values(UIDS).map((uid) => `/verify/${uid}`)].map((url) => ({ url })),
    ...["/student/dashboard", "/student/certificates/cert-1", "/student/certificates/cert-2", "/student/history", "/student/corrections", "/student/notifications", "/student/profile"].map((url) => ({ url, role: "student" as const })),
    ...["/employer/dashboard", "/employer/bulk", "/employer/history", "/employer/reports"].map((url) => ({ url, role: "employer" as const })),
    ...["/institution/dashboard", "/institution/students", "/institution/certificates", "/institution/templates", "/institution/templates/new?starter=classic", "/institution/corrections?request=req-1", "/institution/verifications", "/institution/reports", "/institution/profile", "/institution/staff", "/institution/notifications"].map((url) => ({ url, role: "institution" as const })),
    ...["/staff/students", "/staff/account"].map((url) => ({ url, role: "institution_staff" as const })),
    ...["/admin/dashboard", "/admin/institutions", "/admin/audit-log"].map((url) => ({ url, role: "admin" as const })),
  ];
  for (const { url, role } of pages) {
    test(url, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await openView(page, { name: url, url, role });
      await page.waitForLoadState("networkidle");
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    });
  }
});
