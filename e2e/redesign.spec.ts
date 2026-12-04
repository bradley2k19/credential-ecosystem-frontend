import { expect, test, type Locator, type Page } from "@playwright/test";
import { installFakeWallet, installMockApi, mockState, OTHER_WALLET, refuseCamera, signInAs, UIDS, WALLET, type MockState, type Role } from "./support/mockApi";

/**
 * Behaviour the redesign must keep or add: verification results that cannot be mistaken for each other (or for a check
 * that did not finish), the public pages, the sidebar's order of precedence, the wallet states, and the pages of every role.
 * Every API call is answered in the browser; run against any running frontend. The style guide check needs a production build.
 */

async function open(page: Page, url: string, { role, state = mockState() }: { role?: Role; state?: MockState } = {}) {
  await installMockApi(page, state);
  if (role) await signInAs(page, role);
  await page.goto(url);
  return state;
}

const verifyCalls = (state: MockState) => state.calls.filter((call) => call.path.startsWith("/api/verify/"));

test.describe("the style guide", () => {
  test("/design-system does not exist in a production build", async ({ page }) => {
    const response = await page.goto("/design-system");
    const isDevelopment = await page.evaluate(() => Boolean(document.querySelector("nextjs-portal")));
    test.skip(isDevelopment, "The development server serves the style guide on purpose. Run this against `npm run build && npm start`.");
    expect(response!.status()).toBe(404);
    await expect(page.getByText("Testamur design system")).toHaveCount(0);
  });
});

test.describe("verification results", () => {
  const drawing = (page: Page) => page.locator("[data-certificate-page], [data-certificate-skeleton]");

  test("valid: the verdict, the details, the drawing and the authoritative note, without any download", async ({ page }) => {
    await open(page, `/verify/${UIDS.valid}`);
    await expect(page.getByRole("heading", { level: 1, name: "Valid certificate" })).toBeVisible();
    await expect(page.getByText(`Certificate ID checked: ${UIDS.valid}`)).toBeVisible();
    for (const value of ["EU-2022-0931", "Bachelor of Science (Honours)", "Software Engineering", "First Class Honours", "14 July 2026"]) await expect(page.locator("dd", { hasText: value })).toBeVisible();
    await expect(page.locator("[data-certificate-page]")).toBeVisible();
    await expect(page.locator("[data-authoritative-note]")).toHaveText("This is how the certificate was issued. Only the verification result above is authoritative. If you were given a printed or digital copy, compare it with this one.");
    await expect(page.getByRole("button", { name: /download|print/i })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /download|print/i })).toHaveCount(0);

    // Enlarge opens a dialog; Escape closes it and returns to the button.
    await page.getByRole("button", { name: "Enlarge" }).click();
    await expect(page.getByRole("dialog")).toContainText("Certificate as issued by Example University");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Enlarge" })).toBeFocused();
  });

  for (const [name, uid, line] of [
    ["confirmed on the blockchain", UIDS.revoked, "Revocation confirmed on the blockchain."],
    ["not yet on the blockchain", UIDS.revokedPending, "Recorded by the issuer; blockchain confirmation is pending."],
    ["with records that disagree", UIDS.revokedMismatch, "The issuer’s records and the blockchain disagree; treat it as revoked."],
  ] as const) {
    test(`revoked, ${name}: the reason, the blockchain line and the stamp over the drawing`, async ({ page }) => {
      await open(page, `/verify/${uid}`);
      await expect(page.getByRole("heading", { level: 1, name: "Revoked certificate" })).toBeVisible();
      await expect(page.getByText(line)).toBeVisible();
      await expect(page.getByText(uid === UIDS.revokedMismatch ? "No reason was given." : "Issued with the wrong programme name.")).toBeVisible();
      await expect(page.locator("[data-certificate-page]")).toBeVisible();
      // The stamp belongs to the page, never to the certificate's own markup.
      await expect(page.locator("[data-revoked-stamp]")).toHaveText("REVOKED");
      await expect(page.locator("[data-certificate-page] [data-revoked-stamp]")).toHaveCount(0);
    });
  }

  test("tampered: the warning and the checked ID, never any detail or drawing, even if the server sent them", async ({ page }) => {
    const state = mockState();
    await installMockApi(page, state);
    await page.route(`**/api/verify/${UIDS.tampered}**`, (route) => route.fulfill({
      json: {
        result: "tampered",
        certificate: { certificateUid: UIDS.tampered, studentName: "Altered Name", studentNumber: "X", certificateType: "Altered Degree", programName: "Altered", issueDate: "2026-07-14T00:00:00.000Z", institutionName: "Altered University" },
        render: { snapshot: { design: {} }, data: {} },
      },
      headers: { "access-control-allow-origin": "*" },
    }));
    await page.goto(`/verify/${UIDS.tampered}`);
    await expect(page.getByRole("heading", { level: 1, name: "Do not trust this certificate" })).toBeVisible();
    await expect(page.getByRole("alert").filter({ hasText: "Data integrity warning" })).toContainText("Its contents may have been altered after issue.");
    await expect(page.getByText(`Certificate ID checked: ${UIDS.tampered}`)).toBeVisible();
    await page.waitForTimeout(500);
    await expect(drawing(page)).toHaveCount(0);
    await expect(page.getByText(/Altered (Name|Degree|University)/)).toHaveCount(0);
    await expect(page.locator("dl")).toHaveCount(0);
  });

  test("pending: the details without classification, no drawing, and checking again by hand", async ({ page }) => {
    const state = await open(page, `/verify/${UIDS.pending}`);
    await expect(page.getByRole("heading", { level: 1, name: "Not yet confirmed" })).toBeVisible();
    await expect(page.locator("dd", { hasText: "Jean-Luc Moutou" })).toBeVisible();
    await expect(page.getByText("Classification")).toHaveCount(0);
    await expect(drawing(page)).toHaveCount(0);
    await page.getByRole("button", { name: "Check again" }).click();
    await expect.poll(() => verifyCalls(state).length).toBeGreaterThanOrEqual(2);
    await expect(page.getByRole("heading", { level: 1, name: "Not yet confirmed" })).toBeVisible();
  });

  test("not found: another ID can be tried at once, and the old verdict never stays next to the new ID", async ({ page }) => {
    await open(page, `/verify/${UIDS.notFound}`);
    await expect(page.getByRole("heading", { level: 1, name: "No certificate with this ID" })).toBeVisible();
    await expect(drawing(page)).toHaveCount(0);

    // The next answer takes a while: meanwhile the page is checking, not still saying "no certificate".
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => { release = resolve; });
    await page.route(`**/api/verify/${UIDS.valid}**`, async (route) => { await held; await route.fallback(); });
    await page.getByLabel("Certificate ID").fill(UIDS.valid);
    await page.getByRole("button", { name: "Verify", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Checking the certificate…" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "No certificate with this ID" })).toHaveCount(0);
    release();
    await expect(page.getByRole("heading", { level: 1, name: "Valid certificate" })).toBeVisible();
  });

  test("could not complete: not a verdict, says nothing about the certificate, and is retried only by hand", async ({ page }) => {
    const state = await open(page, `/verify/${UIDS.error}`);
    const box = page.locator("[data-not-completed]");
    await expect(box).toContainText("The check did not finish");
    await expect(box).toContainText("This tells you nothing about the certificate, good or bad.");
    await expect(page.locator("[data-verdict]")).toHaveCount(0);
    await expect(box).not.toContainText(/invalid|not found|revoked|fake|genuine/i);
    const before = verifyCalls(state).length;
    await page.waitForTimeout(1500);
    expect(verifyCalls(state)).toHaveLength(before);
    await box.getByRole("button", { name: "Try the check again" }).click();
    await expect.poll(() => verifyCalls(state).length).toBe(before + 1);
    await expect(box).toBeVisible();
  });

  test("rate limited: shows the wait, never retries by itself, and offers the button once the wait is over", async ({ page }) => {
    const state = mockState({ rateLimitSeconds: 4 });
    await open(page, `/verify/${UIDS.rateLimited}`, { state });
    const box = page.locator("[data-rate-limited]");
    await expect(box).toContainText("Please wait before checking again");
    await expect(box).toContainText("This tells you nothing about the certificate.");
    await expect(box).toContainText("We will not retry on our own.");
    await expect(page.locator("[data-verdict]")).toHaveCount(0);
    await expect(box.getByRole("button", { name: /^Check again at \d\d:\d\d$/ })).toBeDisabled();
    const before = verifyCalls(state).length;
    await expect(box.getByRole("button", { name: "Check again", exact: true })).toBeEnabled({ timeout: 8000 });
    expect(verifyCalls(state), "nothing was sent while waiting").toHaveLength(before);
  });

  test("a link without a valid ID checks nothing and offers the form", async ({ page }) => {
    const state = await open(page, "/verify/not-a-certificate-id");
    await expect(page.getByRole("heading", { name: "This link has no valid certificate ID" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Certificate ID" })).toBeVisible();
    expect(verifyCalls(state)).toHaveLength(0);
  });

  test("when the certificate cannot be drawn, the verdict stays", async ({ page }) => {
    await installMockApi(page, mockState());
    await page.route(`**/api/verify/${UIDS.valid}**`, (route) => route.fulfill({
      json: {
        result: "valid",
        certificate: { certificateUid: UIDS.valid, studentName: "Aisha Ramdin", studentNumber: "EU-2023-0188", certificateType: "Diploma", programName: "Computer Science", issueDate: "2026-07-14T00:00:00.000Z", institutionName: "Example University" },
        render: { snapshot: null, data: null },
      },
      headers: { "access-control-allow-origin": "*" },
    }));
    await page.goto(`/verify/${UIDS.valid}`);
    await expect(page.locator("[data-certificate-unavailable]")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "Valid certificate" })).toBeVisible();
    await expect(page.locator("dd", { hasText: "Aisha Ramdin" })).toBeVisible();
  });
});

test.describe("starting a check", () => {
  const typed = `  ${UIDS.valid.toUpperCase()} `;

  test("home: an ID typed in capitals finds the certificate; one that cannot be an ID is explained first", async ({ page }) => {
    const state = await open(page, "/");
    const form = page.getByRole("search", { name: "Verify a certificate" });
    const input = form.getByLabel("Certificate ID");
    await form.getByRole("button", { name: "Check it" }).click();
    await expect(form.getByText("Enter a certificate ID to verify.")).toBeVisible();
    await expect(input).toBeFocused();
    await input.fill("CERT-7F3A");
    await input.press("Enter");
    await expect(form.getByText("That doesn't look like a certificate ID.")).toBeVisible();
    await expect(input).toHaveAttribute("aria-invalid", "true");
    expect(verifyCalls(state)).toHaveLength(0);

    await input.fill(typed);
    await expect(input).not.toHaveAttribute("aria-invalid", "true");
    await input.press("Enter");
    await page.waitForURL(`**/verify/${UIDS.valid}`);
    await expect(page.getByRole("heading", { level: 1, name: "Valid certificate" })).toBeVisible();
  });

  test("home on a phone: the camera first, then typing the ID, then the ways to get started", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, "/");
    const start = page.getByRole("navigation", { name: "Get started" });
    await expect(start.getByRole("link")).toHaveCount(3);
    await expect(start.getByRole("link", { name: "We hire graduates" })).toHaveAttribute("href", "/register/employer");
    await refuseCamera(page);
    await page.getByRole("button", { name: "Scan the QR code" }).click();
    await expect(page.getByRole("dialog", { name: "Scan the QR code" })).toBeVisible();
    await page.getByRole("button", { name: "Close scanner" }).click();
    await expect(page.getByRole("button", { name: "Scan the QR code" })).toBeFocused();

    // The menu needs no JavaScript of its own.
    const menu = page.getByRole("banner").getByRole("navigation", { name: "Main" });
    await expect(menu).toBeHidden();
    await page.getByRole("banner").locator("summary").click();
    await expect(menu.getByRole("link")).toHaveText(["Verify a certificate", "Register an institution", "Register as an employer", "Sign in"]);

    await page.getByRole("link", { name: "Type the certificate ID" }).click();
    await page.waitForURL("**/verify");
    await expect(page.getByLabel("Certificate ID")).toBeVisible();
  });

  test("a result link in capitals asks the server for the ID as it is stored", async ({ page }) => {
    const state = await open(page, `/verify/${UIDS.valid.toUpperCase()}`);
    await expect(page.getByRole("heading", { level: 1, name: "Valid certificate" })).toBeVisible();
    expect(new Set(verifyCalls(state).map((call) => call.path))).toEqual(new Set([`/api/verify/${UIDS.valid}`]));
  });
});

test.describe("registering", () => {
  async function fill(page: Page, values: Record<string, string>) {
    for (const [label, value] of Object.entries(values)) await page.getByLabel(label, { exact: true }).fill(value);
  }
  const institution = { Email: "registry@example.test", Password: "a long password", "Institution name": "Example University", "Registration number": "REG-0412", Address: "Pointe-aux-Sables, Mauritius", "Contact email": "registrar@example.test" };
  const registrations = (state: MockState) => state.calls.filter((call) => call.path.startsWith("/api/auth/register/"));

  test("an institution: the problems are counted, each leads to its field, and what was typed stays", async ({ page }) => {
    const state = await open(page, "/register/institution");
    await fill(page, { ...institution, "Registration number": "", "Contact email": "registrar" });
    await page.getByRole("button", { name: "Register institution" }).click();
    const summary = page.getByRole("alert").filter({ hasText: "There are 2 problems with your registration" });
    await expect(summary).toBeFocused();
    await summary.getByRole("link", { name: "Enter the institution’s registration number." }).click();
    await expect(page.getByLabel("Registration number")).toBeFocused();
    await expect(page.getByLabel("Registration number")).toHaveAttribute("aria-invalid", "true");
    await page.getByLabel("Registration number").fill("REG-0412");
    await expect(page.getByRole("alert").filter({ hasText: "There is 1 problem with your registration" })).toBeVisible();
    await expect(page.getByLabel("Contact email")).toHaveValue("registrar");
    expect(registrations(state)).toHaveLength(0);
  });

  test("an institution: the server's refusals are explained, then it is registered and waits for verification", async ({ page }) => {
    const state = await open(page, "/register/institution");
    let refusal: { status: number; error: string } | null = { status: 409, error: "Email already registered" };
    await page.route("**/api/auth/register/institution", (route) => {
      if (!refusal || route.request().method() === "OPTIONS") return route.fallback();
      return route.fulfill({ status: refusal.status, json: { error: refusal.error }, headers: { "access-control-allow-origin": "*" } });
    });
    await fill(page, institution);
    const submit = page.getByRole("button", { name: "Register institution" });
    await submit.click();
    await expect(page.getByRole("alert").getByRole("link", { name: /already has an account/ })).toBeVisible();
    await expect(page.getByLabel("Email", { exact: true })).toHaveAttribute("aria-invalid", "true");

    refusal = { status: 500, error: "Failed to register institution" };
    await page.getByLabel("Email", { exact: true }).fill("another@example.test");
    await submit.click();
    await expect(page.locator("form").getByRole("alert")).toContainText("its registration number is already registered");

    refusal = null;
    await submit.click();
    const heading = page.getByRole("heading", { level: 1, name: "Welcome, Example University." });
    await expect(heading).toBeFocused();
    await expect(page.getByText("awaiting verification")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Register your institution" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Sign in and set up" })).toHaveAttribute("href", "/login");
    expect(registrations(state)).toHaveLength(1);
    expect(registrations(state)[0].body).toEqual({ email: "another@example.test", password: "a long password", name: "Example University", registrationNumber: "REG-0412", address: "Pointe-aux-Sables, Mauritius", contactEmail: "registrar@example.test" });
  });

  test("an employer: the account is ready at once", async ({ page }) => {
    const state = await open(page, "/register/employer");
    await fill(page, { "Work email": "talent@example.test", Password: "a long password", "Company name": "Island Software Ltd", "Registration number": "C07012345", Industry: "Information technology", "Contact email": "hr@example.test" });
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Welcome, Island Software Ltd." })).toBeFocused();
    await expect(page.getByText("Your account is ready.")).toBeVisible();
    await expect(page.getByText(/verification/i)).toHaveCount(0);
    expect(registrations(state)[0].body).toEqual({ email: "talent@example.test", password: "a long password", companyName: "Island Software Ltd", registrationNumber: "C07012345", industry: "Information technology", contactEmail: "hr@example.test" });
  });
});

test.describe("choosing your own password", () => {
  test("the rules are ticked while typing, and a problem moves to its field", async ({ page }) => {
    const state = mockState();
    await installMockApi(page, state);
    await signInAs(page, "student", { mustChangePassword: true });
    await page.goto("/change-password");
    const next = page.getByLabel("New password", { exact: true });
    const done = page.locator("li", { hasText: ": done" });
    await page.getByLabel("Temporary password", { exact: true }).fill("temporary-pass");
    await next.fill("temp");
    await expect(done).toHaveText(["Different from the temporary password: done"]);
    await next.fill("temporary-pass");
    await expect(done).toHaveText(["At least 8 characters: done"]);
    await next.fill("my own password");
    await expect(done).toHaveCount(2);
    await page.getByRole("button", { name: "Save and continue" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "do not match" })).toBeVisible();
    await expect(page.getByLabel("Confirm new password", { exact: true })).toBeFocused();
    expect(state.calls.filter((call) => call.path === "/api/auth/change-password")).toHaveLength(0);
  });
});

test.describe("the sidebar", () => {
  const sidebar = (page: Page) => page.locator("aside[data-sidebar-state]");
  const saved = (page: Page) => page.evaluate(() => localStorage.getItem("credential-ecosystem-ui:sidebar"));

  test("from 1024 px: expanded at first, and the choice is saved", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await open(page, "/institution/students", { role: "institution" });
    await expect(sidebar(page)).toHaveAttribute("data-sidebar-state", "expanded");
    await page.getByRole("button", { name: "Collapse sidebar" }).click();
    await expect(sidebar(page)).toHaveAttribute("data-sidebar-state", "rail");
    expect(await saved(page)).toBe("collapsed");
    await page.reload();
    await expect(sidebar(page)).toHaveAttribute("data-sidebar-state", "rail");
    // The rail names its icons, by mouse and by keyboard.
    await sidebar(page).getByRole("link", { name: "Reports" }).hover();
    await expect(page.locator("[data-shell-tooltip]")).toHaveText("Reports");
  });

  test("from 768 px: always the rail, whatever is saved; expanding lasts for the page and is not saved", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("credential-ecosystem-ui:sidebar", "expanded"));
    await page.setViewportSize({ width: 900, height: 800 });
    await open(page, "/institution/students", { role: "institution" });
    await expect(sidebar(page)).toHaveAttribute("data-sidebar-state", "rail");
    await page.getByRole("button", { name: "Expand sidebar" }).click();
    await expect(sidebar(page)).toHaveAttribute("data-sidebar-state", "expanded");
    await page.getByRole("button", { name: "Collapse sidebar" }).click();
    await page.getByRole("button", { name: "Expand sidebar" }).click();
    expect(await saved(page)).toBe("expanded");
    await sidebar(page).getByRole("link", { name: "Reports" }).click();
    await page.waitForURL("**/institution/reports");
    await expect(sidebar(page)).toHaveAttribute("data-sidebar-state", "rail");
  });

  test("in the template editor: the rail, and expanding it does not change the saved preference", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, "/institution/templates/new?starter=classic", { role: "institution" });
    await expect(sidebar(page)).toHaveAttribute("data-sidebar-state", "rail");
    await page.getByRole("button", { name: "Expand sidebar" }).click();
    await expect(sidebar(page)).toHaveAttribute("data-sidebar-state", "expanded");
    expect(await saved(page)).toBeNull();
    await page.goto("/institution/dashboard");
    await expect(sidebar(page)).toHaveAttribute("data-sidebar-state", "expanded");
  });

  test("below 768 px: a drawer that is closed at first, keeps focus, and closes on Escape and after navigation", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await open(page, "/institution/students", { role: "institution" });
    await expect(sidebar(page)).toBeHidden();
    const menu = page.getByRole("dialog", { name: "Institution navigation" });
    await expect(menu).toBeHidden();
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(menu).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
    await page.getByRole("button", { name: "Open menu" }).click();
    await menu.getByRole("link", { name: "Overview" }).click();
    await page.waitForURL("**/institution/dashboard");
    await expect(menu).toBeHidden();
    expect(await saved(page)).toBeNull();
  });

  const CHARCOAL = "rgb(21, 23, 28)";
  const PAPER = "rgb(243, 238, 228)";
  const BRASS_LIGHT = "rgb(217, 196, 155)";
  const DARK_RING = "rgb(46, 49, 56)";
  const background = (locator: Locator) => locator.evaluate((element) => getComputedStyle(element).backgroundColor);
  /** The focus ring of the focused element: its colour, and whether a scrolling parent cuts any of it off. */
  const focusRing = (page: Page) => page.evaluate(() => {
    const element = document.activeElement as HTMLElement;
    const style = getComputedStyle(element);
    const reach = Number.parseFloat(style.outlineWidth) + Number.parseFloat(style.outlineOffset);
    const box = element.getBoundingClientRect();
    let cutOff = false;
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
      if (!/(auto|scroll|hidden|clip)/.test(`${getComputedStyle(parent).overflowX}${getComputedStyle(parent).overflowY}`)) continue;
      const edge = parent.getBoundingClientRect();
      if (box.left - reach < edge.left - 0.5 || box.right + reach > edge.right + 0.5 || box.top - reach < edge.top - 0.5 || box.bottom + reach > edge.bottom + 0.5) cutOff = true;
    }
    return { name: element.getAttribute("aria-label") ?? element.textContent?.trim() ?? "", style: style.outlineStyle, width: style.outlineWidth, offset: style.outlineOffset, colour: style.outlineColor, cutOff };
  });
  const brassRing = { style: "solid", width: "2px", offset: "2px", colour: BRASS_LIGHT, cutOff: false };

  for (const [form, width] of [["expanded", 1280], ["rail", 900]] as const) {
    test(`charcoal, ${form}: every control inside has the whole brass focus ring; the top bar on paper keeps the dark one`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, "/institution/students", { role: "institution" });
      await page.locator("[data-student-row]").first().waitFor();
      await expect(sidebar(page)).toHaveAttribute("data-sidebar-state", form);
      expect(await background(sidebar(page))).toBe(CHARCOAL);
      expect(await background(page.getByRole("banner"))).toBe(PAPER);

      await page.keyboard.press("Tab");
      expect((await focusRing(page)).name).toBe("Skip to the main content");
      // The logo, the collapse or expand button, and the ten pages.
      const controls = await sidebar(page).locator("a, button").count();
      expect(controls).toBe(12);
      for (let index = 0; index < controls; index += 1) {
        await page.keyboard.press("Tab");
        const { name, ...ring } = await focusRing(page);
        expect(ring, name).toEqual(brassRing);
      }
      await page.keyboard.press("Tab");
      expect(await focusRing(page)).toMatchObject({ name: expect.stringMatching(/^Notifications/), colour: DARK_RING });

      // The current page: a brass bar, its number (or its icon, in the rail) in brass, and said to screen readers.
      const current = sidebar(page).locator("[aria-current=page]");
      await expect(current).toHaveCount(1);
      await expect(current).toHaveCSS("box-shadow", /rgb\(217, 196, 155\) 3px 0px 0px 0px inset/);
      await expect(current.locator(form === "rail" ? "svg" : "[data-number]")).toHaveCSS("color", BRASS_LIGHT);
    });
  }

  test("the phone drawer is charcoal too, with the brass focus ring on every control", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await open(page, "/staff/students", { role: "institution_staff" });
    await page.getByRole("button", { name: "Open menu" }).click();
    const menu = page.getByRole("dialog", { name: "Staff navigation" });
    expect(await background(menu)).toBe(CHARCOAL);
    for (const expected of ["Students", "My account", "Sign out"]) {
      await page.keyboard.press("Tab");
      const { name, ...ring } = await focusRing(page);
      expect(name).toBe(expected);
      expect(ring, name).toEqual(brassRing);
    }
  });

  test("signing out from the top bar ends this tab's session", async ({ page }) => {
    await open(page, "/student/dashboard", { role: "student" });
    await page.getByRole("banner").getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL("**/login");
    expect(await page.evaluate(() => sessionStorage.getItem("credential-ecosystem-token"))).toBeNull();
  });
});

test.describe("Direction D inside the app", () => {
  const pages: Record<Role, string[]> = {
    student: ["/student/dashboard", "/student/history", "/student/corrections", "/student/notifications", "/student/profile"],
    employer: ["/employer/dashboard", "/employer/bulk", "/employer/history", "/employer/reports"],
    institution: ["/institution/dashboard", "/institution/certificates", "/institution/templates", "/institution/corrections", "/institution/students", "/institution/staff", "/institution/verifications", "/institution/reports", "/institution/profile", "/institution/notifications"],
    institution_staff: ["/staff/students"],
    admin: ["/admin/dashboard", "/admin/institutions", "/admin/audit-log"],
  };
  for (const [role, paths] of Object.entries(pages) as [Role, string[]][]) {
    test(`${role}: every page has one plain title, named like its sidebar item, and nothing else above the work`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await open(page, paths[0], { role });
      for (const [index, path] of paths.entries()) {
        const item = page.locator(`aside [data-nav-item="${path}"]`);
        await item.click();
        await page.waitForURL(`**${path}`);
        await expect(item).toHaveAttribute("aria-current", "page");
        const number = String(index + 1).padStart(2, "0");
        await expect(item.locator("[data-number]")).toHaveAttribute("data-number", number);
        const name = (await item.locator("[data-number] + span").innerText()).trim();
        // Not the heading inside a drawn certificate: that belongs to the institution's design.
        const title = page.locator("h1:not([data-certificate-page] h1)");
        await expect(title).toHaveText(path === "/employer/dashboard" ? "Verify a certificate" : name);
        await expect(title).toHaveCSS("font-size", "28px");
        await expect(title).toHaveCSS("font-weight", "700");
        expect((await title.boundingBox())!.height).toBe(36);
        // The title is the first thing on the page.
        expect(await page.locator("main").innerText()).toMatch(new RegExp(`^${await title.innerText()}`));
      }
    });
  }

  test("the template editor has one title of its own too, at both sizes", async ({ page }) => {
    const title = page.locator("h1:not([data-certificate-page] h1)").filter({ visible: true });
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, "/institution/templates/new?starter=classic", { role: "institution" });
    await expect(title).toHaveText(["New template"]);
    await page.setViewportSize({ width: 768, height: 900 });
    await expect(title).toHaveText(["Please use a larger screen to edit templates"]);
    await expect(title).toHaveCSS("font-size", "28px");
  });

  test("nothing moves for somebody who asks for less motion, and every figure is complete", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await open(page, "/institution/reports", { role: "institution" });
    await expect(page.getByText("1,284")).toBeVisible();
    expect(await page.evaluate(() => document.getAnimations().filter((animation) => (animation.effect?.getComputedTiming().duration as number) > 1).length)).toBe(0);
    // A counted figure is drawn from the number in the page.
    const drawn = await page.locator(".count-up").evaluateAll((figures) => figures.map((figure) => ({ number: figure.textContent, drawn: getComputedStyle(figure, "::after").getPropertyValue("--count").trim() })));
    expect(drawn.length).toBeGreaterThan(0);
    for (const figure of drawn) expect(figure.drawn).toBe(figure.number);
    await context.close();
  });
});

test.describe("the institution's overview", () => {
  test("has the sections of its board: wallet, pending corrections, profile completeness and three figures", async ({ page }) => {
    await installFakeWallet(page, { chainId: "0x1" });
    const state = await open(page, "/institution/dashboard", { role: "institution" });
    await expect(page.getByRole("main").getByRole("link", { name: "Issue a certificate" })).toHaveAttribute("href", "/institution/certificates");
    await expect(page.locator("main h2")).toHaveText(["Wallet and issuing authority", "Pending corrections", "Profile completeness"]);

    const wallet = page.getByRole("region", { name: "Wallet and issuing authority" });
    await expect(wallet.getByRole("listitem")).toHaveText([
      "Done: MetaMask installed and connected",
      /^Done: Wallet linked to Example University/,
      "!Needs attention: Wrong network. You are on Ethereum; certificates are recorded on Polygon Amoy.",
      "Done: Approved to issue by the platform",
    ]);
    await wallet.getByRole("button", { name: "Switch network" }).click();
    await expect(wallet).toContainText("Ready to issue");

    const corrections = page.locator("[data-pending-corrections-card]");
    await expect(corrections).toContainText("3 requests are waiting for your decision.");
    await expect(corrections.getByRole("link", { name: "View all 3" })).toHaveAttribute("href", "/institution/corrections");
    const profile = page.getByRole("region", { name: "Profile completeness" });
    await expect(profile).toContainText("4 of 5");
    await expect(profile.getByRole("link", { name: "Go to profile" })).toHaveAttribute("href", "/institution/profile#branding");

    const figures = page.getByRole("group", { name: "Figures" });
    for (const label of ["Certificates issued", "Needing attention", "Verifications, last 30 days"]) await expect(figures.getByText(label)).toBeVisible();
    await expect(figures.getByRole("link", { name: "Retry on-chain step" })).toHaveAttribute("href", "/institution/certificates");
    // The latest checks are no longer read here.
    expect(state.calls.filter((call) => call.path === "/api/institutions/verifications")).toHaveLength(0);
  });
});

test.describe("the Certificates page", () => {
  test("every student can be given a certificate, not only the newest 20, and can be found by name", async ({ page }) => {
    await open(page, "/institution/certificates", { role: "institution" });
    const students = page.locator("#certificate-student");
    await expect(students.locator("option")).toHaveCount(47);
    await page.getByLabel("Find a student").fill("ramdin 6");
    await expect(students.locator("option")).toHaveText(["Select a student", /^Aisha Ramdin 6/]);
    await students.selectOption({ index: 1 });
    await expect(page.locator("#certificate-programName")).toHaveValue("Computer Science");
    await page.getByLabel("Find a student").fill("nobody");
    await expect(students).toHaveValue("student-42");
  });

  test("the form says what is missing, and a cancelled signature leaves a saved certificate and a way to retry", async ({ page }) => {
    await installFakeWallet(page);
    const state = await open(page, "/institution/certificates", { role: "institution" });
    await page.getByRole("button", { name: "Create and issue certificate" }).click();
    await expect(page.locator("#certificate-student")).toBeFocused();
    await expect(page.locator("#certificate-student")).toHaveAccessibleDescription(/Choose the student\./);
    await expect(page.locator("#certificate-issueDate")).toHaveAccessibleDescription(/Enter the issue date\./);
    expect(state.calls.filter((call) => call.method === "POST")).toHaveLength(0);

    await page.locator("#certificate-student").selectOption("student-2");
    await page.locator("#certificate-certificateType").fill("Master of Science");
    await page.locator("#certificate-issueDate").fill("2026-12-04");
    await page.getByRole("button", { name: "Create and issue certificate" }).click();
    const progress = page.getByTestId("on-chain-progress");
    await expect(progress.getByRole("heading", { name: "Not recorded yet" })).toBeVisible();
    await expect(progress).toContainText("Master of Science for Aisha Ramdin");
    await expect(progress.getByRole("listitem").nth(0)).toContainText("Certificate saved, done");
    await expect(progress.getByRole("alert")).toContainText("The certificate is saved in the database");
    await expect(progress.getByRole("button", { name: "Retry on-chain step" })).toBeVisible();
    await progress.getByRole("button", { name: "Retry later" }).click();
    await expect(progress).toHaveCount(0);
    // It is in the list at once, and the form is empty again.
    await expect(page.locator("[data-certificate-row]").first()).toContainText("Master of Science");
    await expect(page.locator("#certificate-certificateType")).toHaveValue("");
    expect(state.calls.filter((call) => call.method === "POST" && call.path === "/api/institutions/certificates")).toHaveLength(1);
  });

  test("revoking asks first, says what happens and what does not, and needs a reason", async ({ page }) => {
    const state = await open(page, "/institution/certificates", { role: "institution" });
    const row = page.locator("[data-certificate-row=cert-1]");
    await row.getByRole("button", { name: /^Revoke/ }).click();
    const dialog = page.getByRole("alertdialog", { name: "Revoke this certificate?" });
    await expect(dialog).toContainText("Will happen: anyone who verifies it sees “Revoked” and your reason, straight away.");
    await expect(dialog).toContainText("Will not happen: it is not deleted. Revoking is permanent and cannot be undone.");
    await dialog.getByRole("button", { name: "Revoke certificate" }).click();
    await expect(dialog.getByRole("alert")).toHaveText("Enter a reason for revoking this certificate.");
    await expect(dialog.getByLabel("Reason for revocation")).toBeFocused();
    expect(state.calls.filter((call) => call.method === "PATCH")).toHaveLength(0);
    await dialog.getByRole("button", { name: "Keep certificate" }).click();
    await expect(dialog).toHaveCount(0);

    await row.getByRole("button", { name: /^Revoke/ }).click();
    await dialog.getByLabel("Reason for revocation").fill("Issued in error");
    await dialog.getByRole("button", { name: "Revoke certificate" }).click();
    // There is no wallet here: revoked for everyone at once, and only the public record is left to do.
    const progress = page.getByTestId("on-chain-progress");
    await expect(progress.getByRole("heading", { name: "Revoked, but not recorded yet" })).toBeVisible();
    expect(state.calls.find((call) => call.method === "PATCH")!.body).toEqual({ revokedReason: "Issued in error" });
    await progress.getByRole("button", { name: "Retry later" }).click();
    await expect(row).toContainText("Revoked");
  });

  test("the list can be narrowed to what needs attention", async ({ page }) => {
    await open(page, "/institution/certificates", { role: "institution" });
    const rows = page.locator("[data-certificate-row]");
    await expect(rows).toHaveCount(5);
    await page.getByRole("button", { name: /^Needs attention/ }).click();
    await expect(rows).toHaveCount(2);
    for (const row of await rows.all()) await expect(row.getByRole("button", { name: /^Retry on-chain step/ })).toBeVisible();
    await page.getByLabel("Search issued certificates").fill("priya");
    await expect(rows).toHaveCount(1);
  });

  test("an institution that is not approved is told why it cannot issue", async ({ page }) => {
    await open(page, "/institution/certificates", { role: "institution", state: mockState({ issuerStatus: { hasWallet: true, isIssuer: false, walletAddress: WALLET } }) });
    await expect(page.getByText("You cannot issue certificates yet")).toBeVisible();
    await expect(page.getByRole("link", { name: "Go to Overview" })).toHaveAttribute("href", "/institution/dashboard");
  });
});

test.describe("the institution's other pages", () => {
  test("verification activity: a tampered certificate is said first, and leads to its check", async ({ page }) => {
    const state = await open(page, "/institution/verifications", { role: "institution" });
    await expect(page.getByText("One of your certificates was reported as tampered on 30 Nov 2026.")).toBeVisible();
    await page.getByRole("button", { name: "See the check" }).click();
    await expect(page.locator("[data-check]")).toHaveCount(1);
    await expect(page.locator("[data-check]")).toContainText("Tampered");
    expect(new URLSearchParams(state.calls.filter((call) => call.path === "/api/institutions/verifications").at(-1)!.search).get("result")).toBe("TAMPERED");
  });

  test("profile: removing something and archiving somebody are confirmed first", async ({ page }) => {
    const state = await open(page, "/institution/profile", { role: "institution" });
    await page.getByRole("button", { name: "Archive Dr Anjali Beeharry" }).click();
    const dialog = page.getByRole("alertdialog", { name: "Archive Dr Anjali Beeharry?" });
    await expect(dialog).toContainText("Will not happen: certificates already issued keep their name and signature.");
    await dialog.getByRole("button", { name: "Keep signatory" }).click();
    await page.getByLabel("Brand colour", { exact: true }).fill("red");
    await expect(page.getByLabel("Brand colour", { exact: true })).toHaveAccessibleDescription(/Enter a colour as #/);
    await expect(page.getByRole("button", { name: "Save details" })).toBeDisabled();
    expect(state.calls.filter((call) => call.method !== "GET")).toHaveLength(0);
  });

  test("templates: archiving is confirmed, and says what stays", async ({ page }) => {
    await open(page, "/institution/templates", { role: "institution" });
    await page.getByRole("button", { name: "Archive Short courses" }).click();
    const dialog = page.getByRole("alertdialog", { name: "Archive “Short courses”?" });
    await expect(dialog).toContainText("Will not happen: certificates already issued are not affected, and you can unarchive it later.");
    await dialog.getByRole("button", { name: "Keep template" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Start from Classic" })).toHaveAttribute("href", "/institution/templates/new?starter=classic");
  });
});

test.describe("administrator", () => {
  test("the overview names who waits and the latest security event", async ({ page }) => {
    await open(page, "/admin/dashboard", { role: "admin" });
    await expect(page.getByRole("heading", { level: 2, name: "2 institutions awaiting verification" })).toBeVisible();
    await expect(page.getByRole("link", { name: "See all institutions" })).toHaveAttribute("href", "/admin/institutions");
    await expect(page.getByRole("link", { name: "Review Northern College of Arts" })).toHaveAttribute("href", "/admin/institutions?verified=false");
  });

  test("access can only be granted to a verified institution with a wallet, and the reason is written down", async ({ page }) => {
    const state = await open(page, "/admin/institutions", { role: "admin" });
    const row = (id: string) => page.locator(`[data-institution-row=${id}]`);
    const grant = row("inst-3").getByRole("button", { name: /^Grant issuer access/ });
    await expect(grant).toBeDisabled();
    await expect(grant).toHaveAccessibleDescription("Verify the institution, and wait for it to link a wallet.");
    await expect(row("inst-4").getByRole("button", { name: /^Check again/ })).toBeVisible();

    await row("inst-3").getByRole("button", { name: /^Verify/ }).click();
    const question = page.getByRole("alertdialog", { name: "Verify Northern College of Arts?" });
    await expect(question).toContainText("Will not happen: it cannot issue yet. Granting issuer access is a separate step.");
    expect(state.calls.filter((call) => call.method !== "GET")).toHaveLength(0);
    await question.getByRole("button", { name: "Verify institution" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Northern College of Arts is now verified." })).toBeVisible();
    await expect(row("inst-3")).toContainText("Verified");

    await row("inst-2").getByRole("button", { name: /^Grant issuer access/ }).click();
    await page.getByRole("alertdialog", { name: "Grant issuer access to Island Polytechnic?" }).getByRole("button", { name: "Grant issuer access" }).click();
    const progress = page.getByTestId("admin-action-dialog");
    await expect(progress.getByRole("status")).toContainText("Island Polytechnic can issue certificates now.");
    await expect(progress.getByRole("link", { name: /^Transaction/ })).toHaveAttribute("href", /^https:\/\/amoy\.polygonscan\.com\/tx\/0x/);
    await progress.getByRole("button", { name: "Close" }).last().click();
    await expect(row("inst-2").getByRole("button", { name: /^Revoke issuer access/ })).toBeVisible();
  });

  test("the audit log sets security events apart, and can show only them", async ({ page }) => {
    await open(page, "/admin/audit-log", { role: "admin" });
    const event = page.locator("[data-security-entry]");
    await expect(event).toHaveCount(1);
    await expect(event).toContainText("Security: status mismatch");
    await expect(event).toContainText("The system");
    await page.getByRole("button", { name: "Security events" }).click();
    await expect(page.locator("tbody [role=row]")).toHaveCount(1);
  });
});

test.describe("the wallet card", () => {
  const card = (page: Page) => page.locator("[data-wallet-state]");

  test("no extension, then not connected, then linked and waiting for approval", async ({ page }) => {
    await open(page, "/institution/dashboard", { role: "institution", state: mockState({ issuerStatus: { hasWallet: false, isIssuer: false, walletAddress: null } }) });
    await expect(card(page)).toHaveAttribute("data-wallet-state", "no_extension");
    await expect(card(page).getByRole("link", { name: /Install MetaMask/ })).toHaveAttribute("href", "https://metamask.io/download/");

    await installFakeWallet(page, { connected: false });
    await page.reload();
    await expect(card(page)).toHaveAttribute("data-wallet-state", "not_connected");
    await card(page).getByRole("button", { name: "Connect wallet" }).click();
    await expect(card(page)).toHaveAttribute("data-wallet-state", "not_linked");
    await card(page).getByRole("button", { name: "Link this wallet" }).click();
    await expect(card(page)).toHaveAttribute("data-wallet-state", "waiting_approval");
    await expect(card(page)).toContainText("Waiting for platform approval");
  });

  test("a connected wallet on the wrong network is recognised without asking, and can be switched", async ({ page }) => {
    await installFakeWallet(page, { chainId: "0x1" });
    await open(page, "/institution/dashboard", { role: "institution" });
    await expect(card(page)).toHaveAttribute("data-wallet-state", "wrong_network");
    await expect(card(page)).toContainText("You are on Ethereum; certificates are recorded on Polygon Amoy.");
    await card(page).getByRole("button", { name: "Switch network" }).click();
    await expect(card(page)).toHaveAttribute("data-wallet-state", "ready");
    await expect(card(page)).toContainText("You can issue certificates");
  });

  test("another account than the linked one shows both addresses and how to fix it", async ({ page }) => {
    await installFakeWallet(page, { account: OTHER_WALLET });
    await open(page, "/institution/dashboard", { role: "institution" });
    await expect(card(page)).toHaveAttribute("data-wallet-state", "different_account");
    for (const address of [WALLET, OTHER_WALLET]) await expect(card(page).getByTitle(address).first()).toBeVisible();
    await expect(card(page)).toContainText("Open MetaMask and choose the account");
  });

  test("the explanation opens as a popover, and Escape returns to its button", async ({ page }) => {
    await open(page, "/institution/dashboard", { role: "institution" });
    const trigger = page.getByRole("button", { name: "What is a wallet?" });
    await trigger.click();
    await expect(page.getByRole("dialog", { name: "Wallet" })).toContainText("private signing key");
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  });
});

test.describe("the Students page", () => {
  test("pages through every student", async ({ page }) => {
    const state = await open(page, "/institution/students", { role: "institution" });
    const rows = page.locator("[data-student-row]");
    await expect(rows).toHaveCount(20);
    await expect(page.getByText("Showing 1–20 of 46")).toBeVisible();
    await page.getByRole("button", { name: "Page 3" }).click();
    await expect(rows).toHaveCount(6);
    await expect(page.getByText("Showing 41–46 of 46")).toBeVisible();
    expect(state.calls.at(-1)!.search).toBe("?page=3&limit=20");
  });

  test("searches all students by name, number or email, ignoring accents and case", async ({ page }) => {
    const state = mockState();
    state.students.push({ id: "student-last", fullName: "Zoé Réunion", studentNumber: "EU-2020-0001", programName: "Law", enrollmentYear: 2020, dateOfBirth: null, user: { email: "zoe@student.example.test" } });
    await open(page, "/institution/students", { role: "institution", state });
    const rows = page.locator("[data-student-row]");
    await expect(rows).toHaveCount(20);
    // The last student is not on the first page.
    await page.getByLabel("Search students").fill("reunion zoe");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("Zoé Réunion");
    await page.getByLabel("Search students").fill("2022-0931");
    await expect(rows).toHaveCount(6);
    await page.getByLabel("Search students").fill("nobody at all");
    await expect(page.getByText("No students match “nobody at all”")).toBeVisible();
    await page.getByRole("button", { name: "Clear search" }).last().click();
    await expect(rows).toHaveCount(20);
  });

  test("the add form explains each problem under its field, keeps what was typed, and maps the server's answer", async ({ page }) => {
    const state = await open(page, "/institution/students", { role: "institution" });
    await page.getByRole("button", { name: "Add student" }).click();
    const form = page.getByTestId("student-add-drawer");
    await form.getByLabel("Full name").fill("Anousha Beeharry");
    await form.getByLabel("Login email").fill("not-an-email");
    await form.getByRole("button", { name: "Add student" }).click();
    await expect(form.getByLabel("Student number")).toBeFocused();
    await expect(form.getByLabel("Student number")).toHaveAccessibleDescription(/Enter the student number\./);
    await expect(form.getByLabel("Login email")).toHaveAccessibleDescription(/Enter a valid email address/);
    expect(state.calls.filter((call) => call.method === "POST")).toHaveLength(0);

    // Closing by mistake loses nothing, and focus returns to the button that opened it.
    await page.keyboard.press("Escape");
    await expect(form).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add student" })).toBeFocused();
    await page.getByRole("button", { name: "Add student" }).click();
    await expect(form.getByLabel("Full name")).toHaveValue("Anousha Beeharry");

    await page.route("**/api/institutions/students", (route) => route.request().method() === "POST"
      ? route.fulfill({ status: 409, json: { error: "This email is already registered, and this student number is already in use at your institution." }, headers: { "access-control-allow-origin": "*" } })
      : route.fallback());
    await form.getByLabel("Login email").fill("anousha.b@student.example.test");
    await form.getByLabel("Student number").fill("EU-2026-0412");
    await form.getByLabel("Programme").fill("Software Engineering");
    await form.getByLabel("Enrolment year").fill("2026");
    await form.getByRole("button", { name: "Add student" }).click();
    await expect(form.getByLabel("Login email")).toHaveAccessibleDescription(/This email is already registered\./);
    await expect(form.getByLabel("Student number")).toHaveAccessibleDescription(/already in use at your institution/);
  });

  test("the sign-in slip: copy gives the exact password, selecting it too, and only the button dismisses it", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await open(page, "/institution/students", { role: "institution" });
    await page.getByRole("button", { name: "Add student" }).click();
    const form = page.getByTestId("student-add-drawer");
    for (const [label, value] of [["Full name", "Anousha Beeharry"], ["Student number", "EU-2026-0413"], ["Login email", "anousha.b@student.example.test"], ["Programme", "Software Engineering"], ["Enrolment year", "2026"]]) await form.getByLabel(label).fill(value);
    await form.getByRole("button", { name: "Add student" }).click();

    const slip = page.getByTestId("student-temporary-password");
    const password = "vK7q29TmpL4xWc3Rz8HnQ5bJ_t-9dE2a";
    await expect(slip).toContainText("Anousha Beeharry was added. Here are their sign-in details.");
    await expect(slip).toContainText("Share this securely. They must change it when they first sign in. It will not be shown again.");
    await expect(slip).toBeFocused();
    const secret = slip.locator("[data-secret]");
    await expect(secret).toHaveText(password);
    // Selected by hand: no spaces from the grouping.
    expect(await secret.evaluate((element) => {
      const selection = window.getSelection()!;
      selection.selectAllChildren(element);
      return selection.toString();
    })).toBe(password);
    await slip.getByRole("button", { name: "Copy temporary password" }).click();
    await expect(slip.getByRole("button", { name: "Copied temporary password" })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(password);

    await page.keyboard.press("Escape");
    await expect(slip).toBeVisible();
    expect(page.url()).not.toContain(password);
    await slip.getByRole("button", { name: "I have copied it" }).click();
    await expect(slip).toHaveCount(0);
    await page.reload();
    await expect(page.getByText(password)).toHaveCount(0);
  });
});

test.describe("student", () => {
  test("my certificates: what each one is, in the words students read, and where it leads", async ({ page }) => {
    const state = mockState();
    state.studentCertificates = [...state.studentCertificates, { ...state.studentCertificates[0], id: "cert-7", certificateType: "Postgraduate Certificate", onChain: { issue: null, revoke: null } }];
    await open(page, "/student/dashboard", { role: "student", state });
    const card = (name: string) => page.getByRole("main").getByRole("link").filter({ hasText: name });
    await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(4);
    await expect(card("Bachelor of Science (Honours)")).toContainText("Active");
    await expect(card("Bachelor of Science (Honours)")).toContainText("On public record");
    await expect(card("Bachelor of Science (Honours)")).toHaveAttribute("href", "/student/certificates/cert-1");
    await expect(card("Certificate in Data Analytics")).toContainText("Being recorded");
    await expect(card("Postgraduate Certificate")).toContainText("Not on public record yet");
    await expect(card("Postgraduate Certificate")).toContainText("Example University has to record it");
    await expect(card("Diploma")).toContainText("Revoked");
    await expect(card("Diploma")).toContainText("Replaced");
    await expect(card("Diploma")).not.toContainText("public record");
  });

  test("no page of the student area says “on-chain” or “blockchain”", async ({ page }) => {
    const state = mockState();
    await open(page, "/student/dashboard", { role: "student", state });
    for (const path of ["/student/dashboard", "/student/certificates/cert-1", "/student/certificates/cert-2", "/student/certificates/cert-6", "/student/history", "/student/corrections", "/student/notifications", "/student/profile"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
      expect(await page.getByRole("main").innerText(), path).not.toMatch(/on[- ]?chain|blockchain|ledger|pending-chain/i);
    }
  });

  test("a certificate: drawn as issued, copied, and downloaded; the drawing enlarges", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await open(page, "/student/certificates/cert-1", { role: "student" });
    await expect(page.getByRole("heading", { level: 1, name: "Bachelor of Science (Honours)" })).toBeVisible();
    await expect(page.locator("[data-certificate-page]")).toBeVisible();
    await expect(page.getByRole("img", { name: /^QR code linking to the verification page/ }).first()).toBeVisible();
    await page.getByRole("button", { name: "Copy verification link" }).click();
    await expect(page.getByRole("button", { name: "Link copied" })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(new RegExp(`/verify/${UIDS.valid}$`));
    await expect(page.getByLabel("Verification link")).toHaveValue(new RegExp(`/verify/${UIDS.valid}$`));

    await page.getByRole("button", { name: "Enlarge" }).click();
    await expect(page.getByRole("dialog", { name: "Certificate as issued by Example University" })).toBeVisible();
    await page.keyboard.press("Escape");

    const download = page.waitForEvent("download", { timeout: 60_000 });
    await page.getByRole("button", { name: "Download PDF" }).click();
    expect((await download).suggestedFilename()).toMatch(/\.pdf$/);
    // An approved request is already waiting, so another cannot be sent.
    await expect(page.locator("[data-correction-status=approved_awaiting_reissue]")).toBeVisible();
    await expect(page.getByRole("button", { name: /Request (a|another) correction/ })).toHaveCount(0);
  });

  test("a revoked certificate: the reason, the corrected one, and no download", async ({ page }) => {
    await open(page, "/student/certificates/cert-2", { role: "student" });
    await expect(page.getByText("Reason: Issued with the wrong programme name.")).toBeVisible();
    await expect(page.getByText("Anyone who checks it sees that it is revoked.")).toBeVisible();
    await expect(page.locator("[data-revoked-stamp]")).toBeVisible();
    const download = page.getByRole("button", { name: "Download PDF" });
    await expect(download).toBeDisabled();
    await expect(download).toHaveAccessibleDescription(/It cannot be downloaded/);
    await page.getByRole("link", { name: "A corrected certificate replaces this one" }).click();
    await page.waitForURL("**/student/certificates/cert-1");
    await expect(page.getByRole("heading", { level: 1, name: "Bachelor of Science (Honours)" })).toBeVisible();
    await expect(page.getByText("Reason: Issued with the wrong programme name.")).toHaveCount(0);
  });

  test("corrections: one request in full at a time, with its progress", async ({ page }) => {
    await open(page, "/student/corrections?request=req-12", { role: "student" });
    const request = (id: string) => page.locator(`[data-correction-request="${id}"]`);
    const step = (id: string, name: string) => request(id).getByRole("listitem").filter({ hasText: name });
    await expect(request("req-12").getByRole("button")).toHaveAttribute("aria-expanded", "true");
    await expect(step("req-12", "Completed")).toContainText("done");
    await expect(request("req-12").getByRole("link", { name: "Corrected certificate" })).toBeVisible();

    await request("req-11").getByRole("button").click();
    await expect(request("req-12").getByRole("button")).toHaveAttribute("aria-expanded", "false");
    await expect(request("req-12").getByRole("link", { name: "Corrected certificate" })).toBeHidden();
    await expect(step("req-11", "Approved")).toContainText("1 Dec 2026");
    await expect(step("req-11", "Corrected certificate issued")).toHaveAttribute("aria-current", "step");
    await expect(step("req-11", "Corrected certificate issued")).toContainText("Waiting for your institution");
    await request("req-13").getByRole("button").click();
    await expect(request("req-13").getByRole("listitem")).toHaveText([/^Sent/, /^Rejected/]);
  });

  test("corrections: asking from the list offers only certificates that can be corrected", async ({ page }) => {
    const state = await open(page, "/student/corrections", { role: "student" });
    await page.getByRole("button", { name: "Request a correction" }).click();
    const dialog = page.getByTestId("correction-request-dialog");
    // The degree has an approved request and the diploma is revoked: only the rejected one can be asked for again.
    await expect(dialog).toContainText("For Certificate in Data Analytics, Data Science");
    await dialog.getByLabel("What needs correcting").fill("The programme should read Data Analytics, not Data Science.");
    await dialog.getByRole("button", { name: "Send request" }).click();
    await expect(dialog).toHaveCount(0);
    expect(state.calls.filter((call) => call.method === "POST").map((call) => call.path)).toEqual(["/api/students/me/certificates/cert-6/correction-requests"]);
    const created = page.locator("[data-correction-request]").first();
    await expect(created.getByRole("button")).toHaveAttribute("aria-expanded", "true");
    await expect(created).toContainText("The programme should read Data Analytics");

    await page.getByRole("button", { name: "Request a correction" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "There is no certificate to correct" })).toBeVisible();
  });

  test("verification history: who, what they saw, and paging", async ({ page }) => {
    const state = mockState();
    state.studentVerifications = Array.from({ length: 24 }, (_, index) => ({ id: `check-${index}`, result: index === 1 ? "PENDING_CHAIN" : "VALID", method: index % 2 ? "MANUAL_ID" : "QR", verifiedAt: new Date(Date.UTC(2026, 11, 2, 10, 32) - index * 86_400_000).toISOString(), certificate: { certificateUid: UIDS.valid, certificateType: "Bachelor of Science (Honours)" }, verifiedBy: index % 2 ? "Anonymous" : "Island Software Ltd" }));
    await open(page, "/student/history", { role: "student", state });
    const rows = page.locator("[data-check]");
    await expect(rows).toHaveCount(20);
    await expect(page.getByText("24 checks")).toBeVisible();
    await expect(rows.nth(0)).toContainText("Island Software Ltd");
    await expect(rows.nth(0)).toContainText("Scanned the QR code");
    await expect(rows.nth(0)).toContainText("2 Dec 2026, 14:32 MUT");
    await expect(rows.nth(1)).toContainText("Anonymous");
    await expect(rows.nth(1)).toContainText("Not yet confirmed");
    await page.getByRole("button", { name: "Next" }).click();
    await expect(rows).toHaveCount(4);
  });

  test("a list that cannot be loaded says so and is tried again", async ({ page }) => {
    await installMockApi(page, mockState());
    await signInAs(page, "student");
    let fail = true;
    await page.route("**/api/students/me/certificates?*", (route) => fail ? route.fulfill({ status: 503, json: { error: "Database unreachable" }, headers: { "access-control-allow-origin": "*" } }) : route.fallback());
    await page.goto("/student/dashboard");
    await expect(page.getByRole("alert").filter({ hasText: "Your certificates could not be loaded" })).toContainText("Database unreachable");
    fail = false;
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(3);
  });
});

test.describe("employer", () => {
  test("verifies in place: capitals work, the check is saved, and a verdict never stays next to another ID", async ({ page }) => {
    const state = await open(page, "/employer/dashboard", { role: "employer" });
    const input = page.getByLabel("Certificate ID");
    await page.getByRole("button", { name: "Verify", exact: true }).click();
    await expect(page.getByText("Enter a certificate ID to verify.")).toBeVisible();
    await expect(input).toBeFocused();
    await input.fill(` ${UIDS.valid.toUpperCase()} `);
    await input.press("Enter");
    await expect(page.getByRole("heading", { name: "Valid certificate" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Saved to your history" })).toHaveAttribute("href", "/employer/history");
    expect(verifyCalls(state).map((call) => call.path)).toEqual([`/api/verify/${UIDS.valid}`]);
    await input.fill(UIDS.revoked);
    await expect(page.locator("[data-verdict]")).toHaveCount(0);
  });

  for (const [uid, verdict, top] of [
    [UIDS.valid, "valid", "Valid certificate. It matches its public blockchain record, has not been changed and has not been revoked. Next: Compare these details with the copy you were given."],
    [UIDS.revokedPending, "revoked", "Revoked certificate. The issuer withdrew this certificate. It is no longer a valid qualification. Next: Do not accept it. Ask the holder for their current certificate."],
    [UIDS.tampered, "tampered", "Do not trust this certificate. The stored certificate no longer matches the fingerprint recorded on the blockchain when it was issued. Next: Contact the institution using details you find yourself, not ones on the certificate."],
    [UIDS.pending, "pending-chain", "Not yet confirmed. This certificate exists, but its public blockchain record is still being confirmed. This usually takes a few minutes. Next: Do not rely on it yet. Check again later."],
    [UIDS.notFound, "not_found", "No certificate with this ID. No certificate on this platform has the ID you entered. Next: Check the ID for typing mistakes, or scan the QR code instead."],
  ] as const) {
    test(`${verdict}: the top is the verdict, one sentence and what to do next; the check is in the details`, async ({ page }) => {
      await open(page, "/employer/dashboard", { role: "employer" });
      await page.getByLabel("Certificate ID").fill(uid);
      await page.getByRole("button", { name: "Verify", exact: true }).click();
      const result = page.locator(`[data-verdict=${verdict}]`);
      const answer = result.locator("section > div").first();
      expect((await answer.locator("h2, p").allTextContents()).join(" ")).toBe(top);
      const details = result.locator("dl").first();
      await expect(details).toContainText(`Certificate ID checked: ${uid}`);
      await expect(details).toContainText(/Checked on: \d+ \w+ \d{4}, \d\d:\d\d MUT/);
      await expect(details.getByRole("link", { name: "Saved to your history" })).toBeVisible();
      // The public page's charcoal strip and stamp are not here.
      await expect(page.locator("[data-evidence]")).toHaveCount(0);
      await expect(result.getByText(/Reason given by the issuer/)).toHaveCount(verdict === "revoked" ? 1 : 0);
      await expect(result.locator("dl [data-revocation-status]")).toHaveCount(verdict === "revoked" ? 1 : 0);
    });
  }

  test("history: filters by result and by day, refuses a reversed range, and fills in an ID to check again", async ({ page }) => {
    const state = await open(page, "/employer/history", { role: "employer" });
    const rows = page.locator("[data-check]");
    const requests = () => state.calls.filter((call) => call.path === "/api/employers/verifications").map((call) => new URLSearchParams(call.search));
    await expect(rows).toHaveCount(5);
    await expect(page.getByText("5 checks")).toBeVisible();
    // A tampered certificate's details are not repeated from the record.
    await expect(rows.filter({ hasText: "Tampered" })).toContainText("No details");
    await expect(rows.filter({ hasText: "Tampered" })).not.toContainText("Master of Science");

    await page.getByLabel("Result").selectOption("REVOKED");
    await expect(rows).toHaveCount(1);
    expect(requests().at(-1)!.get("result")).toBe("REVOKED");
    await page.getByLabel("From").fill("2026-11-01");
    await page.getByLabel("To").fill("2026-11-30");
    await expect.poll(() => requests().at(-1)!.get("to")).toBe("2026-11-30");
    expect(requests().at(-1)!.get("from")).toBe("2026-11-01");
    const sent = requests().length;
    await page.getByLabel("From").fill("2026-12-05");
    await expect(page.getByRole("alert").filter({ hasText: "Choose an end date on or after the start date." })).toBeVisible();
    expect(requests()).toHaveLength(sent);
    await page.getByRole("button", { name: "Clear filters" }).first().click();
    await expect(rows).toHaveCount(5);

    await rows.filter({ hasText: "Revoked" }).getByRole("link", { name: /^Check again/ }).click();
    await page.waitForURL(/\/employer\/dashboard\?id=/);
    await expect(page.getByLabel("Certificate ID")).toHaveValue(UIDS.revoked);
    await page.waitForTimeout(500);
    expect(verifyCalls(state), "nothing is checked, and so recorded, before Verify is pressed").toHaveLength(0);
  });

  test("reports: a period is one press, and the bars add up to the checks", async ({ page }) => {
    const state = await open(page, "/employer/reports", { role: "employer" });
    const asked = () => new URLSearchParams(state.calls.filter((call) => call.path === "/api/employers/reports/summary").at(-1)!.search);
    const days = (query: URLSearchParams) => (Date.parse(query.get("to")!) - Date.parse(query.get("from")!)) / 86_400_000 + 1;
    await expect(page.getByTestId("employer-report-summary")).toBeVisible();
    await expect(page.getByRole("button", { name: "Last 30 days" })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Last 7 days" }).click();
    await expect(page.getByRole("button", { name: "Last 7 days" })).toHaveAttribute("aria-pressed", "true");
    expect(days(asked())).toBe(7);
    await expect(page.getByLabel("From")).toHaveValue(asked().get("from")!);
  });
});

test.describe("signing in", () => {
  test("after too many attempts: the wait is shown and the button waits; another account can be tried", async ({ page }) => {
    const state = mockState({ loginRateLimited: true });
    await open(page, "/login", { state });
    await page.getByLabel("Email").fill("registry@example.test");
    await page.getByLabel("Password", { exact: true }).fill("wrong password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Too many attempts." })).toContainText("Please try again in about 12 minutes.");
    await expect(page.getByRole("button", { name: "Sign in" })).toBeDisabled();
    await page.getByLabel("Email").fill("hr@example.test");
    await expect(page.getByRole("button", { name: "Sign in" })).toBeEnabled();
  });

  test("the password can be shown and hidden", async ({ page }) => {
    await open(page, "/login");
    const password = page.getByLabel("Password", { exact: true });
    await password.fill("correct password");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(password).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "Hide password" }).click();
    await expect(password).toHaveAttribute("type", "password");
  });
});
