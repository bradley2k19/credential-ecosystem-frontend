import { expect, test, type Page, type Route } from "@playwright/test";

/**
 * Browser checks for the institution staff account and the forced password change. Every API call is answered by
 * the in-browser mock below, which also behaves like the server's rules (a restricted token is refused everywhere
 * except the password change), so no backend or database is needed. Run against any running frontend.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = Record<string, any>;

const OWNER = { id: "owner-user", email: "registrar@example.test", role: "INSTITUTION" };
const STAFF = { id: "staff-user", email: "mary@example.test", role: "INSTITUTION_STAFF" };
const STUDENT = { id: "student-user", email: "katherine@example.test", role: "STUDENT" };
const PASSWORD_CHANGE_REQUIRED = { error: "You must change your temporary password before continuing.", code: "PASSWORD_CHANGE_REQUIRED" };

function staffMember(overrides: Json = {}): Json {
  return { id: "staff-1", fullName: "Mary Jackson", position: "Registrar assistant", email: "mary@example.test", isActive: true, mustChangePassword: false, createdAt: "2026-11-30T09:00:00.000Z", ...overrides };
}

function activityItems(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    id: `a-${index + 1}`,
    createdAt: new Date(Date.UTC(2026, 10, 30, 12, 59 - index)).toISOString(),
    action: index % 2 ? "INSTITUTION_STUDENT_UPDATED" : "INSTITUTION_STUDENT_CREATED",
    actionLabel: index % 2 ? "Edited a student" : "Added a student",
    actor: index % 3 ? { name: "Example University", role: "owner" } : { name: "Mary Jackson", role: "staff" },
    studentName: `Student ${index + 1}`,
  }));
}

function mockState() {
  return {
    // Login accounts: password and whether it is still temporary.
    accounts: {
      [OWNER.email]: { user: OWNER, password: "owner password", mustChangePassword: false },
      [STAFF.email]: { user: STAFF, password: "temporary-staff-pass", mustChangePassword: true },
      [STUDENT.email]: { user: STUDENT, password: "temporary-student-pass", mustChangePassword: true },
    } as Record<string, { user: Json; password: string; mustChangePassword: boolean }>,
    // Tokens the "server" treats as restricted (the mcp claim), or refuses because the owner reset the password.
    restrictedTokens: new Set<string>(),
    students: [
      { id: "s-1", fullName: "Ada Lovelace", studentNumber: "A-001", programName: "Computer Science", enrollmentYear: 2022, dateOfBirth: null, createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z", user: { email: "ada@example.test" } },
    ] as Json[],
    staff: null as Json | null,
    staffConflict: false,
    activity: activityItems(12) as Json[],
    calls: [] as { method: string; path: string; search: string; body: Json; authorization: string | null }[],
  };
}
type MockState = ReturnType<typeof mockState>;

async function installMock(page: Page, state: MockState, origin: string) {
  const cors = { "access-control-allow-origin": origin, "access-control-allow-headers": "Authorization, Content-Type", "access-control-allow-methods": "GET, POST, PUT, PATCH, OPTIONS" };
  await page.route((url) => url.pathname.startsWith("/api/"), async (route: Route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const url = new URL(request.url());
    const path = url.pathname;
    const method = request.method();
    const body: Json = request.postData() ? JSON.parse(request.postData()!) : {};
    const authorization = request.headers().authorization ?? null;
    state.calls.push({ method, path, search: url.search, body, authorization });
    const reply = (json: unknown, status = 200) => route.fulfill({ status, json, headers: cors });
    const bearer = authorization?.replace(/^Bearer /, "") ?? "";
    let match: RegExpMatchArray | null;

    if (method === "POST" && path === "/api/auth/login") {
      const account = state.accounts[body.email];
      if (!account || account.password !== body.password) return reply({ error: "Invalid credentials" }, 401);
      const token = account.mustChangePassword ? `restricted-${account.user.id}` : `token-${account.user.id}`;
      if (account.mustChangePassword) state.restrictedTokens.add(token);
      return reply({ token, user: { ...account.user, mustChangePassword: account.mustChangePassword } });
    }
    if (method === "PATCH" && path === "/api/auth/change-password") {
      const account = Object.values(state.accounts).find((item) => bearer.endsWith(item.user.id));
      if (!account || account.password !== body.currentPassword) return reply({ error: "Current password is incorrect" }, 400);
      const wasTemporary = account.mustChangePassword;
      account.password = body.newPassword;
      account.mustChangePassword = false;
      return reply(wasTemporary ? { message: "Password changed successfully", token: `fresh-${account.user.id}` } : { message: "Password changed successfully" });
    }
    // The server's rule: a restricted token is refused everywhere else.
    if (state.restrictedTokens.has(bearer)) return reply(PASSWORD_CHANGE_REQUIRED, 403);

    if (method === "GET" && path.startsWith("/api/notifications")) return reply({ unreadCount: 0, notifications: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 1 } });
    if (method === "GET" && path === "/api/institutions/me/profile") return reply({ id: "inst-1", name: "Example University", logoUrl: null, sealUrl: null, brandColor: null, signatoryCount: 0 });
    if (method === "GET" && path === "/api/institutions/correction-requests") return reply({ correctionRequests: [], pendingCount: 0, pagination: { page: 1, limit: 1, total: 0, totalPages: 0 } });
    if (method === "GET" && path === "/api/students/me/certificates") return reply({ certificates: [] });
    if (method === "GET" && path === "/api/students/me") return reply({ id: "student-1", fullName: "Katherine Johnson", notifyOnVerification: true });

    if (method === "GET" && path === "/api/institutions/students") return reply({ students: state.students, pagination: { page: 1, limit: 20, total: state.students.length, totalPages: 1 } });
    if (method === "POST" && path === "/api/institutions/students") {
      const student: Json = { id: `s-${state.students.length + 1}`, ...body, dateOfBirth: body.dateOfBirth ?? null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), user: { email: body.email } };
      state.students.unshift(student);
      return reply({ id: student.id, fullName: student.fullName, studentNumber: student.studentNumber, email: body.email, temporaryPassword: "TempStudentPass_0123456789abcdefgh" }, 201);
    }
    if ((match = /^\/api\/institutions\/students\/([^/]+)$/.exec(path))) {
      const student = state.students.find((item) => item.id === match![1]);
      if (!student) return reply({ error: "Student not found" }, 404);
      if (method === "PUT") Object.assign(student, body);
      return reply(student);
    }

    if (path === "/api/institutions/me/staff") {
      if (method === "GET") return reply({ staff: state.staff });
      state.staff = staffMember({ fullName: body.fullName, position: body.position, email: body.email, mustChangePassword: true });
      return reply({ staff: state.staff, temporaryPassword: "TempStaffPass_abcdefghijklmnopqr" }, 201);
    }
    if ((match = /^\/api\/institutions\/me\/staff\/([^/]+)$/.exec(path)) && method === "PATCH") {
      if (body.isActive === true && state.staffConflict) return reply({ error: "Your institution already has an active staff member. Deactivate them before adding or reactivating another." }, 409);
      state.staff = { ...state.staff, ...body };
      return reply({ staff: state.staff });
    }
    if ((match = /^\/api\/institutions\/me\/staff\/([^/]+)\/reset-password$/.exec(path))) {
      state.staff = { ...state.staff, mustChangePassword: true };
      return reply({ staff: state.staff, temporaryPassword: "ResetStaffPass_zyxwvutsrqponmlkji" });
    }
    if (method === "GET" && path === "/api/institutions/me/activity") {
      const page = Number(url.searchParams.get("page") ?? 1);
      const limit = Number(url.searchParams.get("limit") ?? 10);
      return reply({ activity: state.activity.slice((page - 1) * limit, page * limit), pagination: { page, limit, total: state.activity.length, totalPages: Math.max(1, Math.ceil(state.activity.length / limit)) } });
    }
    return reply({ error: `mock: no route for ${method} ${path}` }, 404);
  });
}

/** Signs the tab in directly (sessionStorage), as after a login. */
async function seedSession(page: Page, token: string, user: Json) {
  await page.addInitScript(({ token, user }) => {
    if (sessionStorage.getItem("__seeded")) return;
    sessionStorage.setItem("__seeded", "1");
    sessionStorage.setItem("credential-ecosystem-token", token);
    sessionStorage.setItem("credential-ecosystem-user", user);
  }, { token, user: JSON.stringify(user) });
}

async function signIn(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

const session = (page: Page) => page.evaluate(() => ({
  token: sessionStorage.getItem("credential-ecosystem-token"),
  user: JSON.parse(sessionStorage.getItem("credential-ecosystem-user") ?? "null"),
}));

const callsTo = (state: MockState, method: string, path: string | RegExp) =>
  state.calls.filter((call) => call.method === method && (typeof path === "string" ? call.path === path : path.test(call.path)));

async function changePasswordForm(page: Page, current: string, next: string, confirm = next) {
  await page.getByLabel("Temporary password", { exact: true }).fill(current);
  await page.getByLabel(/^New password/).fill(next);
  await page.getByLabel("Confirm new password", { exact: true }).fill(confirm);
  await page.getByRole("button", { name: "Save and continue" }).click();
}

test.describe("staff workspace", () => {
  test("staff sign in and land on Students with a one-item sidebar, an Account page and no bell", async ({ page, baseURL }) => {
    const state = mockState();
    state.accounts[STAFF.email].mustChangePassword = false;
    await installMock(page, state, new URL(baseURL!).origin);
    await signIn(page, STAFF.email, "temporary-staff-pass");
    await page.waitForURL("**/staff/students");

    const sidebar = page.locator("aside");
    await expect(sidebar.getByRole("navigation").getByRole("link")).toHaveText(["Students"]);
    const topBar = page.getByRole("banner");
    await expect(topBar.getByRole("link", { name: "My account" })).toHaveAttribute("href", "/staff/account");
    await expect(page.getByRole("button", { name: /notifications/i })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "1 student. Keep them right.", level: 1 })).toBeVisible();
    await expect(page.getByText("Ada Lovelace")).toBeVisible();
    // Nothing on the page leads to other institution areas.
    expect(await page.locator("main a[href^='/institution'], main a[href*='certificate']").count()).toBe(0);

    // Add a student: the temporary password and the forced-change note.
    await page.getByRole("button", { name: "Add student" }).click();
    const addForm = page.getByTestId("student-add-drawer");
    await addForm.getByLabel("Full name").fill("Katherine Johnson");
    await addForm.getByLabel("Student number").fill("A-777");
    await addForm.getByLabel("Login email").fill("katherine@example.test");
    await addForm.getByLabel("Programme").fill("Physics");
    await addForm.getByLabel("Enrolment year").fill("2025");
    await addForm.getByRole("button", { name: "Add student" }).click();
    await expect(page.getByText("TempStudentPass_0123456789abcdefgh")).toBeVisible();
    await expect(page.getByText("They must change it when they first sign in.")).toBeVisible();

    // Edit a student.
    await page.getByRole("button", { name: "Edit Ada Lovelace" }).click();
    await page.getByLabel("Programme").fill("Software Engineering");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect.poll(() => callsTo(state, "PUT", "/api/institutions/students/s-1").length).toBe(1);
    expect(callsTo(state, "PUT", "/api/institutions/students/s-1")[0].body.programName).toBe("Software Engineering");

    // Only student routes and nothing else were called; never notifications or the institution profile.
    const paths = [...new Set(state.calls.map((call) => `${call.method} ${call.path}`))];
    expect(paths.filter((entry) => !/^(POST \/api\/auth\/login|GET \/api\/institutions\/students|POST \/api\/institutions\/students|PUT \/api\/institutions\/students\/s-1|GET \/api\/institutions\/students\/s-1)$/.test(entry))).toEqual([]);

    await topBar.getByRole("link", { name: "My account" }).click();
    await expect(page.getByRole("heading", { name: "Account" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Change password" })).toBeVisible();
  });

  test("staff opening institution (or other) pages are sent back to Students", async ({ page, baseURL }) => {
    const state = mockState();
    await installMock(page, state, new URL(baseURL!).origin);
    await seedSession(page, "token-staff-user", { ...STAFF, role: "institution_staff", mustChangePassword: false });
    for (const address of ["/institution/certificates", "/institution/templates", "/institution/reports", "/institution/staff", "/institution/dashboard", "/student/dashboard", "/employer/dashboard", "/admin/dashboard"]) {
      await page.goto(address);
      await page.waitForURL("**/staff/students");
    }
    await page.goto("/staff");
    await page.waitForURL("**/staff/students");
    expect(state.calls.filter((call) => !call.path.startsWith("/api/institutions/students"))).toEqual([]);
  });
});

test.describe("the forced password change", () => {
  test("a new staff member: only the change page until done; then the new token, and Students", async ({ page, baseURL }) => {
    const state = mockState();
    await installMock(page, state, new URL(baseURL!).origin);
    await signIn(page, STAFF.email, "temporary-staff-pass");
    await page.waitForURL("**/change-password");
    await expect(page.getByText("You signed in with a temporary password from your institution, so you need to set your own before you continue.")).toBeVisible();
    await expect(page.locator("aside")).toHaveCount(0);

    // Every other page sends them back here.
    for (const address of ["/staff/students", "/staff/account", "/institution/certificates", "/student/dashboard"]) {
      await page.goto(address);
      await page.waitForURL("**/change-password");
    }
    expect((await session(page)).token).toBe("restricted-staff-user");

    // The same checks as the profile form.
    await changePasswordForm(page, "temporary-staff-pass", "short");
    await expect(page.getByRole("alert").filter({ hasText: "at least 8 characters" })).toBeVisible();
    await changePasswordForm(page, "temporary-staff-pass", "temporary-staff-pass");
    await expect(page.getByRole("alert").filter({ hasText: "different" })).toBeVisible();
    await changePasswordForm(page, "temporary-staff-pass", "my own password", "my own passw0rd");
    await expect(page.getByRole("alert").filter({ hasText: "do not match" })).toBeVisible();
    expect(callsTo(state, "PATCH", "/api/auth/change-password")).toHaveLength(0);

    await changePasswordForm(page, "temporary-staff-pass", "my own password");
    await page.waitForURL("**/staff/students");
    const after = await session(page);
    expect(after.token).toBe("fresh-staff-user");
    expect(after.user.mustChangePassword).toBe(false);
    await expect(page.getByText("Ada Lovelace")).toBeVisible();
    expect(callsTo(state, "GET", "/api/institutions/students").at(-1)!.authorization).toBe("Bearer fresh-staff-user");

    // Without the flag, the change page sends them home.
    await page.goto("/change-password");
    await page.waitForURL("**/staff/students");
  });

  test("a new student: the same, landing on their dashboard afterwards; Sign out is offered", async ({ page, baseURL }) => {
    const state = mockState();
    await installMock(page, state, new URL(baseURL!).origin);
    await signIn(page, STUDENT.email, "temporary-student-pass");
    await page.waitForURL("**/change-password");
    await page.goto("/student/dashboard");
    await page.waitForURL("**/change-password");
    await page.goto("/student/profile");
    await page.waitForURL("**/change-password");
    await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();

    await changePasswordForm(page, "temporary-student-pass", "student own password");
    await page.waitForURL("**/student/dashboard");
    expect((await session(page)).token).toBe("fresh-student-user");
    expect(callsTo(state, "GET", "/api/students/me/certificates").at(-1)!.authorization).toBe("Bearer fresh-student-user");
  });

  test("a 403 PASSWORD_CHANGE_REQUIRED from the API leads to the change page and keeps the session", async ({ page, baseURL }) => {
    const state = mockState();
    // The owner reset this staff member's password while they were signed in.
    state.restrictedTokens.add("token-staff-user");
    await installMock(page, state, new URL(baseURL!).origin);
    await seedSession(page, "token-staff-user", { ...STAFF, role: "institution_staff", mustChangePassword: false });
    await page.goto("/staff/students");
    await page.waitForURL("**/change-password");
    const current = await session(page);
    expect(current.token).toBe("token-staff-user");
    expect(current.user.mustChangePassword).toBe(true);
    await expect(page.getByText("You signed in with a temporary password")).toBeVisible();
  });

  test("the sign out button on the change page signs the tab out", async ({ page, baseURL }) => {
    const state = mockState();
    await installMock(page, state, new URL(baseURL!).origin);
    await signIn(page, STUDENT.email, "temporary-student-pass");
    await page.waitForURL("**/change-password");
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL("**/login");
    expect((await session(page)).token).toBeNull();
  });
});

test.describe("the owner's Staff page", () => {
  async function openStaffPage(page: Page, state: MockState, baseURL: string) {
    await installMock(page, state, new URL(baseURL).origin);
    await seedSession(page, "token-owner-user", { ...OWNER, role: "institution", mustChangePassword: false });
    await page.goto("/institution/staff");
  }

  test("no staff: the add form, then the password shown once with Copy, and the new card", async ({ page, context, baseURL }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const state = mockState();
    await openStaffPage(page, state, baseURL!);
    await expect(page.locator("aside").getByRole("link", { name: "Staff" })).toHaveAttribute("aria-current", "page");
    await expect(page.getByTestId("staff-permissions")).toContainText("Add, view and edit students.");
    await expect(page.getByTestId("staff-permissions")).toContainText("Issue or revoke certificates, or manage templates, branding, corrections, reports or staff.");
    await expect(page.getByTestId("staff-card")).toHaveCount(0);

    const form = page.getByTestId("add-staff-form");
    await form.getByLabel("Full name").fill("Mary Jackson");
    await form.getByLabel("Position").fill("Registrar assistant");
    await form.getByLabel("Email").fill("not-an-email");
    await form.getByRole("button", { name: "Add staff member" }).click();
    await expect(form.getByRole("alert")).toHaveText("Enter a valid email address.");
    expect(callsTo(state, "POST", "/api/institutions/me/staff")).toHaveLength(0);

    await form.getByLabel("Email").fill("mary@example.test");
    await form.getByRole("button", { name: "Add staff member" }).click();
    const box = page.getByTestId("staff-temporary-password");
    await expect(box).toContainText("TempStaffPass_abcdefghijklmnopqr");
    await expect(box).toContainText("Share this securely. They must change it when they first sign in. It will not be shown again.");
    await box.getByRole("button", { name: "Copy temporary password" }).click();
    await expect(box.getByRole("button", { name: "Copied temporary password" })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("TempStaffPass_abcdefghijklmnopqr");
    expect(callsTo(state, "POST", "/api/institutions/me/staff")[0].body).toEqual({ fullName: "Mary Jackson", position: "Registrar assistant", email: "mary@example.test" });

    const card = page.getByTestId("staff-card");
    await expect(card).toContainText("Mary Jackson");
    await expect(card.getByTestId("staff-status")).toHaveText("Active");
    await expect(card.getByTestId("staff-temporary-badge")).toHaveText("Has not changed the temporary password yet");
    await expect(page.getByTestId("add-staff-form")).toHaveCount(0);

    await box.getByRole("button", { name: "I have copied it" }).click();
    await expect(box).toHaveCount(0);
    await page.reload();
    await expect(page.getByTestId("staff-card")).toBeVisible();
    await expect(page.getByText("TempStaffPass_abcdefghijklmnopqr")).toHaveCount(0);
  });

  test("an active staff member: edit, deactivate (then the add form), reactivate refused while another is active, and reset", async ({ page, baseURL }) => {
    const state = mockState();
    state.staff = staffMember();
    await openStaffPage(page, state, baseURL!);
    const card = page.getByTestId("staff-card");
    await expect(card.getByTestId("staff-status")).toHaveText("Active");
    await expect(card.getByTestId("staff-temporary-badge")).toHaveCount(0);
    await expect(page.getByTestId("add-staff-form")).toHaveCount(0);

    await card.getByRole("button", { name: "Edit" }).click();
    const edit = page.getByTestId("edit-staff-dialog");
    await edit.getByLabel("Position").fill("Senior registrar");
    await edit.getByRole("button", { name: "Save" }).click();
    await expect(card).toContainText("Senior registrar");
    expect(callsTo(state, "PATCH", "/api/institutions/me/staff/staff-1")[0].body).toEqual({ fullName: "Mary Jackson", position: "Senior registrar" });

    // Deactivate, with confirmation.
    await card.getByRole("button", { name: "Deactivate" }).click();
    const confirm = page.getByTestId("confirm-staff-dialog");
    await expect(confirm).toContainText("will be signed out at once");
    await confirm.getByRole("button", { name: "Deactivate" }).click();
    await expect(card.getByTestId("staff-status")).toHaveText("Inactive");
    await expect(card.getByRole("button", { name: "Reset password" })).toHaveCount(0);
    await expect(page.getByTestId("add-staff-form")).toBeVisible();
    expect(callsTo(state, "PATCH", "/api/institutions/me/staff/staff-1").at(-1)!.body).toEqual({ isActive: false });

    // Reactivating while another is active is refused by the server: the message is shown in the dialog.
    state.staffConflict = true;
    await card.getByRole("button", { name: "Reactivate" }).click();
    await page.getByTestId("confirm-staff-dialog").getByRole("button", { name: "Reactivate" }).click();
    await expect(page.getByTestId("confirm-staff-dialog").getByRole("alert")).toContainText("already has an active staff member");
    await page.getByTestId("confirm-staff-dialog").getByRole("button", { name: "Cancel" }).click();
    state.staffConflict = false;
    await card.getByRole("button", { name: "Reactivate" }).click();
    await page.getByTestId("confirm-staff-dialog").getByRole("button", { name: "Reactivate" }).click();
    await expect(card.getByTestId("staff-status")).toHaveText("Active");

    // Reset password, with confirmation: the new temporary password once, and the badge.
    await card.getByRole("button", { name: "Reset password" }).click();
    await expect(page.getByTestId("confirm-staff-dialog")).toContainText("must choose a new one at their next sign-in");
    await page.getByTestId("confirm-staff-dialog").getByRole("button", { name: "Reset password" }).click();
    await expect(page.getByTestId("staff-temporary-password")).toContainText("ResetStaffPass_zyxwvutsrqponmlkji");
    await expect(page.getByTestId("staff-temporary-password")).toContainText("It will not be shown again.");
    await expect(card.getByTestId("staff-temporary-badge")).toBeVisible();
  });

  test("an inactive staff member shows the Inactive card and the add form", async ({ page, baseURL }) => {
    const state = mockState();
    state.staff = staffMember({ isActive: false, mustChangePassword: true });
    await openStaffPage(page, state, baseURL!);
    await expect(page.getByTestId("staff-card").getByTestId("staff-status")).toHaveText("Inactive");
    await expect(page.getByTestId("staff-temporary-badge")).toHaveCount(0);
    await expect(page.getByTestId("add-staff-form")).toBeVisible();
  });

  test("recent activity: actor, role, action and time, paged, refreshed after a change", async ({ page, baseURL }) => {
    const state = mockState();
    state.staff = staffMember();
    await openStaffPage(page, state, baseURL!);
    const items = page.getByTestId("activity-item");
    await expect(items).toHaveCount(10);
    await expect(items.first()).toContainText("Mary Jackson");
    await expect(items.first()).toContainText("Staff");
    await expect(items.first()).toContainText("added a student: Student 1");
    await expect(items.nth(1)).toContainText("Example University");
    await expect(items.nth(1)).toContainText("Owner");
    await expect(items.first().locator("time")).toHaveAttribute("datetime", state.activity[0].createdAt);

    await page.getByTestId("staff-activity").getByRole("button", { name: "Next" }).click();
    await expect(items).toHaveCount(2);
    await expect(page.getByTestId("staff-activity")).toContainText("Page 2 of 2");
    expect(callsTo(state, "GET", "/api/institutions/me/activity").at(-1)!.search).toBe("?page=2&limit=10");

    // A change brings the list back to its first page, freshly loaded.
    state.activity.unshift({ id: "new", createdAt: new Date().toISOString(), action: "INSTITUTION_STAFF_UPDATED", actionLabel: "Edited the staff member's details", actor: { name: "Example University", role: "owner" }, staffName: "Mary Jackson" });
    await page.getByTestId("staff-card").getByRole("button", { name: "Edit" }).click();
    await page.getByTestId("edit-staff-dialog").getByRole("button", { name: "Save" }).click();
    await expect(items.first()).toContainText("edited the staff member's details: Mary Jackson");
    await expect(items).toHaveCount(10);
  });

  test("the institution Students page says new students must change their temporary password", async ({ page, baseURL }) => {
    const state = mockState();
    await openStaffPage(page, state, baseURL!);
    await page.goto("/institution/students");
    await page.getByRole("button", { name: "Add student" }).click();
    const addForm = page.getByTestId("student-add-drawer");
    await addForm.getByLabel("Full name").fill("Katherine Johnson");
    await addForm.getByLabel("Student number").fill("A-777");
    await addForm.getByLabel("Login email").fill("katherine@example.test");
    await addForm.getByLabel("Programme").fill("Physics");
    await addForm.getByLabel("Enrolment year").fill("2025");
    await addForm.getByRole("button", { name: "Add student" }).click();
    await expect(page.getByText("They must change it when they first sign in.")).toBeVisible();
  });
});
