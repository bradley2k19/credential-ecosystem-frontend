import { test, type Page } from "@playwright/test";
import path from "path";
import { installFakeWallet, installMockApi, mockState, refuseCamera, OTHER_WALLET, signInAs, UIDS, WALLET, type MockState, type Role } from "./support/mockApi";

/**
 * Takes the documentation screenshots, with mocked API data: docs/screenshots/<role>/<page>-<width>.png at 375, 768
 * and 1440 px (768 for key pages only). It checks nothing and is skipped unless SCREENSHOT_DIR is set, e.g.
 * SCREENSHOT_DIR=docs/screenshots. SCREENSHOT_ONLY limits it to names matching a pattern ("^public/verify").
 */
const outputDir = process.env.SCREENSHOT_DIR ?? "";
const only = new RegExp(process.env.SCREENSHOT_ONLY ?? ".");
const widths = (process.env.SCREENSHOT_WIDTHS ?? "375,768,1440").split(",").map(Number);

interface Shot {
  name: string;
  url: string;
  role?: Role;
  /** Also at 768 px. */
  key?: boolean;
  state?: Partial<MockState>;
  user?: Record<string, unknown>;
  wallet?: Parameters<typeof installFakeWallet>[1];
  before?: (page: Page) => Promise<void>;
  /** Only the window, for dialogs: a full page would show what is behind them as well. */
  windowOnly?: boolean;
}

/** Adds a student, which ends with their sign-in details shown once. */
async function addStudent(page: Page) {
  await page.getByRole("button", { name: "Add student" }).click();
  const drawer = page.getByTestId("student-add-drawer");
  await drawer.getByLabel("Full name").fill("Anousha Beeharry");
  await drawer.getByLabel("Student number").fill("EU-2026-0413");
  await drawer.getByLabel("Login email").fill("anousha.b@student.example.test");
  await drawer.getByLabel("Programme").fill("Software Engineering");
  await drawer.getByLabel("Enrolment year").fill("2026");
  await drawer.getByRole("button", { name: "Add student" }).click();
  await page.getByTestId("student-temporary-password").waitFor();
}

const shots: Shot[] = [
  // Public pages.
  { name: "public/home", url: "/", key: true },
  { name: "public/no-such-page", url: "/no-such-page" },
  { name: "public/login", url: "/login", key: true },
  {
    name: "public/login-rate-limited", url: "/login", state: { loginRateLimited: true },
    before: async (page) => {
      await page.getByLabel("Email").fill("registry@example.test");
      await page.getByLabel("Password", { exact: true }).fill("wrong password");
      await page.getByRole("button", { name: "Sign in" }).click();
      await page.getByRole("alert").filter({ hasText: "Too many attempts" }).waitFor();
    },
  },
  { name: "public/register-institution", url: "/register/institution", key: true },
  {
    name: "public/register-institution-problems", url: "/register/institution",
    before: async (page) => {
      await page.getByLabel("Email", { exact: true }).fill("registry@example.test");
      await page.getByLabel("Password", { exact: true }).fill("a long password");
      await page.getByLabel("Institution name").fill("Example University");
      await page.getByLabel("Address").fill("La Tour Koenig, Pointe-aux-Sables, Mauritius");
      await page.getByLabel("Contact email").fill("registrar@example.test");
      await page.getByRole("button", { name: "Register institution" }).click();
      await page.getByRole("alert").filter({ hasText: "There is 1 problem" }).waitFor();
    },
  },
  {
    name: "public/register-institution-done", url: "/register/institution", key: true,
    before: async (page) => {
      for (const [label, value] of Object.entries({ Email: "registry@example.test", Password: "a long password", "Institution name": "Example University", "Registration number": "REG-0412", Address: "Pointe-aux-Sables, Mauritius", "Contact email": "registrar@example.test" })) {
        await page.getByLabel(label, { exact: true }).fill(value);
      }
      await page.getByRole("button", { name: "Register institution" }).click();
      await page.locator("[data-registered]").waitFor();
    },
  },
  { name: "public/register-employer", url: "/register/employer" },
  { name: "public/change-password", url: "/change-password", role: "student", user: { mustChangePassword: true } },
  { name: "public/verify", url: "/verify", key: true },
  {
    name: "public/verify-scanner", url: "/verify",
    before: async (page) => {
      await refuseCamera(page);
      await page.getByRole("button", { name: "Scan the QR code" }).click();
      await page.getByTestId("qr-scanner-camera-message").filter({ hasText: "Camera access was blocked." }).waitFor();
    },
  },
  { name: "public/verify-valid", url: `/verify/${UIDS.valid}`, key: true },
  { name: "public/verify-revoked", url: `/verify/${UIDS.revoked}`, key: true },
  { name: "public/verify-revoked-mismatch", url: `/verify/${UIDS.revokedMismatch}` },
  { name: "public/verify-tampered", url: `/verify/${UIDS.tampered}`, key: true },
  { name: "public/verify-pending", url: `/verify/${UIDS.pending}` },
  { name: "public/verify-not-found", url: `/verify/${UIDS.notFound}` },
  { name: "public/verify-not-completed", url: `/verify/${UIDS.error}`, key: true },
  { name: "public/verify-rate-limited", url: `/verify/${UIDS.rateLimited}`, key: true },
  { name: "public/verify-loading", url: `/verify/${UIDS.valid}`, state: { hang: ["/api/verify/"] } },
  { name: "public/verify-invalid-link", url: "/verify/not-a-certificate-id" },

  // Student.
  { name: "student/dashboard", url: "/student/dashboard", role: "student", key: true },
  { name: "student/certificate", url: "/student/certificates/cert-1", role: "student", key: true },
  { name: "student/certificate-revoked", url: "/student/certificates/cert-2", role: "student" },
  { name: "student/history", url: "/student/history", role: "student" },
  { name: "student/certificate-being-recorded", url: "/student/certificates/cert-6", role: "student" },
  { name: "student/corrections", url: "/student/corrections", role: "student", key: true },
  {
    name: "student/correction-request", url: "/student/corrections", role: "student",
    before: async (page) => {
      await page.locator("[data-corrections-list]").waitFor();
      await page.getByRole("button", { name: "Request a correction" }).click();
      await page.getByLabel("What needs correcting").fill("The programme should read Data Analytics, not Data Science.");
    },
  },
  { name: "student/notifications", url: "/student/notifications", role: "student" },
  { name: "student/profile", url: "/student/profile", role: "student" },

  // Employer.
  { name: "employer/verify", url: "/employer/dashboard", role: "employer" },
  {
    name: "employer/verify-revoked", url: "/employer/dashboard", role: "employer", key: true,
    before: async (page) => {
      await page.getByLabel("Certificate ID").fill(UIDS.revoked);
      await page.getByRole("button", { name: "Verify", exact: true }).click();
    },
  },
  {
    name: "employer/bulk", url: "/employer/bulk", role: "employer",
    before: async (page) => {
      await page.getByLabel("Certificate IDs").fill(Object.values(UIDS).join("\n"));
      await page.getByRole("button", { name: /^Verify all/ }).click();
      await page.getByTestId("bulk-result-row").first().waitFor();
    },
  },
  { name: "employer/history", url: "/employer/history", role: "employer" },
  { name: "employer/reports", url: "/employer/reports", role: "employer" },

  // Institution.
  { name: "institution/overview", url: "/institution/dashboard", role: "institution", key: true, wallet: {} },
  { name: "institution/overview-wrong-network", url: "/institution/dashboard", role: "institution", wallet: { chainId: "0x1" } },
  { name: "institution/overview-waiting-approval", url: "/institution/dashboard", role: "institution", wallet: {}, state: { issuerStatus: { hasWallet: true, isIssuer: false, walletAddress: WALLET }, corrections: [] } },
  { name: "institution/overview-different-account", url: "/institution/dashboard", role: "institution", wallet: { account: OTHER_WALLET } },
  { name: "institution/overview-no-wallet", url: "/institution/dashboard", role: "institution", state: { issuerStatus: { hasWallet: false, isIssuer: false, walletAddress: null } } },
  { name: "institution/students", url: "/institution/students", role: "institution", key: true },
  {
    name: "institution/notifications-panel", url: "/institution/dashboard", role: "institution", wallet: {}, windowOnly: true,
    before: async (page) => { await page.getByRole("button", { name: /^Notifications/ }).click(); await page.locator("[data-notification-item]").first().waitFor(); },
  },
  {
    name: "institution/students-add", url: "/institution/students", role: "institution", windowOnly: true,
    before: async (page) => {
      await page.getByRole("button", { name: "Add student" }).click();
      const drawer = page.getByTestId("student-add-drawer");
      await drawer.getByLabel("Full name").fill("Kavya Doorgakant");
      await drawer.getByLabel("Login email").fill("kavya.d@student");
      await drawer.getByRole("button", { name: "Add student" }).click();
    },
  },
  { name: "institution/students-slip", url: "/institution/students", role: "institution", before: addStudent },
  {
    name: "institution/students-edit", url: "/institution/students", role: "institution", windowOnly: true,
    before: async (page) => { await page.getByRole("button", { name: "Edit Nadia Bhunjun", exact: true }).click(); },
  },
  {
    name: "institution/students-no-match", url: "/institution/students", role: "institution",
    before: async (page) => {
      await page.getByLabel("Search students").fill("Ramdhin");
      await page.getByText("No students match").waitFor();
    },
  },
  { name: "institution/students-empty", url: "/institution/students", role: "institution", state: { students: [] } },
  { name: "institution/students-error", url: "/institution/students", role: "institution", state: { fail: ["/api/institutions/students"] } },
  { name: "institution/students-loading", url: "/institution/students", role: "institution", state: { hang: ["/api/institutions/students"] } },
  { name: "institution/certificates", url: "/institution/certificates", role: "institution", key: true },
  {
    name: "institution/certificates-revoke", url: "/institution/certificates", role: "institution", windowOnly: true,
    before: async (page) => {
      await page.locator("[data-certificate-row=cert-1]").getByRole("button", { name: /^Revoke/ }).click();
      await page.getByLabel("Reason for revocation").fill("Issued with the wrong programme name.");
    },
  },
  {
    name: "institution/certificates-not-recorded", url: "/institution/certificates", role: "institution", wallet: {}, windowOnly: true,
    before: async (page) => {
      await page.locator("[data-certificate-row]").getByRole("button", { name: /^Retry on-chain step/ }).first().click();
      await page.getByTestId("on-chain-progress").getByRole("alert").waitFor();
    },
  },
  { name: "institution/templates", url: "/institution/templates", role: "institution", key: true },
  { name: "institution/template-editor", url: "/institution/templates/new?starter=classic", role: "institution" },
  {
    name: "institution/corrections", url: "/institution/corrections", role: "institution", key: true,
    before: async (page) => {
      await page.locator("[data-correction-row]").first().getByRole("button", { name: /^Open/ }).click();
      await page.getByTestId("correction-detail").locator("[data-certificate-page]").waitFor();
    },
  },
  { name: "institution/verifications", url: "/institution/verifications", role: "institution" },
  { name: "institution/reports", url: "/institution/reports", role: "institution" },
  { name: "institution/profile", url: "/institution/profile", role: "institution" },
  { name: "institution/staff", url: "/institution/staff", role: "institution" },
  { name: "institution/notifications", url: "/institution/notifications", role: "institution" },

  // The style guide (development server only).
  ...(process.env.SCREENSHOT_DESIGN_SYSTEM ? [{ name: "design-system/style-guide", url: "/design-system" }] : []),

  // The navigation of each role: the sidebar (1440), and the phone menu (375). Their page contents may not be migrated yet.
  ...([["institution", "institution", "/institution/dashboard"], ["staff", "institution_staff", "/staff/students"], ["student", "student", "/student/dashboard"], ["employer", "employer", "/employer/dashboard"], ["admin", "admin", "/admin/dashboard"]] as const).map(([folder, role, url]): Shot => ({
    name: `${folder}/navigation`, url, role, windowOnly: true,
    before: async (page) => {
      const menu = page.getByRole("button", { name: "Open menu" });
      if (await menu.isVisible()) await menu.click();
    },
  })),

  // Institution staff.
  { name: "staff/students", url: "/staff/students", role: "institution_staff" },
  { name: "staff/account", url: "/staff/account", role: "institution_staff" },

  // Administrator.
  { name: "admin/overview", url: "/admin/dashboard", role: "admin", key: true },
  { name: "admin/institutions", url: "/admin/institutions", role: "admin", key: true },
  {
    name: "admin/institutions-verify", url: "/admin/institutions", role: "admin", windowOnly: true,
    before: async (page) => { await page.locator("[data-institution-row=inst-3]").getByRole("button", { name: /^Verify/ }).click(); },
  },
  { name: "admin/audit-log", url: "/admin/audit-log", role: "admin" },
];

// Without scroll bars: a full-page screenshot removes them, which would leave the page 15 px wider than the picture.
// With reduced motion, every picture shows the page in its final state, wherever it would be scrolled to.
test.use({ colorScheme: "light", contextOptions: { reducedMotion: "reduce" }, launchOptions: { args: ["--hide-scrollbars"] } });

test.describe("documentation screenshots", () => {
  test.skip(!outputDir, "Set SCREENSHOT_DIR to take the documentation screenshots.");
  for (const shot of shots.filter((item) => only.test(item.name))) {
    test(shot.name, async ({ page }) => {
      const state = mockState(shot.state);
      await installMockApi(page, state);
      if (shot.role) await signInAs(page, shot.role, shot.user);
      if (shot.wallet) await installFakeWallet(page, shot.wallet);
      for (const width of widths) {
        if (width === 768 && !shot.key) continue;
        await page.setViewportSize({ width, height: width === 375 ? 812 : 900 });
        await page.goto(shot.url);
        await shot.before?.(page);
        if (!shot.state?.hang) await page.waitForLoadState("networkidle");
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(500);
        // The sidebar fills the window, not the page: a window as tall as the page shows it as people see it.
        if (shot.role && !shot.windowOnly) {
          const height = await page.evaluate(() => document.documentElement.scrollHeight);
          if (height > page.viewportSize()!.height) await page.setViewportSize({ width, height });
        }
        await page.screenshot({ path: path.join(outputDir, `${shot.name}-${width}.png`), fullPage: !shot.windowOnly, animations: "disabled", timeout: 90_000 });
      }
    });
  }
});
