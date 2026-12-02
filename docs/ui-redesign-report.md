# Testamur UI redesign: report

Kept up to date during the work, so that a new session can resume from this file, [the brief](ui-redesign-brief.md) and [the design reference](design-reference/README.md) (whose `ADDENDUM.md` overrides the brief).

## Where the work stands

| Step | State |
| --- | --- |
| 1. Audit, bundle baseline, "before" screenshots | Done (2 December 2026) |
| 2. Checkpoint 1 | In progress |
| 3. Public pages → student → employer → institution → staff → admin | Not started. **Do not start until the owner approves Checkpoint 1.** |
| 4. Final pass | Not started |

Branch: `ui-redesign` (local only, never pushed). `main` is untouched.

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

## 2. Test baseline on `main`

| Check | Result |
| --- | --- |
| ESLint, TypeScript, production build | Pass |
| `notifications-corrections`, `bulk-reports-scanner`, `staff-forced-password` | 39 of 39 pass |
| `template-editor-sweep` (mock API) | 2 of 2 pass |

## 3. Bundle sizes (public routes)

First Load JS, gzip, in kB (1 kB = 1,000 bytes), measured with `node scripts/bundle-size.mjs` against `npm start`: every script in the server-rendered HTML, without the legacy polyfills that current browsers skip. Budget: at most +5 kB per route.

| Route | `main` |
| --- | ---: |
| `/` | 138.9 |
| `/login` | 143.1 |
| `/register/institution` | 143.8 |
| `/register/employer` | 143.8 |
| `/verify` | 145.3 |
| `/verify/[certificateUid]` | 169.6 |
