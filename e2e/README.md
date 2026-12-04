# Browser tests

## Redesign behaviour

`redesign.spec.ts` checks what the redesign must keep or add: the five verification verdicts and the two states that
are not verdicts (what each shows and never shows, retrying only by hand, the wait after a rate limit, an old verdict
never next to a new ID), the sidebar's order of precedence and the phone drawer, the numbered titles of every signed-in
page, figures without motion, the seven wallet states, what the Overview counts, the Students page (paging, search, the
add form's messages, the sign-in slip), issuing and revoking (what is asked, what is said, retrying after a cancelled
signature), the tampered notice, the confirmations of the profile, the templates and the administrator, the sign-in page, and that `/design-system` answers
404. That last check needs a production build; on a development server it is skipped.

```bash
EDITOR_SWEEP_BASE_URL=http://localhost:3000 npm run test:redesign
```

## Accessibility and small screens

`accessibility.spec.ts` runs axe (WCAG 2.2 A and AA) at 375 and 1440 px on the public pages, every verdict, the states
that are not verdicts, every signed-in page with its main forms and dialogs, the template editor, and
the charcoal navigation of every role as a sidebar, as a rail (900 px) and as the phone menu.
The certificate itself is left out: its colours belong to the institution's design. It also checks that no page
scrolls sideways at 375 px.

```bash
EDITOR_SWEEP_BASE_URL=http://localhost:3000 npm run test:a11y
```

## Text that is cut off

`text-fit.spec.ts` opens every page and its main dialogs at 1440, 1024, 768 and 390 px and measures every piece of text as
it is drawn. It fails when an ancestor, a mask, an ellipsis, its own button, pill or table cell, or the window cuts it, and when
a value does not fit its field. Every view is checked twice: with the usual content, and with names, numbers and titles as long
as they can reasonably get (`longTexts` in the mock). Not checked: the certificate itself, and an ID shortened on purpose.

```bash
npx playwright test e2e/text-fit.spec.ts
```

## Screenshots

`screenshots.spec.ts` takes the documentation screenshots into the folder given by `SCREENSHOT_DIR`, and is skipped
without it. `SCREENSHOT_ONLY` limits it to names matching a pattern, `SCREENSHOT_WIDTHS` to some widths, and
`SCREENSHOT_DESIGN_SYSTEM=1` adds the style guide (development server only).

```bash
SCREENSHOT_DIR=docs/screenshots SCREENSHOT_ONLY='^public/verify' npx playwright test e2e/screenshots.spec.ts
```

These share one mock of the whole API, `support/mockApi.ts`, with realistic sample content.

## Notifications, corrections and student editing

`notifications-corrections.spec.ts` checks the notification bell (its count; polling every 2 minutes, paused
while the tab is hidden and after 10 minutes without input, with a check on focus; and its panel), both
notification pages, the student's correction request dialog and status, the
student's notification preference, the institution's approve and reject flow, the prefilled reissue form, the
"Now revoke the original certificate" prompt, and the student edit dialog.

Every API call is answered by a mock inside the browser, so no backend, database or wallet is needed. Start the
frontend (`npm run dev`, or `npm run build` then `npm start`), then from this folder:

```bash
EDITOR_SWEEP_BASE_URL=http://localhost:3000 npm run test:notifications
```

## Institution staff and the forced password change

`staff-forced-password.spec.ts` checks the staff workspace (signing in lands on Students, with a one-item sidebar,
an Account page and no notification bell; adding and editing students; any institution, student, employer or
admin page sends staff back to Students), the forced password change for a new staff member and a new student
(only the change page until it is done, the same checks as the profile form, then the new session token and the
home page; Log out on that page), a `403 PASSWORD_CHANGE_REQUIRED` answer leading to the change page without
losing the session, and the owner's Staff page (no staff, an active member with and without a temporary
password, an inactive member, the one-time password with Copy, edit, deactivate, reactivate refused while another
is active, reset, the permissions box and the paged activity list).

The mock API applies the server's rule (a restricted token is refused everywhere except the password change), so
no backend or database is needed:

```bash
EDITOR_SWEEP_BASE_URL=http://localhost:3000 npm run test:staff
```

## Bulk verification, employer reports and the QR scanner

`bulk-reports-scanner.spec.ts` checks the employer sidebar; bulk verification (parsing, duplicates, the
100-ID limit, loading a .csv file, groups of 10 sent one after another, progress, skipped IDs sent once more,
a failed group's retry button, stopping cleanly on too many requests, the filter, the "Full verification"
dialog (verified in the same tab with the employer's token, with the certificate as issued, closed by Close or
Escape, the table unchanged) and the CSV made in the browser, with spreadsheet formulas neutralised); the reports page (the default 30 days, the 90-day limit,
cards, daily bars, top institutions, the empty state, and the CSV download with its token, filters, progress
and error); and the QR scanner (a camera stream showing a generated QR code, refusing other addresses and
plain text, verifying in place as a QR scan, stopping the camera on accept, Cancel and Escape, photos, blocked
or missing cameras, unsupported browsers and insecure pages, and a phone-sized screen).

Every API call is answered by a mock inside the browser, and the camera is replaced by a canvas stream, so no
backend, database or camera is needed:

```bash
EDITOR_SWEEP_BASE_URL=http://localhost:3000 npm run test:bulk
```

## Template editor sweep

`template-editor-sweep.spec.ts` opens the template editor from a starter and changes every control in all nine
settings sections through every option (or both ends of its range), using real mouse and keyboard input. It runs
twice: with the very long sample name and three signatories, and with the very long name and no signatories.

After every change it checks that:

- there are no console errors and no uncaught exceptions,
- the preview is drawn and not empty, and no "could not be drawn" message is shown,
- the window has not scrolled away from the editor and the page is no taller than the window,
- no section shows a validation problem,
- React committed at most 8 times, the editor rendered at most 8 times and the certificate renderer at most
  3 times (counted through a stand-in React DevTools hook, so it works on production builds too).

To run it without a backend or an account, set `EDITOR_SWEEP_MOCK=1`: it then uses the shared in-browser mock API.

Nothing is saved. If the institution has fewer than three active signatories, the sweep adds sample ones to
the signatory list it reads, in the browser only.

### Run it

1. Start the backend, and start the frontend in the mode to test:
   - development: `npm run dev`
   - production: `npm run build` then `npm start`
2. In another terminal, from this folder, with an institution account:

   ```bash
   EDITOR_SWEEP_BASE_URL=http://localhost:3000 \
   EDITOR_SWEEP_EMAIL=institution@example.com \
   EDITOR_SWEEP_PASSWORD='the password' \
   npm run test:editor-sweep
   ```

   In PowerShell, set each variable first, e.g. `$env:EDITOR_SWEEP_EMAIL = "institution@example.com"`.

The test uses the installed Google Chrome. Without it, run `npx playwright install chromium` once and set
`EDITOR_SWEEP_BROWSER=chromium`.

### Options

| Variable | Default | Meaning |
|---|---|---|
| `EDITOR_SWEEP_BASE_URL` | `http://localhost:3000` | The running frontend |
| `EDITOR_SWEEP_EMAIL`, `EDITOR_SWEEP_PASSWORD` | | Institution account used to sign in |
| `EDITOR_SWEEP_TOKEN`, `EDITOR_SWEEP_USER` | | Instead of signing in: a session token and the stored user JSON |
| `EDITOR_SWEEP_STARTER` | `classic` | Starter layout to open (`classic`, `modern`, `minimal`) |
| `EDITOR_SWEEP_MAX_COMMITS` | `8` | Most React commits allowed per change |
| `EDITOR_SWEEP_MAX_EDITOR_RENDERS` | `8` | Most editor renders allowed per change |
| `EDITOR_SWEEP_MAX_RENDERER_RENDERS` | `3` | Most certificate renderer renders allowed per change |

Each run prints a table per control and attaches it (`editor-sweep-table.md`) with every change
(`editor-sweep-rows.json`) to the test results in `test-results/`.
