# Testamur UI redesign: report

## Route checklist (4 December 2026)

Every route in the [board → route map](design-reference/README.md). **All 34 are done**, and all 34 were checked again after the owner's feedback (section 13): plain titles on the 27 signed-in ones, and no text cut off at 1440, 1024, 768 or 390 px on any of them. "Done" means rebuilt to its board and, for signed-in pages, to the six rules of ADDENDUM §8.7 as the owner changed them. Where the system does not support something on a board, the page says what is true instead (sections 4, 12 and 13).

| Area | Routes | Boards |
| --- | --- | --- |
| Public | ☑ `/` · ☑ `/verify` · ☑ `/verify/[certificateUid]` · ☑ `/login` · ☑ `/register/institution` · ☑ `/register/employer` · ☑ `/change-password` | `DirD`, `VerifyEntry`, `VerifyStates`, `Login`, `RegisterInstitution`, `RegisterEmployer`, `ChangePassword`, `PublicPhones` |
| Student | ☑ `/student/dashboard` · ☑ `/student/certificates/[id]` · ☑ `/student/history` · ☑ `/student/corrections` · ☑ `/student/notifications` · ☑ `/student/profile` | `DirDApp` screen 1, the `Student…` boards, `FinalPhones` |
| Employer | ☑ `/employer/dashboard` (new order of the result) · ☑ `/employer/bulk` · ☑ `/employer/history` · ☑ `/employer/reports` | `DirDApp` screen 2, the `Employer…` boards, `FinalPhones` |
| Institution | ☑ `/institution/dashboard` (rebuilt again, to `Overview`) · ☑ `/institution/certificates` · ☑ `/institution/templates` · ☑ `/institution/templates/new` · ☑ `/institution/templates/[id]` · ☑ `/institution/corrections` · ☑ `/institution/students` · ☑ `/institution/staff` · ☑ `/institution/verifications` · ☑ `/institution/reports` · ☑ `/institution/profile` · ☑ `/institution/notifications` | `Overview`, `Students`, `EditStudentDialog`, the `Inst…` boards |
| Staff | ☑ `/staff/students` · ☑ `/staff/account` | `DirDApp` screen 4, `StaffStudents`, `StaffAccount` |
| Administrator | ☑ `/admin/dashboard` · ☑ `/admin/institutions` · ☑ `/admin/audit-log` | `DirDApp` screen 5, `AdminInstitutions`, `AdminDialogs`, `AdminAudit` |

Boards that are not routes: ☑ `Main`, `Components`, `LogoGuidelines`, `States`, `VerifyStates`, `EmployerBulkDialog`, `InstIssueFlow`, `InstEditorSmall`. ◐ `Components2`: its toast, tabs and dropdown menu were not built, because no page uses them; its filter bar and date range are the same fields on each page instead of one component.

---

Kept up to date during the work, so that a new session can resume from this file, [the brief](ui-redesign-brief.md) and [the design reference](design-reference/README.md) (whose `ADDENDUM.md` overrides the brief).

## Where the work stands

| Step | State |
| --- | --- |
| 1. Audit, bundle baseline, "before" screenshots | Done (2 December 2026) |
| 2. Checkpoint 1 | Approved by the owner on 2 December 2026, with one change: a navy navigation sidebar (decision 14), also approved |
| 3a. Public pages | Done (2 December 2026): Home, Verify entry, both register pages with their success states, the forced password change, the QR scanner dialog, and a page for addresses that do not exist |
| 3b. Student | Done (2 December 2026): My certificates, the certificate, verification history, corrections, notifications, profile. The institution's Notifications page is the same component, so it is done too |
| 3c. Employer | Done (2 December 2026): Verify, Bulk verify, History, Reports |
| 3d. Direction D: charcoal, paper and brass, public pages | Done (4 December 2026), section 11 |
| 3e. Direction D inside the app: student, employer, institution, staff, administrator | Done (4 December 2026), section 12 |
| 3f. The owner's feedback on Direction D: plain titles, the Overview's original content, no text cut off, a calmer employer result | Done (4 December 2026), section 13 |
| 4. Final pass | Dead code and the old colour bridge are removed. Left: what the owner decides, and a test with a real wallet, camera and screen reader |

Branch: `ui-redesign`, pushed and merged into `main` on 4 December 2026, when the owner asked for it. Until then it was local only.

**In Checkpoint 1**: the tokens, fonts, logo and icons; the component library (`src/components/ui/`); the style guide at `/design-system` (development only); the app shell for all five roles; the sign-in page; the verification result with its five verdicts and the two states that are not verdicts; the institution Overview; the Students page (owner and staff).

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

| Check | `main` | Checkpoint 1 | Public pages | Student | Employer |
| --- | --- | --- | --- | --- | --- |
| ESLint, TypeScript | Pass | Pass, also at each commit | Pass | Pass | Pass |
| Production build | Pass | Pass | Pass | Pass | Pass |
| `notifications-corrections`, `bulk-reports-scanner`, `staff-forced-password` | 39 of 39 | 39 of 39 | 40 of 40, with one new test | 40 of 40, no selector changed | 41 of 41, with one new test |
| `template-editor-sweep` (mock mode) | 2 of 2 | 2 of 2, with the same limits on commits and renders | 2 of 2 | 2 of 2 | 2 of 2 |
| `redesign` (new): verdicts, sidebar rules, wallet states, Students, sign in, `/design-system` is 404; since the navy sidebar also its colours and every focus ring; since the public pages also starting a check, registering and the first password | | 30 of 30 | 37 of 37 | 45 of 45 | 48 of 48 |
| `accessibility` (new): axe, WCAG 2.2 A and AA, on 22 views at 375 and 1440 px, and the navigation of the five roles as a sidebar, a rail and a phone menu; no sideways scroll at 375 px on 28 addresses; since the public pages also their problems, success states, menu and scanner | | 87 of 87 | 98 of 98 | 116 of 116 | 126 of 126 |
| Total | 41 of 41 | 158 of 158 (140 of 140 before the navy sidebar) | 177 of 177 | 203 of 203 | 217 of 217 |

Notes:

- Right after a build, the first one to three tests sometimes ran into Playwright's 5 s limit on this computer, while the server and the browser were cold. They passed on every repeat, and the final complete run had no failure. Measured warm, a result page shows its verdict after about 0.4 s and the drawn certificate after about 0.8 s.
- Axe is automatic and finds only part of the problems. Keyboard use and focus are covered by `redesign`. No test with a real screen reader has been done yet.
- The scanner was tested with a drawn camera picture and with image files, not with a real camera. Please scan a printed certificate with your phone, on the new pages.
- If `npm run build` fails in `.next/dev/types` after a route file was moved, delete that folder. `npm run dev` writes it, and it can be out of date.
- The wallet was tested with a stand-in, not with the real MetaMask extension. Please try the Overview card with yours.

## 3. Bundle sizes (public routes)

First Load JS, gzip, in kB (1 kB = 1,000 bytes), measured with `npm run bundle-size` against `npm start`: every script in the server-rendered HTML, without the legacy polyfills that current browsers skip. Budget: at most +5 kB per route. Fonts are not JavaScript and are not counted.

| Route | `main` | Checkpoint 1 | Now | Change from `main` |
| --- | ---: | ---: | ---: | ---: |
| `/` | 138.9 | 139.1 | 142.5 | +3.6 |
| `/login` | 143.1 | 147.2 | 147.4 | +4.3 |
| `/register/institution` | 143.8 | 144.4 | 148.3 | +4.5 |
| `/register/employer` | 143.8 | 144.4 | 148.3 | +4.5 |
| `/verify` | 145.3 | 145.7 | 145.8 | +0.5 |
| `/verify/[certificateUid]` | 169.6 | 159.1 | 159.3 | −10.3 |

The navy sidebar changed none of these figures: public pages do not load the shell.

`/login` first came out at +7.9 kB. It was brought down by rendering its text, links and artwork on the server, keeping one component per file, dropping `class-variance-authority`, and opting four tiny wrappers out of the React Compiler's cache. Home first came out at +5.4 kB and the register pages at +5.3 kB. Now the server draws Home's buttons and icons, and the server pages hold the text of every registration field.

"Now" is the build at the end of the employer stage. The figures move by a few tenths at each stage, because shared code is split differently. What is left: 0.7 kB on `/login`, 0.5 kB on `/register/*`, 1.4 kB on `/`. Nothing more should be added to the client code of those pages. The QR decoder and the scanner are loaded when somebody scans, and are not in these figures.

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
13. **Employer history and the student's on-chain wording** are untouched by design: they belong to the next stages.
14. **Navy navigation** (requested by the owner after Checkpoint 1; ADDENDUM §4b). The sidebar, the 64 px rail and the phone drawer are navy for all five roles. The top bar and every page stay light. No page was changed.
    - The colours are tokens (`--sidebar-*`). Three values are in the addendum's table but not in its `tokens.css`, so they were given names here: `--sidebar-divider`, `--sidebar-success` and `--sidebar-platform-bg`.
    - The focus ring is set once, on the navy container (`on-navy`), so no control inside can be missed. The scrolling list also got side padding: it used to cut off the left and right of a focused link's ring.
    - The rail shows the white mark instead of the blue app tile, because the logo is white on navy.
    - The navigation is now one component, `SidebarNav`, used by the sidebar, the rail and the drawer (it was written twice), and it is in the style guide.
    - Not covered by the addendum, so chosen here: the drawer's "Signed in as" line uses the secondary colour (`#B9C4F0`), "Sign out" in the drawer is an outlined white button, and the square with an institution's initials has a thin light border, so that a dark brand colour does not vanish into the navy.
    - The count on a rail icon keeps its number instead of a plain dot, because a test asserts it.
    - Checked with axe for every role as a sidebar, a rail and a phone menu, and by tabbing through every control: each one has the whole 2 px brass ring.
    - That check also showed that focus rings faded in from the text colour, because colour transitions include the outline. The ring's colour is now always set in `globals.css`, so it appears at once, everywhere in the app.

15. **The boards of the public pages make some claims that the system does not support.** The pages say what is true instead:

    | Board | Fact | The page says |
    | --- | --- | --- |
    | "We will email … when it is done" (institution registered) | No email is ever sent | "We do not send emails: once it is done, your institution is marked as verified when you sign in." |
    | "At least 12 characters", "Not a common password" (registering) | Registering has no password rule, here or on the server | "Use a long one that you do not use anywhere else." See §8 |
    | "At least 12 characters" (first password) | The rule is 8 characters | "At least 8 characters" |
    | "It starts with CERT-" | IDs are 36 characters like `3f2b8c1e-5a6d-…` | "It has 36 characters" |
    | "Look under the QR code" | It is beside the code when that is in a corner, under it when centred | "Look next to the QR code" |
    | "You can also paste the whole verification link" | Not supported | Left out |
    | "Capitals or lower case both work" | It was not true; now it is (§5) | Kept |
    | "A temporary password from Example University" | This page does not know the institution | "…from your institution" |
    | "Forgotten the temporary password? Ask your institution's registry for a new one." | Institutions cannot reset a student's password | Left out. See §8 |
    | "Where employers and our administrators can reach you" (contact email) | Employers never see it | "Where the platform administrator can reach you." |
    | "…with every answer and when it was checked" (bulk file) | The file has no time column | "…with every answer." |
    | Industry as a list | It is free text in the API | A text field |

16. **Public buttons have their own variants** (`navy`, `onNavy`, `onNavyOutline`) and a 56 px size, so the registry blue stays the colour of action inside the app. Small brass labels on parchment use `--brass-dark` (`#7A5A2B`, from the boards; it was missing from `tokens.css`). The large numerals on parchment are `--brass-deep` (`#A7844E`), about 5% darker than on the boards: the board's brass has a contrast of 2.7 : 1 there, and large text needs 3 : 1.
17. **Home on a phone.** After the hero and "Get started" from the phone board come the same explanations as on a desktop (the five answers, the three acts). The two large registration panels are left out there, because "Get started" already leads to both.
18. **The closing logo on Home is the official stacked file**, in blue. The board drew its tagline in brass, but the logo rules say never to recolour it.
19. **Verify entry has the footer**, which its board does not show, because its header has only "Sign in".
20. **One name for one action**: "Scan the QR code" on every public page and in the scanner's title. The employer page still says "Scan QR code" until its stage.
21. **The scanner has one way out, its close button** (and Escape), as on the board. "Cancel" did the same. The messages about the camera are unchanged.
22. **The sample certificate and its QR code are drawings.** The code is made of fixed squares and cannot be scanned.
23. **A page for addresses that do not exist**, in the calm frame. Next's own one follows the computer's colour scheme, so it is black on a computer in dark mode.

24. **The student boards also show things the API does not give.** What was done instead:

    | Board | Fact | The page |
    | --- | --- | --- |
    | Small pictures of each certificate | The list has no design; each would need its own request and the renderer | The same simple drawing on every card (not on phones, as on the phone board). The real one is on the certificate's page |
    | "Issued to Aisha Ramdin by Example University" | The list has no student name | "Open a certificate to download it, share it or ask for a correction." Each card names its institution |
    | "Revoked on 3 September", "Replaced … on 14 Sep" | No revocation date is returned | The reason and the link to the corrected certificate, without a date |
    | "Not on public record yet (with the institution's contact)" (ADDENDUM §5) | Students are not given any contact details | The institution's name, and "ask them if it takes more than a day" |
    | A filter by certificate on the history | The API has none | Left out |
    | "Bulk check" as a way of checking | Stored like a typed ID | "Entered the ID" |
    | Subjects such as "graduation date" for a correction | Requests are free text only | The certificate and its programme |
    | Date of birth on the profile | Not returned to the student | Left out |
    | "Update password", "At least 12 characters" | The rule is 8 | "Change password", with the two live rules |

25. **Corrections are one set of elements in two layouts.** From 1024 px the list is beside the chosen request, as on the board. Below that the details open under their request, one at a time.
26. **Asking for a correction also from the Corrections page**, as on the board. It offers only the active certificates without an open request (the server's own rule). The certificate's page keeps its button.
27. **The stage names for students stay** ("Waiting for the institution", "Approved, being reissued"), with the board's colours and icons. They say who has to act, and a test asserts them.
28. **A check has one neutral icon in the notifications**, not a green tick: the notification does not carry its result as data, and a green tick next to "revoked" would be wrong.
29. **The QR code is 132 px**, larger than on the board (92 px), so that it can be scanned from a phone's screen.

30. **The employer boards also show things the API does not give.** What was done instead:

    | Board | Fact | The page |
    | --- | --- | --- |
    | Company name on the identity card | No endpoint returns it | The account's email, as before |
    | "You can leave this page; results keep arriving in your history" (bulk) | Leaving the page stops the run | "Stay on this page until the last group is done: leaving it stops the run." |
    | "Full verification" on tampered and unknown rows; Previous and Next in its dialog | Each opening is another recorded check, and these rows have nothing more to show | Only on rows with details, as before. No Previous and Next |
    | Student and institution in the history | The history returns the certificate's type and programme only | Those two, and nothing for a tampered or unknown one |
    | "Single", "Bulk" in the history | A bulk check is stored like a typed ID | "Scanned the QR code", "Entered the ID" |
    | "+18% on the previous 30 days"; bars split into problems and the rest | The report has one count per day and no earlier period | Share of valid checks; bars in one colour |
    | "This year" | Reports cover at most 90 days | Last 7, 30 and 90 days, or chosen dates |

31. **"Not yet confirmed"** is the word for employers, students and the public; institutions keep "Pending-chain", as on their boards. The downloaded bulk file keeps its old words ("Pending chain"), because somebody may already process such files.
32. **A bulk row that could not be checked** is dashed, has no verdict colours and has "Try again", which sends its group again (ADDENDUM §6). The message per group stays too.

## 5. Changes to behaviour or behaviour-adjacent code

One small edit in `api.ts`: `getEmployerVerificationHistory` takes optional filters (result, from, to), which the server already accepted; without them the request is the same as before. None of these files changed: `session.ts`, `AuthContext`, `wallet.ts`, `contract.ts`, `onChain.ts`, `liveCounts.ts`, `useWorkspaceGuard.ts`, `CertificateRenderer`, `ScaledCertificate`, the PDF export and the QR code generation. No route URL changed.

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
| **IDs are put in lower case before they are checked** on the public pages (Home, Verify entry, result links, scans). The server compares them exactly, so an ID typed in capitals from paper was answered "not found". The employer page and bulk check follow at their stage | A wrong "not found" |
| Verify entry: a photo of the QR code can be read without opening the camera. It stays on the device, like in the scanner | VerifyEntry board |
| Home has a field for the ID and a scan button | Home board |
| Registering: the same required fields and email rule, now explained per field, with a summary on top that leads to each one. The contact email is checked with the same rule here instead of by the browser | RegisterInstitution board |
| Registering: "Email already registered" goes to its field. The server's general failure for an institution now explains the usual cause, a registration number that is already registered | The server sends the same answer for both |
| An employer is told that the account is ready, not "awaiting verification" | It is ready at once |
| Forced password change: the rules are ticked while typing. As before, passwords are never kept in component state, only whether each rule is met. The same form on the student profile and the staff account has the new look | ChangePassword board |
| The calm frame now belongs to `/verify/[certificateUid]` only, because `/verify` has the navy one | ADDENDUM §4 |
| My certificates also reads the student's correction requests, to say "Replaced" on a revoked certificate. The list is complete without it | Student dashboard board |
| A certificate's page draws the certificate with the component of the verification result: it appears after the page, has "Enlarge", and shows the REVOKED stamp. The PDF is made as before | Student board; brief §3.2, rule 8 |
| A problem while drawing no longer empties the page: the details, the link and the actions stay | Same protection as on results |
| Going from a revoked certificate to its corrected one starts the page again | The old certificate stayed on screen until the new one had loaded |
| Lists that fail to load have "Try again" | Brief §5 |
| Results in the student's history say "Not yet confirmed" instead of "Pending chain"; the certificate pills use the words of ADDENDUM §5 | ADDENDUM §5 |
| Employer, Verify: IDs in lower case; a photo can be read without the camera; a "Checking" card while waiting; "Check again" on a certificate that is not yet confirmed. The scanner is loaded when it is opened | Boards; brief §3.2, rule 8 |
| Bulk verification puts IDs in lower case, so the same ID in capitals is a duplicate and is found | A wrong "not found" |
| Employer history: filters by result and by day. "Check again" fills in the ID on the Verify page (`?id=`); nothing is checked, and so recorded, before Verify is pressed | EmployerHistory board |
| Reports: one press for the last 7, 30 or 90 days | EmployerReports board |
| Results are marked `noindex`; page titles say what the page is | A result page carries a person's name |
| `AssetImage`, `StudentCertificates`: no change except one `relative` class on the student's table, which stopped `/student/dashboard` from scrolling sideways | Brief §3.2, rule 1 |

### Test changes

Every assertion is kept. Only names and places changed:

| Suite | Change |
| --- | --- |
| `notifications-corrections` | The bell selector no longer names a placement (there is one bell); "View all" is "See all notifications" |
| `bulk-reports-scanner`, employer | "Scan the QR code"; the chip "Not yet confirmed"; the ID is found by its title and the badge by its text; the report's cards are "Checks" (with the number of different certificates) and a small list for the methods; "Preparing download…"; the scanner test waits for the dialog, which is now loaded on demand. One new test: a row without an answer |
| `bulk-reports-scanner`, public pages | "Scan the QR code" on `/verify`; the scanner is closed with "Close scanner" instead of "Cancel"; "Choose a photo instead". One new test: a photo read without the camera |
| `staff-forced-password`, public pages | "Temporary password", "Save and continue", "Sign out", and the new sentence about the temporary password. Labels are matched exactly, because of the buttons that show each password |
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
| Employer registered | "Account created" · "Your account has been created and is awaiting verification." (not true) | "Welcome, [company]." · "Your account is ready. Sign in to check certificates one at a time, or up to 100 at once, and to keep a record of every check." |
| Institution registered | The same text as for employers | "Welcome, [institution]." · "You are awaiting verification by the platform administrator. We do not send emails: once it is done, your institution is marked as verified when you sign in." · what can be done meanwhile |
| First password | "Choose a new password" · "You are using a temporary password. Choose your own to continue." | "Choose your own password" · "You signed in with a temporary password from your institution, so you need to set your own before you continue." |
| Scanner, privacy | "The code is read on this device; nothing is uploaded." | "The code is read on this device and nothing is uploaded. The camera stops as soon as you close this." |
| On-chain state (student) | "Confirmed on blockchain" · "Pending confirmation" · "Not yet recorded" | "On public record" · "Being recorded" · "Not on public record yet" |
| Not recorded yet (student, certificate) | "Blockchain confirmation is still pending, so the verification page may show “pending” until it completes. You can still view and share this certificate." | "Being recorded. Usually takes a few minutes. Until then, checks show “Not yet confirmed”. You can still view and share this certificate." When it failed or is missing: "Not on public record yet. … [Institution] has to record it: ask them if it takes more than a day." |
| Revoked (student, certificate) | "This certificate has been revoked by the institution." · the reason · "This certificate has been revoked and cannot be downloaded." | "This certificate was revoked by [institution]." · the reason · "Anyone who checks it sees that it is revoked. It cannot be downloaded, so that an invalid copy cannot circulate." |
| One-time password (students) | "Student account created. Save this temporary password now; it will not be shown again." · "Share it with the student securely. They must change it when they first sign in." · "Dismiss password" | "Share this securely. They must change it when they first sign in. It will not be shown again." · "I have copied it" |
| Changes affect future only (student) | Unchanged | Unchanged |
| QR notice (editor) | "The QR code, certificate ID and verification link are always included on every certificate. They cannot be removed." (in one section) | "The QR code, certificate ID and verification link are always on the certificate and cannot be removed." (always at the bottom of the settings) |
| Signature authorisation | Unchanged | Unchanged |
| Revocation | "Revoke this certificate for [name]?" · "Revocation is permanent and cannot be undone. Every employer or verifier who checks this certificate will see it as revoked, together with the reason you give below." | "Revoke this certificate?" · "Will happen: anyone who verifies it sees “Revoked” and your reason, straight away. MetaMask then asks you to approve the public record of the revocation." · "Will not happen: it is not deleted. Revoking is permanent and cannot be undone." |
| Saved, but not recorded | "The certificate is saved in the database, but its on-chain record is incomplete. Use “Retry on-chain step” in the list to finish it." | The same, and "Until it is recorded, anyone who checks it sees “not yet confirmed”." |
| One-time password (staff) | "Staff account created. Here is their temporary password." · "Share this securely. …" · "I have saved it" | "[Name] was added. Here are their sign-in details." · the same sentence · "I have copied it" |
| Changes affect future only (profile) | Not on the page | "Changes affect only certificates you issue from now on. Certificates already issued keep the details they were issued with." |

## 7. New dependencies (exact versions)

| Package | Version | For |
| --- | --- | --- |
| `@radix-ui/react-popover` | 1.3.1 | The "What is a wallet?" popover. Only on the Overview |
| `clsx` | 2.1.1 | Joining class names |
| `@axe-core/playwright` (dev) | 4.14.1 | Accessibility checks |

## 8. Risks and questions for the owner

1. **Issuing to older students is not possible today.** The issuing form reads only the 20 newest students, so an institution with more cannot pick the others. It is a bug on `main`, not a redesign question. **Fixed on 4 December 2026**, as agreed with the owner.
2. **Date fields follow the browser's language.** `<input type="date">` shows `mm/dd/yyyy` in a US-English browser and the British order in a British one, and a page cannot change that. **The owner accepted the browser's own fields (2 December 2026).** Do not build a custom date picker.
3. **Search on very large institutions** reads up to 2,000 students in the browser. A `search` parameter in the API would remove the limit, but it means a backend change.
4. **The old and the new look side by side**: no longer, every role is migrated.
5. **Registering accepts any password, even one character.** There is no minimum on the server, only for changing a password (8). A rule in the form alone would not protect anything, so none was added. Recommended: the same minimum of 8 on the server, then the form can show it.
6. **The "Verified issuer" mark** from the desktop board is left out, because the verification API does not return it. It would need a backend change.
7. **A student who loses the temporary password is locked out.** An institution can reset its staff member's password but not a student's. It needs a backend change.
8. **A registration number that is already registered** is answered with a general error. A clear answer from the server would let the form point at the field.
9. **Wide tables between 768 and 1023 px**: no longer. A table that has no room for its columns becomes a list, at any window width (section 13).

## 9. Screenshots

- After: `docs/screenshots/<role>/<page>-<width>.png`, for the pages of this checkpoint: `public/login*`, `public/verify-*`, `institution/overview*`, `institution/students*`, `institution/notifications-panel`, `design-system/style-guide`. All were retaken with the navy navigation. `<role>/navigation` shows it for each role, as the sidebar (1440 px) and as the phone menu (375 px); the 768 px shots show the rail. The other pages are not retaken: they still have their old content.
- Public pages: `public/home`, `public/verify`, `public/verify-scanner`, `public/register-institution` (also `-problems` and `-done`), `public/register-employer`, `public/change-password`, `public/no-such-page`. The other public ones were retaken too.
- Student: `student/*`, all pages, with `certificate-being-recorded` and `correction-request`. `institution/notifications` was retaken with the shared page.
- Employer: `employer/*`, all pages.
- Before: the same names under `docs/screenshots/before/`. Their right edge is cut by 15 px on long pages, the width of the scroll bar.

## 11. Direction D: charcoal, paper and brass (4 December 2026)

Asked for by the owner; ADDENDUM §8, board `DirD`. Where earlier sections of this report say navy or registry blue, read charcoal.

**What changed**

- `tokens.css` has the new values under the same names, plus `--charcoal`, `--paper`, `--line` and their relatives. Classes and variants named "navy" are now "charcoal"; the `navy` button variant is gone, because it is the same as `primary`.
- Logo: the new files' colours. `tone="reversed"` (brass mark, paper name) on charcoal. Favicon and app icons were made again from `logo/`.
- Sidebar, rail and phone drawer: charcoal, with the brass-light focus ring.
- `/` rebuilt from screen 1, with the load motion and the scroll motion. It is all in `src/components/public/display.module.css`: 41 animations tied to scrolling, none that repeats, only `transform`, `opacity` and `clip-path`. None runs under reduced motion (checked).
- `/verify/[certificateUid]` rebuilt from screen 2, for all five verdicts and the two states that are not verdicts. Checking, retrying and the `data-*` attributes are as before.
- Links are charcoal with a brass underline, always visible.
- Pages not migrated yet (most of institution, staff, administrator) keep their old layout. Their slate greys, light blues and teal now point to the warm palette. I looked at every page of every role at 1440 px: the only cool colours left are inside the institutions' own certificates.

**Decisions**

- The evidence panel has no characters. The verification API returns only the outcome, not the two fingerprints, so the eight blocks are drawn matched, different or empty. Inventing characters would be false evidence. To show the real ones, the API would have to return both fingerprints.
- "Verified issuer" is left out, because the API does not return it. The step says "Only institutions vetted by the platform can issue certificates here."
- "Printed under the QR code" is "next to", and the example ID looks like a real one instead of "CERT-…".
- The brass strip of facts moves with the page instead of by itself: content that moves for more than five seconds needs a pause button (WCAG 2.2.2).
- Sign in, Verify entry, registering and the first password keep their dark panels. §8.2 does not list them, but their recoloured boards show them in charcoal.
- Employer and bulk results keep the card layout of their own boards.
- The institution Overview and the numbered sidebar of screen 3 were not rebuilt: the request was for the sidebar's colours. So there are no counters yet.
- The quotes on Home are marked "Illustrative people and quotes", as on the board.

**Contrast**

| Where | Finding | What was done |
| --- | --- | --- |
| The italic word in headlines and the large "04" on paper | The board's brass has 2.7 : 1; large text needs 3 : 1 | `--brass-deep` `#9A7841`: 3.5 : 1 on paper, 3.2 : 1 on paper-2 |
| Links and ghost buttons | Charcoal is the colour of text too | Links are underlined in brass; ghost buttons are bold |
| Input borders (`--neutral-300` on white) | About 2.3 : 1. The token is the design's own, and the old one was lower | Left as designed. A darker border would reach 3 : 1 |

**Tests**: 217 of 217 on the production build, including axe on every migrated page. Changed, with the same assertions: the two colour constants of the sidebar tests, and "Check it" instead of "Verify" on Home. One chip on the institution's Staff page (purple, now brass) was recoloured after that run; it is a class change only.

**Bundle (kB, limit)**: `/` 142.8 (143.9), `/login` 147.4 (148.1), `/register/*` 148.3 (148.8), `/verify` 145.8 (150.3), `/verify/[certificateUid]` 165.5 (174.6).

## 12. Direction D inside the app (4 December 2026)

**What changed**

- **Sidebar**: numbered items, a brass bar on the current page, a ruled identity block. The rail keeps its icons. The top bar is paper with a thin rule.
- **Page titles**: two lines with one serif italic word, and `[ 01 ] Overview` above. *(Replaced by one plain row, section 13.)*
- **Blocks, rows, figures**: `Card` and `StatCard` are gone. `Block`, `Figures`, `AttentionRow` and the ruled `DataTable` take their place.
- **The verdict on the employer's page and in the bulk dialog** sits on the paper with the thick rule, the icon and the heavy word, and the reason is on a charcoal strip. *(What stands above and below it changed in section 13.)*
- **Overview**: one list of what needs the institution (retry, reply, wallet, profile), which its title counts; four figures; the latest checks; the issuing set-up. *(Back to its original content, section 13.)*
- **New for institutions**: Certificates with the steps in a dialog and a confirmation with a reason; Templates; the editor as a full-height tool; Corrections with the request beside the list; Verification activity; Reports; Profile with confirmations; Staff with the sign-in slip.
- **New for the administrator**: who waits, by name; security events; reasons written under what cannot be done; every action confirmed.
- Removed: the bridge from the old colours, `Card`, `Modal`, `DashboardPage`, `ProtectedRoute`, the empty `(protected)` group and the starter SVGs.

**Decisions**

- The institution's menu keeps the app's order and groups, numbered 01 to 10 (`DirDApp` lists nine in another order, without Notifications).
- Staff keep one sidebar item, and "My account" in the top bar: the brief says so (§4.3) and a test asserts it.
- The numbers of the sidebar are drawn with CSS, so that links keep their names.
- The italic word of public headlines uses `--brass-deep`, not the board's brass (see Contrast).
- The student's and employer's identity block shows the email: no endpoint read by the shell returns the name.
- Certificates: the "Live preview" has no "Enlarge". The list shows the newest 100, as the API gives them, with search and filters in the browser.
- The issuing dialog can be closed while it runs. The page then says that it is running, with "Show progress".
- Corrections: filters are the API's (pending, approved, rejected, all). There is no "Awaiting reissue" filter.
- Signatories are moved with the arrow buttons, as before, not by dragging.
- Editor: "Preview with" stays a list, because the sweep test drives it. `{{placeholders}}` keep their list too.
- Administrator: no figures for employers, approved issuers or growth, because the API has none. Institutions are filtered by verification only.
- "Check the registration number against the official register" is in the Verify dialog, as on the board (ADDENDUM §7.6). Tell me if you do not want it.

**Behaviour**

No API, session, wallet, PDF, QR or renderer file changed. What is different:

| Change | Why |
| --- | --- |
| Issuing lists every student (up to 2,000), with a search. Before, only the newest 20 | Agreed with the owner (section 8, point 1) |
| Verification activity also asks for the newest tampered one; the administrator's Overview also reads the waiting institutions and the security events | Boards. All are existing requests |
| Removing a logo or seal, archiving a signatory, revoking, and the administrator's actions ask in one kind of dialog that says what happens and what does not | Brief §5.6 |
| The issuing form names each missing field under it, with the same rules as before | Brief §5.6 |

**Contrast**

| Where | Finding | What was done |
| --- | --- | --- |
| The italic word of every title on paper | The board's brass has 2.7 : 1; large text needs 3 : 1 | `--brass-deep` `#9A7841`, 3.5 : 1, as on Home |
| Numbers of the sidebar items (`#A08A62` on charcoal) | 5.4 : 1 | As designed |
| Labels (`--brass-dark`) on paper and on paper-2 | 5.5 : 1 and 4.9 : 1 | As designed |
| Input borders (`--neutral-300`) | About 2.3 : 1 on white, as before | Left as designed. The search and ID fields have charcoal borders |

**Tests**: 281 of 281 on the production build: `redesign` 66 (18 new), `accessibility` 172 (46 new: axe on every page and its main dialogs, and no sideways scroll on any page at 375 px), the three behaviour suites 41, the editor sweep 2 (492 changes, same limits on commits and renders). ESLint, TypeScript and the build pass.

| Suite | What changed, with the same assertions |
| --- | --- |
| `bulk-reports-scanner` | The title of Reports |
| `staff-forced-password` | The title of Students; "Copy temporary password" and "I have copied it" on the staff slip |
| `redesign` | The top bar is paper; the current page has a brass bar and number (an icon in the rail) |

No `data-*` selector changed. Not covered: a real wallet, a real camera, a real screen reader.

**Bundle (kB, limit)**: `/` 142.1 (143.9), `/login` 147.4 (148.1), `/register/*` 148.3 (148.8), `/verify` 145.0 (150.3), `/verify/[certificateUid]` 165.8 (174.6). All within +5 kB of `main`.

**Screenshots**: all retaken in `docs/screenshots/`, with new ones for the issuing dialogs and the administrator's.

## 13. The owner's feedback on Direction D (4 December 2026)

Four points, which override ADDENDUM §8.7 and `DirDApp` where they differ. ADDENDUM §8.7 now says so (rules 1 and 2, and a note on the two pages).

### 13.1 Plain page titles

Every signed-in page starts with one row: its name (`h1`, Source Sans 3 700, 28 px, charcoal) and its main action on the right. The label, the two-line headline and the lead sentence are gone. The big headlines stay on the public pages. There is exactly one `h1` per page, and a test checks it.

- The names are those of the sidebar. "Verify" is "Verify a certificate", as in the browser tab. A student's certificate is named after its type, with the way back above it; its status and its institution are now in "Details". The template editor shows the template's name in its own bar, so its `h1` ("New template", "Edit template") is for screen readers; below 1024 px its notice has a plain title.
- What only a title or a lead sentence said has moved to the part of the page it is about:

| Page | Moved to |
| --- | --- |
| Certificates | What MetaMask will ask, and "Approved to issue as 0x…": the heading of "Issue a certificate" |
| Templates | "2 of 20 in use. Each certificate keeps the design it was issued with.": the heading of "Your templates" |
| Corrections (institution) | How a correction works: a remark under the list |
| Bulk verify | The limit of 100, and that checks are kept: step 1 |
| History (employer), Verification history, Audit log | One line under the list: where the download is, who is named, which time zone |
| Administrator's Overview | "2 institutions awaiting verification" and "See all institutions": the heading of the list |

### 13.2 The institution's Overview

Back to the content of `Overview.dc.html`, in the Direction D style: the wallet with its four steps, each state and its one action ("Switch network" and so on); pending corrections with "View all"; profile completeness with "Go to profile"; and three figures, with "Retry on-chain step" under the second. The to-do list, the latest checks and the set-up card are removed, and the request for the latest checks with them. No `data-*` selector changed.

- The board's profile list has six items. The page has the five that the API can answer (logo, signatory, contact details, wallet, verification), as before.

### 13.3 The employer's verification result

The same order for all five verdicts, on the page and in the bulk dialog:

1. The icon and the verdict, one sentence that says what it means, and "Next".
2. Revoked only: the strip with the issuer's reason. Tampered only: the data integrity warning, because it explains why no details follow.
3. One list of details: the certificate (when it may be shown), then "Certificate ID checked", "Checked on", "Saved to your history" and "Public record". The last one holds what was said above or beside the verdict before: the revocation is confirmed or pending, the records disagree, the record is still being confirmed, or "How was this checked?".

The dashed boxes "No certificate image…" are gone; the warning and the public record row say it. The charcoal ID strip and the brass stamp exist only on the public page, which did not change.

### 13.4 Text that was cut off

A new test, `e2e/text-fit.spec.ts`, opens every page and its main dialogs at 1440, 1024, 768 and 390 px and measures every piece of text as it is drawn, against everything that could cut it. It does so twice: with the usual content, and with names, numbers and titles as long as they can reasonably get. What it and I found:

| Where | What was cut | Fix |
| --- | --- | --- |
| Headlines on `/` and on `/verify/[certificateUid]` | Their mask was as tight as the line, so it could cut what reaches past it: descenders, accents, the overhang of the italic word | The mask is now a `clip-path` that reaches past the letters on every side. Line heights of 0.90 to 0.98 are 1 to 1.05 |
| The verdict on the employer's page and in the bulk dialog | The same mask, and a line height of 0.88 | No mask; line height 1.05 |
| Students, in both roles, at 768 px | The "Edit" column was close to the edge or beyond it | Fits from 640 px of room; a list below that |
| Issued certificates, Institutions (administrator), Audit log, Verification activity, employer's History, Verification history, bulk results | Their last columns were beyond the right edge between 768 and 1280 px, and were reached only by scrolling sideways | Each table looks at its own place, not at the window: without the room for its columns it becomes a list with everything in it. Nothing scrolls sideways any more |
| Cells of those tables | Registration numbers, student numbers and column headings could not wrap | They wrap. Columns keep a minimum width, so that short words are not broken |
| Sidebar, phone menu | The name of the institution, emails and the line under them ended in "…" | They take a second line; emails break after "@" or a dot |
| Top bar | The institution's name beside the rail, and emails longer than 256 px, ended in "…" | The same |
| Change password | The email in the corner ended in "…" | It wraps |
| Filters on phones (Corrections, Certificates, Institutions, Audit log, bulk results) | The last ones were beyond the edge, in a row that scrolled sideways without a scroll bar | They wrap |
| Status pills | Long ones ("Has not changed the temporary password yet") could not wrap | They wrap inside the pill |
| Bulk results, as a list | "Full verification" stood 4 px outside its cell | Aligned with the text above |
| Student's certificate | The verification link was cut in a one-line field | A field that shows the whole link, on as many lines as it needs. It is still read-only, and still selected on focus |
| Certificate ID fields on phones: `/`, `/verify`, a public result, employer's Verify | The 36 characters did not fit | Closer letters and less padding at 16 px. On `/` and under a public result the button is now below the field |
| The same fields, at every width | The sample ID in an empty field was cut on phones | The short sample that Home had already: "3f2b8c1e-5a6d-…" |
| Templates on phones | "Page size" and "Orientation" were squeezed to almost nothing | A minimum width. The same for the date fields of Reports, History and Verification activity |
| Institutions (administrator) | "Name or registration number" was cut in the search field at 768 and 390 px | "Name or number". The field's label is unchanged |
| Template editor | Names of fonts and signatories, and the titles of signatories, ended in "…" | They wrap |

No text became smaller than its token. Not changed, on purpose: an ID shortened in the middle (`3f2b8c1e…5a6b`; the whole one is read out, shown on hover and copied), free text in a field, which scrolls with the cursor, the brass band of facts on `/`, which runs off the page by design, and the certificate itself, which is the institution's own design.

### 13.5 Tests and bundle

**Tests**: 433 of 433 on the production build: `text-fit` 146 (new), `accessibility` 172, `redesign` 72 (6 new), the three behaviour suites 41, the editor sweep 2 (same limits on commits and renders). ESLint, TypeScript and the build pass.

**Bundle (kB, limit)**: `/` 142.1 (143.9), `/login` 147.4 (148.1), `/register/*` 148.3 (148.8), `/verify` 145.1 (150.3), `/verify/[certificateUid]` 165.5 (174.6). All within +5 kB of `main`.

**Screenshots**: all retaken in `docs/screenshots/`.

| Suite | What changed |
| --- | --- |
| `redesign` | The titles; the Overview's sections; the administrator's heading. New: the order of the employer's result, for each verdict |
| `bulk-reports-scanner`, `staff-forced-password` | The titles of Reports and Students. One check of a request waits for that request, which it raced before |
| `accessibility` | Its list of views moved to `e2e/support/views.ts`, which `text-fit` uses too |
| New: `text-fit` | See above and `e2e/README.md` |

No API, session, wallet, PDF, QR or renderer file changed, and no `data-*` selector. Not covered: a real wallet, a real camera, a real screen reader.

## 14. What comes next

The owner tries the real thing: MetaMask, a camera and a screen reader, none of which the tests can do. Open questions are in section 8.

To resume: read this file and `docs/design-system.md`, run `npm install`, then `npm run dev` and open `/design-system`.
