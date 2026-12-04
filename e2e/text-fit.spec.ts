import { expect, test, type Page } from "@playwright/test";
import { UIDS } from "./support/mockApi";
import { findCutText } from "./support/textFit";
import { openView, views, type View } from "./support/views";

/**
 * No text is cut off, on any page, at the four widths the owner checks: 1440, 1024, 768 and 390 px. Each view is checked twice:
 * with the usual sample content, and with names, numbers and titles as long as they can reasonably get. Every API call is
 * answered in the browser; run against any running frontend.
 */

const WIDTHS = [1440, 1024, 768, 390];
const CERTIFICATE = "[data-certificate-page]";

/** Waits until the layout has followed the new width: the sidebar changes its form, and drawings are scaled again. */
async function settled(page: Page) {
  const shape = () => page.evaluate(() => [...document.querySelectorAll("aside, main, main *")].slice(0, 400).map((element) => Math.round(element.getBoundingClientRect().width)).join());
  let before = "";
  for (let calm = 0; calm < 3;) {
    await page.waitForTimeout(80);
    const now = await shape();
    calm = now === before ? calm + 1 : 0;
    before = now;
  }
}

const verify = (uid: string, verdict: string) => async (page: Page) => {
  await page.getByLabel("Certificate ID").fill(uid);
  await page.getByRole("button", { name: "Verify", exact: true }).click();
  await page.locator(`[data-verdict=${verdict}]`).waitFor();
};

// What the accessibility checks do not open.
const more: View[] = [
  { name: "employer: verify", url: "/employer/dashboard", role: "employer" },
  { name: "employer: verify, valid", url: "/employer/dashboard", role: "employer", before: verify(UIDS.valid, "valid") },
  { name: "employer: verify, records disagree", url: "/employer/dashboard", role: "employer", before: verify(UIDS.revokedMismatch, "revoked") },
  { name: "employer: verify, tampered", url: "/employer/dashboard", role: "employer", before: verify(UIDS.tampered, "tampered") },
  { name: "employer: verify, pending", url: "/employer/dashboard", role: "employer", before: verify(UIDS.pending, "pending-chain") },
  { name: "employer: verify, not found", url: "/employer/dashboard", role: "employer", before: verify(UIDS.notFound, "not_found") },
  { name: "institution overview, no wallet", url: "/institution/dashboard", role: "institution", before: (page) => page.locator("[data-wallet-state=no_extension]").waitFor() },
  { name: "staff: students", url: "/staff/students", role: "institution_staff", before: (page) => page.locator("[data-student-row]").first().waitFor() },
  { name: "template editor, an existing one", url: "/institution/templates/tpl-1", role: "institution" },
];

test("the check itself finds text that is cut", async ({ page }) => {
  const styles = "font: 20px/20px Arial; width: 120px; margin: 20px;";
  const cases: Record<string, string> = {
    "ends in an ellipsis": `<p style="${styles} overflow: hidden; text-overflow: ellipsis; white-space: nowrap">A name that is far too long</p>`,
    "cut above or below": `<p style="${styles} line-height: 12px; overflow: hidden">gjpqy</p>`,
    "cut by a mask": `<p style="${styles} clip-path: inset(6px 0px)">gjpqy</p>`,
    "cut at the side": `<div style="${styles} overflow-x: auto"><p style="width: 300px">Somewhere beyond the right edge of it</p></div>`,
    "larger than its box": `<button style="${styles} white-space: nowrap; padding: 0">A button that is too small</button>`,
    "does not fit its field": `<input name="certificateUid" style="${styles}" value="2b81d0e4-77c1-4f93-9a2d-03be1c2d3e4f">`,
    "beyond the window": `<p style="${styles} white-space: nowrap; margin-left: calc(100vw - 60px)">Out of the window</p>`,
  };
  for (const [problem, html] of Object.entries(cases)) {
    await page.setContent(`<!doctype html><body>${html}</body>`);
    expect((await page.evaluate(findCutText)).join(" | "), problem).toContain(problem);
  }
  await page.setContent(`<!doctype html><body><p style="${styles} overflow: hidden">Text that wraps and fits</p><input style="font: 14px Arial; width: 300px" value="It fits"></body>`);
  expect(await page.evaluate(findCutText)).toEqual([]);
});

test.describe("no text is cut off", () => {
  // Masks and counters are checked as they end up. The masks stay in place without motion, so they are still checked.
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  for (const longTexts of [false, true]) {
    for (const view of [...views, ...more]) {
      // A long signed-out page is the same with long data.
      if (longTexts && !view.role && !view.url.startsWith("/verify/")) continue;
      test(`${view.name}${longTexts ? ", long texts" : ""}`, async ({ page }) => {
        test.setTimeout(90_000);
        // A view that exists at one width only (the phone menu, the rail) is checked there.
        const only = view.widths?.length === 1 ? view.widths[0] : undefined;
        await page.setViewportSize({ width: only ?? 1440, height: 900 });
        await openView(page, { ...view, state: { ...view.state, longTexts } });
        await page.waitForLoadState("networkidle");
        if (view.exclude && !view.include) await page.locator(CERTIFICATE).first().waitFor({ state: "attached" });
        await page.evaluate(() => document.fonts.ready);
        const problems: string[] = [];
        for (const width of only ? [only === 375 ? 390 : only] : WIDTHS) {
          await page.setViewportSize({ width, height: 900 });
          if (view.reopen && width !== WIDTHS[0]) {
            await page.goto(view.url);
            await view.before?.(page);
          }
          await settled(page);
          problems.push(...(await page.evaluate(findCutText)).map((problem) => `${width} px: ${problem}`));
        }
        expect(problems).toEqual([]);
      });
    }
  }
});
