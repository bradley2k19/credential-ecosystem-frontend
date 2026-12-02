# Testamur UI redesign: report

Kept up to date during the work, so that a new session can resume from this file, [the brief](ui-redesign-brief.md) and [the design reference](design-reference/README.md) (whose `ADDENDUM.md` overrides the brief).

## Where the work stands

| Step | State |
| --- | --- |
| 1. Audit, bundle baseline, "before" screenshots | Done (2 December 2026) |
| 2. Checkpoint 1 | Approved by the owner on 2 December 2026, with one change: a navy navigation sidebar (decision 14). **The change is built and checked, and waits for the owner's approval** |
| 3. Public pages → student → employer → institution → staff → admin | Not started. **Do not start the public pages until the owner approves the navy sidebar.** |
| 4. Final pass | Not started |

Branch: `ui-redesign` (local only, never pushed). `main` is untouched.

**In Checkpoint 1**: the tokens, fonts, logo and icons; the component library (`src/components/ui/`); the style guide at `/design-system` (development only); the app shell for all five roles; the sign-in page; the verification result with its five verdicts and the two states that are not verdicts; the institution Overview; the Students page (owner and staff). Register, change password, Verify entry and Home only have the new name, fonts and frame for now.

## 1. Audit

### 1.1 Routes

Next.js 16.3.5 (App Router, Turbopack, React Compiler on), React 19.2.8, Tailwind CSS 4 (configured in `src/app/globals.css`), lucide-react 1.66.0, Playwright 1.64.1.

| Area | Routes |
| --- | --- |
| Public | `/`, `/login`, `/register/institution`, `/register/employer`, `/verify`, `/verify/[certificateUid]`, `/change-password` |
| Student | `/student/dashboard`, `/student/certificates/[id]`, `/student/history`, `/student/corrections`, `/student/notifications`, `/student/profile` |
| Employer | `/employer/dashboard`, `/employer/bulk`, `/employer/history`, `/employer/reports` |
| Institution | `/institution/dashboard`, `/students`, `/certificates`, `/templates`, `/templates/new`, `/templates/[id]`, `/corrections`, `/verifications`, `/reports`, `/profile`, `/staff`, `/notifications` |
| Staff | `/staff` (redirects), `/staff/students`, `/staff/account` |
| Administrator | `/admin/dashboard`, `/admin/institutions`, `/admin/audit-log` |

### 1.2 Shared components found

`AppShell` (sidebar, rail, drawer), `NotificationBell` and `NotificationsPage`, `Modal` (native `<dialog>`), `AuthShell`, `ChangePasswordForm`, `VerificationResult` + `VerificationRequestError`, `VerifiedCertificate`, `CertificatePreviewDialog`, `ScaledCertificate` + `CertificateRenderer`, `QrScannerDialog`, `CorrectionStageBadge`, `StudentCertificateBadges`, `ErrorBoundary` + `DrawingFailure`, `AssetImage`, `InstitutionStudentsPanel` (used by the owner and by staff), `StudentEditDialog`. Buttons, inputs, tables, pagination, badges and alerts are copied inline in every page; there is no component library.

### 1.3 Differences between the brief (or the boards) and the code

The code is the source of truth. "Handled" says what this redesign does about it.

| # | The brief or boards say | The code | Handled |
| --- | --- | --- | --- |
| 1 | The build prints First Load JS (§9) | Next 16 no longer prints it | `scripts/bundle-size.mjs` measures it from the running production server (§3) |
| 2 | Students: "search and pagination" (§4.2) | Neither exists. Only the newest 20 students are ever listed; older ones cannot be reached | Pagination uses the existing API. Search runs in the browser, because the API has no student search (§4, decision 8) |
| 3 | Overview: "a profile completeness nudge" (§4.2) | Only on the Profile page | Added, from data already loaded |
| 4 | Wallet panel shows the wrong-network state (§5.2) | The network is only checked after "Connect"; an already connected wallet is not recognised when the page opens | Added read-only, with a new helper next to the untouched wallet module (§5) |
| 5 | Heavy components are lazy, including the certificate renderer (§3.2 rule 8) | `/verify/[certificateUid]`, the employer page and the student pages import the renderer statically | Lazy on every verification result |
| 6 | The authoritative note is "unchanged" (DESIGN-SPEC §9) | It does not exist anywhere in the code | Added with the approved wording |
| 7 | Sidebar order of precedence (§4) | At 768–1023 px the saved preference is applied and toggling overwrites it | Changed to the brief's rules |
| 8 | Boards: "withdrew this certificate on 3 September 2026" | The API returns no revocation date | Sentence without a date |
| 9 | Boards: "Verified issuer" next to the institution's name | The verification API returns no such field | Left out: it would be a claim the result does not support |
| 10 | Boards: certificate IDs like `CERT-7F3A…` | IDs are UUIDs (`3f2b8c1e-5a6d-…`) | Real format used |
| 11 | Edit-student board: student number and login email are editable; programme is a select | The API can change neither; programme is free text | Student number stays read-only with the reason; no email field; programme stays a text field |
| 12 | Staff board shows the institution's name | The staff area makes no request that returns it, and a test asserts it calls only student endpoints | Identity card reads "Institution staff" |
| 13 | Employer board shows the company's name in the sidebar | No endpoint returns it and the session holds only the email | Identity card uses the email |
| 14 | Temporary passwords look like `vK7q 29Tm pL4x` | The server sends 32 URL-safe characters (including `_` and `-`) | Grouped in fours with spacing only, never with typed spaces, so both Copy and selecting by hand give the exact password |
| 15 | Employer history board: filters, CSV, student names, single/bulk | The API returns ID, method, result, time and certificate type only, without filters or CSV | To settle at the employer stage |
| 16 | Registering an employer ends in "awaiting verification" | Only institutions have a verification flag; employers can sign in at once. The current message is wrong for employers | Fix the wording at the public-pages stage |
| 17 | Images from the backend use `crossOrigin="anonymous"` (§3.2 rule 7) | True in the renderer; `AssetImage` (logos in the interface) has no `crossOrigin` | Left as it is |
| 18 | British English throughout | "Program name", "Enrollment year", "Program" in several places | Corrected on each page as it is migrated |
| 19 | Suites "in `e2e/`" | Four suites; three use an in-browser mock, the editor sweep needs a real account | The sweep can now also run on the mock (`EDITOR_SWEEP_MOCK=1`) |
| 20 | Not mentioned | Unused files: `DashboardPage`, `ProtectedRoute`, `src/app/(protected)/layout.tsx`, the starter SVGs in `public/`; the page title is still "Create Next App" | Title fixed now; dead files in the final pass |

### 1.4 Answers to the designer's open questions (ADDENDUM §7)

1. **Anonymous checks and the student.** The student's history shows the company's name, or "Anonymous". The student is also notified of anonymous checks ("an anonymous verifier"), unless they turned notifications off, at most once per certificate and result in 24 hours. The board's statement is correct.
2. **On-chain state Missing.** "Retry on-chain step" already exists for both Missing and Failed. Keep it on both.
3. **Tampered banner.** The system does not alert the administrator about tampered results. Only a status mismatch (blockchain says revoked, database says active) reaches the admin audit log. The student and the institution are notified of a tampered result. Telling the institution to contact the platform administrator is therefore right.
4. **Grant issuer access.** The API requires the institution to be verified **and** to have a linked wallet, refuses when the wallet is already an issuer, and needs the blockchain to be readable. The interface already disables the button in exactly these cases.
5. **Issuer status Unknown.** Confirmed: the role could not be read from the blockchain in time.
6. **Checking the registration number.** The owner's decision, at the administrator stage.
7. **"Before" strings** come from the code: see §6.

### 1.5 Current UX problems to solve

1. On a 375 px phone the Students page is 835 px wide: the whole page scrolls sideways.
2. Institutions cannot see, edit or find any student beyond the newest 20.
3. Verdicts rely on typed characters (✓ ! × …) for icons, and the revoked verdict is amber, close to a caution.
4. A failed check looks like a small grey note, easily read as a result. A rate limit says "try again" but offers no time and an enabled button.
5. The wallet panel shows "Connect Wallet" to somebody who is already connected, and never says the network is wrong.
6. Every page repeats itself: an eyebrow, a title, then often a second eyebrow and the same title (Students).
7. Ten flat navigation items for institutions, in no task order.
8. Times follow the browser's locale and zone ("Jul 14, 2026" on a US browser), so two people read different dates for the same event.
9. The one-time password box is an alarm-coloured panel without a copy button on the Students page, with a link-like "Dismiss password".
10. Loading is plain text everywhere, so content jumps when it arrives.

### 1.6 "Before" screenshots

`docs/screenshots/before/<role>/<page>-<width>.png`, taken from the `main` build with mocked data by `e2e/screenshots.spec.ts` (47 views).

## 2. Test results

Every Playwright suite runs against the production build (`npm run build`, `npm start`), with the mocked API; no test touched the real backend.

| Check | `main` | Checkpoint 1 |
| --- | --- | --- |
| ESLint, TypeScript | Pass | Pass, also at each commit |
| Production build | Pass | Pass |
| `notifications-corrections`, `bulk-reports-scanner`, `staff-forced-password` | 39 of 39 | 39 of 39 |
| `template-editor-sweep` (mock mode) | 2 of 2 | 2 of 2, with the same limits on commits and renders |
| `redesign` (new): verdicts, sidebar rules, wallet states, Students, sign in, `/design-system` is 404; since the navy sidebar also its colours and every focus ring | | 30 of 30 |
| `accessibility` (new): axe, WCAG 2.2 A and AA, on 22 views at 375 and 1440 px, and the navigation of the five roles as a sidebar, a rail and a phone menu; no sideways scroll at 375 px on 28 addresses | | 87 of 87 |
| Total | 41 of 41 | 158 of 158 (140 of 140 before the navy sidebar) |

Notes:

- Right after a build, the first one to three tests sometimes ran into Playwright's 5 s limit on this computer, while the server and the browser were cold. They passed on every repeat, and the final complete run had no failure. Measured warm, a result page shows its verdict after about 0.4 s and the drawn certificate after about 0.8 s.
- Axe is automatic and finds only part of the problems. Keyboard use and focus are covered by `redesign`. No test with a real screen reader has been done yet.
- The wallet was tested with a stand-in, not with the real MetaMask extension. Please try the Overview card with yours.

## 3. Bundle sizes (public routes)

First Load JS, gzip, in kB (1 kB = 1,000 bytes), measured with `npm run bundle-size` against `npm start`: every script in the server-rendered HTML, without the legacy polyfills that current browsers skip. Budget: at most +5 kB per route. Fonts are not JavaScript and are not counted.

| Route | `main` | Checkpoint 1 | Change |
| --- | ---: | ---: | ---: |
| `/` | 138.9 | 139.1 | +0.2 |
| `/login` | 143.1 | 147.2 | +4.1 |
| `/register/institution` | 143.8 | 144.4 | +0.6 |
| `/register/employer` | 143.8 | 144.4 | +0.6 |
| `/verify` | 145.3 | 145.7 | +0.4 |
| `/verify/[certificateUid]` | 169.6 | 159.1 | −10.5 |

The navy sidebar changed none of these figures: public pages do not load the shell.

`/login` first came out at +7.9 kB. It was brought down by rendering its text, links and artwork on the server, keeping one component per file, dropping `class-variance-authority`, and opting four tiny wrappers out of the React Compiler's cache. Only 0.9 kB is left there, so nothing more should be added to that page's client code.

`/`, `/register/*` and `/verify` still have their old or interim content. Their figures will move at the public-pages stage.

## 4. Decisions

1. **Names and places.** The brief was inside the design folder and is now `docs/ui-redesign-brief.md`; the folder is `docs/design-reference/`, as its README asks.
2. **Design direction.** As approved: registry blue (`#283A9C`), Source Serif 4 for titles, Source Sans 3, Source Code Pro, neutral surfaces, plain words.
3. **Three font faces, not two.** Approved in ADDENDUM §3. The serif is one weight (600) without the optical-size axis, to keep the file small; large titles are very slightly sturdier than on the boards. It is preloaded on the public pages that use the new frames, and nowhere in the app.
4. **Page titles** are 32/40 from 768 px and 28/36 on phones. The Overview and Students boards show 28/36, but DESIGN-SPEC §3 and about 25 other boards say 32/40.
5. **Native `<dialog>`** for dialogs, drawers and confirmations instead of Radix: the browser already traps focus, closes on Escape and makes the page inert, and it costs nothing. Radix is used for the popover only. Focus is returned to the opener when a dialog closes.
6. **No `tailwind-merge` and no `class-variance-authority`.** Variants are plain records. Both would have cost the public pages part of their budget for little.
7. **One bell.** There were two in the page, one hidden. The top bar now has a single one for every width.
8. **Student search runs in the browser.** The API has none. The first search reads the list in batches of 100, up to 2,000 students, then filters by name, number and email, ignoring accents. A `search` parameter in the API would be better for large institutions (see §8).
9. **Wallet states** are ordered by what blocks issuing first: no extension, not connected, not linked, waiting for approval, different account, wrong network, ready.
10. **Classification and student number stay on a verification result.** The boards leave them out, but verifiers see them today and compare them with the paper copy.
11. **Teal is bridged to blue** in `globals.css`, so pages not migrated yet do not show a second accent. Their layouts and badges are still the old ones. Remove the bridge in the final pass.
12. **The editor hides the shell's top bar** from 1024 px, as its board shows. Sign out and the bell are one click away, on any other page.
13. **Employer history, the student's on-chain wording, public home and register pages** are untouched by design: they belong to the next stages.
14. **Navy navigation** (requested by the owner after Checkpoint 1; ADDENDUM §4b). The sidebar, the 64 px rail and the phone drawer are navy for all five roles. The top bar and every page stay light. No page was changed.
    - The colours are tokens (`--sidebar-*`). Three values are in the addendum's table but not in its `tokens.css`, so they were given names here: `--sidebar-divider`, `--sidebar-success` and `--sidebar-platform-bg`.
    - The focus ring is set once, on the navy container (`on-navy`), so no control inside can be missed. The scrolling list also got side padding: it used to cut off the left and right of a focused link's ring.
    - The rail shows the white mark instead of the blue app tile, because the logo is white on navy.
    - The navigation is now one component, `SidebarNav`, used by the sidebar, the rail and the drawer (it was written twice), and it is in the style guide.
    - Not covered by the addendum, so chosen here: the drawer's "Signed in as" line uses the secondary colour (`#B9C4F0`), "Sign out" in the drawer is an outlined white button, and the square with an institution's initials has a thin light border, so that a dark brand colour does not vanish into the navy.
    - The count on a rail icon keeps its number instead of a plain dot, because a test asserts it.
    - Checked with axe for every role as a sidebar, a rail and a phone menu, and by tabbing through every control: each one has the whole 2 px brass ring.
    - That check also showed that focus rings faded in from the text colour, because colour transitions include the outline. The ring's colour is now always set in `globals.css`, so it appears at once, everywhere in the app.

## 5. Changes to behaviour or behaviour-adjacent code

None of these files changed: `api.ts`, `session.ts`, `AuthContext`, `wallet.ts`, `contract.ts`, `onChain.ts`, `liveCounts.ts`, `useWorkspaceGuard.ts`, `CertificateRenderer`, `ScaledCertificate`, the PDF export and the QR code generation. No route URL changed.

| Change | Why |
| --- | --- |
| Sidebar: at 768 to 1023 px it always starts as the rail, and expanding it is not saved | Brief §4, rule 1 |
| `/verify/[certificateUid]` starts empty for every new ID | The new "try another ID" form would otherwise have left the previous verdict on screen, next to the new ID, until the answer came |
| A failed check on the employer page has a "Try the check again" button, with the same ID and method | Brief §5.1 |
| After a rate limit the retry button is disabled until the wait is over; before, "Try again" was enabled at once. Nothing is sent automatically | Brief §5.1 |
| Sign in: the button is disabled for the wait after too many attempts, and comes back when another email is entered | Login board |
| Sign in: a button shows the password | Login board |
| Students: paging (existing API parameters) and search (decision 8); what was typed in the add form survives closing it | Brief §4.2 |
| Students, add form: the same rules as before (required fields, a valid email, a whole number for the year), now explained under each field instead of in browser bubbles | Brief §5.6 |
| Overview makes two more requests that already existed: the three newest pending corrections and the report summary | Overview board |
| Overview reads the wallet's account and network when it opens (`src/lib/walletState.ts`), without a prompt. Switching still goes through `connectWallet()` | Brief §5.2 |
| The certificate renderer and the QR scanner are loaded on demand on the public pages | Brief §3.2, rule 8 |
| All dates in pages that used the shared helpers are now British, in Mauritius time. Four ad hoc formats remain on pages not migrated yet (employer reports, issued certificates, templates) | Brief §3 |
| Notification times are exact ("Today, 08:04 MUT") instead of relative ("5 minutes ago") | Notification boards |
| Results are marked `noindex`; page titles say what the page is | A result page carries a person's name |
| `AssetImage`, `StudentCertificates`: no change except one `relative` class on the student's table, which stopped `/student/dashboard` from scrolling sideways | Brief §3.2, rule 1 |

### Test changes

Every assertion is kept. Only names and places changed:

| Suite | Change |
| --- | --- |
| `notifications-corrections` | The bell selector no longer names a placement (there is one bell); "View all" is "See all notifications" |
| `bulk-reports-scanner` | Verdict titles ("Valid certificate", "Revoked certificate"), "Reason given by the issuer", the caption over the drawing, and "The check did not finish" |
| `staff-forced-password` | "Account" in the sidebar is "My account" in the top bar; the add-student form is found by its test id, and its labels are British ("Programme", "Enrolment year", "Add student"); the password field is matched exactly, because of "Show password" |
| `template-editor-sweep` | The password field is matched exactly; optional mock mode |
| New: `redesign`, `accessibility`, `screenshots` | See `e2e/README.md` |

## 6. Copy that carries meaning

"Before" is taken from the code on `main`.

| Message | Before | After |
| --- | --- | --- |
| Tampered | "Do not trust this certificate" · "Certificate details do not match" · "This certificate's details do not match its blockchain record and should not be trusted. Contact the issuing institution directly before relying on it." | "Do not trust this certificate" · "The stored certificate no longer matches the fingerprint recorded on the blockchain when it was issued." · "Data integrity warning: Its contents may have been altered after issue. We are not showing its details so that altered information cannot be mistaken for the real certificate." · "Next: contact the institution using details you find yourself, not ones on the certificate." |
| Authoritative note | Did not exist | "This is how the certificate was issued. Only the verification result above is authoritative. If you were given a printed or digital copy, compare it with this one." |
| Could not complete | "Verification could not be completed" · "[server message] This is not a verification result — please try again shortly." | "The check did not finish" · "A network or server problem interrupted it. This tells you nothing about the certificate, good or bad." · the server's message in small print |
| Rate limited | "Too many verification requests" · "[server message] This is not a verification result." | "Please wait before checking again" · "There have been a lot of checks from this connection in a short time. This tells you nothing about the certificate." · the wait and the time · "We will not retry on our own." |
| Valid | "Certificate verified" · "This certificate is genuine, active, and its details match its blockchain record." | "Valid certificate" · "It matches its public blockchain record, has not been changed and has not been revoked." |
| Revoked (result) | "Certificate revoked" · "This certificate was genuinely issued, but the issuing institution has since revoked it. It should not be accepted as a current credential." | "Revoked certificate" · "The issuer withdrew this certificate. It is no longer a valid qualification." · "Next: do not accept it. Ask the holder for their current certificate." |
| Revoked, records disagree | "The issuer's records and the blockchain disagree about this certificate. Treat it as revoked." | "The issuer’s records and the blockchain disagree; treat it as revoked." |
| Pending-chain | "Blockchain confirmation pending" · "…appears legitimate… This is not a failure — try again later…" | "Not yet confirmed" · "This certificate exists, but its public blockchain record is still being confirmed. This usually takes a few minutes." · "Next: do not rely on it yet. Check again later." |
| Not found | "Certificate not found" · "No certificate exists with this ID. Check that the ID was entered correctly." | "No certificate with this ID" · "No certificate on this platform has the ID you entered." |
| One-time password (students) | "Student account created. Save this temporary password now; it will not be shown again." · "Share it with the student securely. They must change it when they first sign in." · "Dismiss password" | "Share this securely. They must change it when they first sign in. It will not be shown again." · "I have copied it" |
| Changes affect future only (student) | Unchanged | Unchanged |
| QR notice, signature authorisation, revocation, one-time password (staff) | Unchanged so far | At the institution stage |

## 7. New dependencies (exact versions)

| Package | Version | For |
| --- | --- | --- |
| `@radix-ui/react-popover` | 1.3.1 | The "What is a wallet?" popover. Only on the Overview |
| `clsx` | 2.1.1 | Joining class names |
| `@axe-core/playwright` (dev) | 4.14.1 | Accessibility checks |

## 8. Risks and questions for the owner

1. **Issuing to older students is not possible today.** The issuing form reads only the 20 newest students, so an institution with more cannot pick the others. It is a bug on `main`, not a redesign question. **The owner agreed (2 December 2026): fix it when the Certificates page is migrated.**
2. **Date fields follow the browser's language.** `<input type="date">` shows `mm/dd/yyyy` in a US-English browser and the British order in a British one, and a page cannot change that. **The owner accepted the browser's own fields (2 December 2026).** Do not build a custom date picker.
3. **Search on very large institutions** reads up to 2,000 students in the browser. A `search` parameter in the API would remove the limit, but it means a backend change.
4. **The old and the new look live side by side** until every role is migrated. For example, a revoked badge is still amber in the employer's history and red on a result.
5. **Employers are told their registration "is awaiting verification"**, which is not true: they can sign in at once. To be corrected with the register pages.
6. **The "Verified issuer" mark** from the desktop board is left out, because the verification API does not return it. It would need a backend change.

7. **Students table at 768 px.** The "Edit" column is beyond the right edge of the card and is reached by scrolling inside it. Found while checking the rail; not changed, because only the shell was to be touched. To be fixed at the institution stage (a narrower minimum width).

## 9. Screenshots

- After: `docs/screenshots/<role>/<page>-<width>.png`, for the pages of this checkpoint: `public/login*`, `public/verify-*`, `institution/overview*`, `institution/students*`, `institution/notifications-panel`, `design-system/style-guide`. All were retaken with the navy navigation. `<role>/navigation` shows it for each role, as the sidebar (1440 px) and as the phone menu (375 px); the 768 px shots show the rail. The other pages are not retaken: they still have their old content.
- Before: the same names under `docs/screenshots/before/`. Their right edge is cut by 15 px on long pages, the width of the scroll bar.

## 10. What comes next (only after the owner approves the navy sidebar)

Public pages first: Home, Verify entry, both register pages with their success states, the forced password change and the QR scanner dialog. Boards: `Home`, `VerifyEntry`, `RegisterInstitution`, `RegisterEmployer`, `ChangePassword`, `PublicPhones`. Then student, employer, institution (Certificates, Profile, Templates and the editor last), staff, administrator, and the final pass.

To resume: check out `ui-redesign`, read this file and `docs/design-system.md`, run `npm install`, then `npm run dev` and open `/design-system`.
