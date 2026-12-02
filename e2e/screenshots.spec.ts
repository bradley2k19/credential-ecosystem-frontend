import { test, type Page } from "@playwright/test";
import path from "path";
import { installFakeWallet, installMockApi, mockState, signInAs, UIDS, type MockState, type Role } from "./support/mockApi";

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
}

const shots: Shot[] = [
  // Public pages.
  { name: "public/home", url: "/", key: true },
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
  { name: "public/register-institution", url: "/register/institution" },
  { name: "public/register-employer", url: "/register/employer" },
  { name: "public/change-password", url: "/change-password", role: "student", user: { mustChangePassword: true } },
  { name: "public/verify", url: "/verify", key: true },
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
  { name: "student/certificate", url: "/student/certificates/cert-1", role: "student" },
  { name: "student/certificate-revoked", url: "/student/certificates/cert-2", role: "student" },
  { name: "student/history", url: "/student/history", role: "student" },
  { name: "student/corrections", url: "/student/corrections", role: "student" },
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
  { name: "institution/overview-no-wallet", url: "/institution/dashboard", role: "institution", state: { issuerStatus: { hasWallet: false, isIssuer: false, walletAddress: null } } },
  { name: "institution/students", url: "/institution/students", role: "institution", key: true },
  { name: "institution/certificates", url: "/institution/certificates", role: "institution" },
  { name: "institution/templates", url: "/institution/templates", role: "institution" },
  { name: "institution/template-editor", url: "/institution/templates/new?starter=classic", role: "institution" },
  { name: "institution/corrections", url: "/institution/corrections", role: "institution" },
  { name: "institution/verifications", url: "/institution/verifications", role: "institution" },
  { name: "institution/reports", url: "/institution/reports", role: "institution" },
  { name: "institution/profile", url: "/institution/profile", role: "institution" },
  { name: "institution/staff", url: "/institution/staff", role: "institution" },
  { name: "institution/notifications", url: "/institution/notifications", role: "institution" },

  // Institution staff.
  { name: "staff/students", url: "/staff/students", role: "institution_staff" },
  { name: "staff/account", url: "/staff/account", role: "institution_staff" },

  // Administrator.
  { name: "admin/overview", url: "/admin/dashboard", role: "admin" },
  { name: "admin/institutions", url: "/admin/institutions", role: "admin" },
  { name: "admin/audit-log", url: "/admin/audit-log", role: "admin" },
];

// Without scroll bars: a full-page screenshot removes them, which would leave the page 15 px wider than the picture.
test.use({ colorScheme: "light", launchOptions: { args: ["--hide-scrollbars"] } });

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
        await page.screenshot({ path: path.join(outputDir, `${shot.name}-${width}.png`), fullPage: true, animations: "disabled" });
      }
    });
  }
});
