import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { UIDS, type Role } from "./support/mockApi";
import { openView, views } from "./support/views";

/**
 * Automatic accessibility checks (axe, WCAG 2.2 A and AA) and the "no sideways scroll at 375 px" rule. Every API call is
 * answered in the browser; run against any running frontend. Axe finds only part of the problems: keyboard use and
 * focus are covered in redesign.spec.ts.
 */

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
