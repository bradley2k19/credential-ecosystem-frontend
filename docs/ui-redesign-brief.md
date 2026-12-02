# Brief for the design agent: full UI/UX redesign and design system

Revised Dec 2, 2026

## 0. Your role and how to work

You are a senior product designer and front-end engineer. You will redesign the interface of an existing, working web application and deliver two things: a design system implemented in code, and redesigned pages for every user role. The application already works end to end and is tested. Your job is to change how it looks, feels and is organised on screen, without changing what it does.

Rules of engagement:

1. Work only in the **frontend repository** (your working directory). Do not touch the backend or smart contract repositories, and do not change any API contract.
2. Work on a new branch called `ui-redesign`. Commit in small steps, locally. **Never push and never merge into `main`**: `main` deploys straight to production.
3. Read the code before designing anything: `package.json`, `src/app`, `src/components`, `src/lib`, `e2e/` and `e2e/README.md`. The inventory in this brief comes from the project owner and may be slightly out of date. The code is the source of truth. List every difference you find in your report.
4. Keep the application working at every commit. Migrate page by page, not with one big bang.
5. Do not ask questions during the work. Where this brief is silent, choose the most conservative option and record the decision in your report. **The one exception is Checkpoint 1 (section 10): there you must stop, report and wait for approval.** Do not continue past it on your own.
6. Checks per commit:
   - **Every commit**: lint and the TypeScript check must pass.
   - **End of each role (and at Checkpoint 1)**: additionally run the production build and all Playwright suites, and record the results in the report.
7. **Keep `docs/ui-redesign-report.md` up to date as you go**, not only at the end. After each role, add what was done, what remains, decisions made and test results. Write it so that a fresh session with no memory of this one can read the report and this brief, and resume from where you stopped.
8. Use British English in all interface text (organisation, programme, colour, authorise).

## 1. The product

**Credential Ecosystem** (a working name; keep it as one constant in code so it can be changed in one place) is a platform for issuing and verifying academic certificates. It is a final year project at the University of Technology, Mauritius, and it will be demonstrated to a supervisor and to examiners, so polish, clarity and trustworthiness matter a great deal.

How it works, in plain language:

- An **institution** (a university or college) registers, is vetted by a platform administrator, completes its profile with a logo, seal and signatories, connects its own crypto wallet (MetaMask), and is approved to issue certificates.
- The institution creates accounts for its **students**, designs **certificate templates** in an editor, and **issues certificates**. Each certificate is stored in a database and its cryptographic fingerprint (a hash) is recorded on a public blockchain (Polygon Amoy test network) by a transaction that the institution signs in its own wallet.
- A **student** logs in with credentials the institution gave them, sees their certificates, downloads them as PDF, shares a verification link, and can request corrections.
- Anyone, with or without an account, can **verify** a certificate by its ID, by scanning the QR code printed on it, or by uploading a photo of the QR code. The system compares the stored certificate with the blockchain record and returns one of five verdicts (section 5.1). An **employer** can also verify up to 100 certificates at once and download reports.
- A **platform administrator** verifies institutions and grants or withdraws their authority to issue.

The product promise the interface must communicate: *a certificate is genuine, unaltered and still valid, and you can check that yourself in seconds, for free, without trusting the issuer’s database.* Every screen should reinforce trust, clarity and control, and avoid crypto-hype visuals. This is serious institutional software, not a crypto app.

## 2. Users and what they need

| Role | Context of use | What matters most |
| --- | --- | --- |
| Institution owner (registry or administration staff) | Desktop, long sessions, a lot of data entry | Efficient tables and forms, a safe issuing flow, clear wallet and blockchain status, confidence before irreversible actions |
| Institution staff (one per institution) | Desktop | A very small, focused area: students only |
| Student | Often a phone | See my certificates, download and share them, understand their status, ask for a correction |
| Employer or recruiter | Desktop or phone | Verify quickly, understand the result without any blockchain knowledge, batch verification, reports |
| Anonymous verifier (scanned a QR code) | Phone, one-off | An instant, unmistakable result with zero friction and no account |
| Platform administrator | Desktop | Vet institutions, manage issuing authority, review the audit log |

## 3. Technical context

- **Stack**: Next.js (App Router), TypeScript, Tailwind CSS. Check the versions in `package.json` and use the configuration style that matches the installed Tailwind version (for example, Tailwind 4 is configured in CSS). Icons: `lucide-react` is installed and pinned; use it. Dev tests: Playwright.
- **Allowed additions**: Radix UI primitives, `class-variance-authority`, `clsx`, `tailwind-merge` (the building blocks of shadcn/ui; you may copy shadcn-style components into the repository), and `@axe-core/playwright` as a dev dependency. **Pin every new dependency to an exact version** (no `^` or `~`), as `lucide-react` is, and list each one with its version in the report. **Not allowed**: UI kits that impose their own visual language (MUI, Chakra, Ant Design, Bootstrap), icon libraries other than lucide, animation libraries, and any dependency with a large bundle without lazy loading.
- **Do not change any route URL.** You may change navigation labels, grouping and order.
- **Light theme only in this pass.** Do not add dark mode, and do not follow `prefers-color-scheme` anywhere. Structure the colour tokens as CSS variables so dark mode could be added later, and say so in the documentation.
- **Locale, dates and times**: British English throughout. Show dates as `2 December 2026` (long) or `2 Dec 2026` (compact, in tables), never `12/02/2026` or US order. Show times in 24-hour format in Mauritius time (`Indian/Mauritius`, UTC+4). Where an exact time matters (audit log, verification activity, verification history), show the zone, for example `14:32 MUT`. Put all formatting in one shared helper (for example `src/lib/format.ts`), using `Intl.DateTimeFormat('en-GB', …)`; do not scatter ad hoc formatting through pages. Numbers use `en-GB` grouping (`1,234`).
- The app is deployed on Vercel. The backend only allows requests from the production origin and `localhost`, so test locally.

### 3.1 What you must not change

Visual and structural changes only. Leave the behaviour of the following exactly as it is, and treat their code as read-only unless a presentational change forces a tiny edit (and then report it):

- `src/lib/api.ts` (the API client and its types), `src/lib/session.ts` and `src/context/AuthContext.tsx`: the login session lives in `sessionStorage`, one session per browser tab, so that different roles can be open in different tabs. Never put session data in `localStorage`. Only UI preferences may use `localStorage` (for example the sidebar state).
- Route protection and role checks in every layout.
- `CertificateRenderer`, `ScaledCertificate`, the PDF export, the QR code generation and the template design format. The certificate itself is drawn with inline styles from a saved design, so its look belongs to the institution’s template, not to the app’s design system. You redesign the **frame around it** (the paper surface, the preview toolbars, the modal, the enlarge viewer), never the certificate.
- Wallet logic (`src/lib/wallet.ts`, contract helpers, the on-chain flow), polling modules (`src/lib/liveCounts.ts`), validation rules and every message that carries security meaning (see section 6).
- `data-testid`, `data-certificate-page` and any other `data-*` attributes, accessible names, labels and roles that the Playwright suites in `e2e/` rely on. The existing suites must keep passing. Where a selector must change because the markup legitimately changes, update the test, keep what it asserts, and list the change in your report.

If a date-format change in a page would break an existing test assertion, keep what the test asserts, update the expected string, and report it.

### 3.2 Engineering rules learned from real bugs in this project

Follow these; each one has already caused a production-quality defect:

1. A visually hidden input (`sr-only`) positions itself absolutely. **Always place it inside a `relative` label or wrapper**, otherwise the browser scrolls the whole page to a far-away input when it is clicked. This once made the template editor jump off screen.
2. The page must never turn black or blank because of the theme. No `prefers-color-scheme` rules and no dark backgrounds by default.
3. Do not use `backdrop-blur`, `filter`, `mix-blend-mode`, or `will-change` on large or sticky areas, or on the area around the certificate preview. They can blank the screen in Chrome.
4. Full-height tool layouts (the template editor) use `100dvh`, with independent scroll areas and no outer page scroll. Use `scrollbar-gutter: stable` where a scrollbar can appear and disappear, to avoid resize feedback loops with the scaled certificate preview.
5. Define components at module scope. Never define a component inside another component’s render function: it remounts on every change.
6. The editor is re-rendered on every control change and a test asserts bounds on render counts. Keep inputs controlled efficiently, memoise heavy children, and do not introduce global state that re-renders the whole editor per keystroke.
7. Images served by the backend (logo, seal, signatures) use a plain `<img crossOrigin="anonymous">`, not `next/image`. Never use `dangerouslySetInnerHTML`.
8. Heavy components stay lazy: the certificate renderer, the QR scanner and the template editor are dynamically imported. Public pages (login, verify) must not get heavier (see the bundle budget in section 9).
9. No component may keep a camera stream or timer running after it unmounts.

## 4. Information architecture and page inventory

Roles have separate areas, each with its own layout and sidebar built on one shared app shell: a sidebar with an expanded state and a 64 px icon rail with tooltips, a notification bell for institutions and students, the user’s email and logout. Keep this behaviour but redesign it.

**Sidebar state rules (these settle the order of precedence):**

1. **768 px and wider, below 1024 px**: always starts as the rail, whatever is saved. The user may expand it for the current page view; that choice is not saved.
2. **1024 px and wider**: uses the saved preference from `localStorage`. With no saved preference, it starts expanded. Toggling it here saves the new preference.
3. **Below 768 px**: no rail and no persistent sidebar. An off-canvas drawer opened from a menu button, closed by default, closed again after navigation. The saved preference is ignored and never changed.
4. **Template editor**: always opens with the rail, whatever is saved. Expanding or collapsing inside the editor is **not** saved, so leaving the editor restores the user’s normal preference.

### 4.1 Public pages (no sidebar)

- **Home `/`**: check what it does today. Design a light, credible public home page that explains the product in plain language and offers three clear entries: Sign in, Register (as an institution or as an employer), and Verify a certificate.
- **Login `/login`**: one form for all roles. Link to the public verification page. Show rate-limit messages (“Too many attempts. Please try again in about N minutes.”) clearly.
- **Register institution `/register/institution`**: email, password, name, registration number, address, contact email. The success state explains that the institution awaits verification by the administrator.
- **Register employer `/register/employer`**: email, password, company name, registration number, industry, contact email.
- **Public verification `/verify`** (ID entry plus a “Scan QR code” button) and **`/verify/[certificateUid]`** (result). This is the most important page in the product. See section 5.1.
- **Forced password change `/change-password`**: a standalone page (no sidebar) shown to students and staff who signed in with a temporary password. They cannot reach anything else until they change it. Explain why in one sentence.

### 4.2 Institution owner `/institution/*`

Sidebar items today: Overview, Students, Certificates, Templates, Corrections, Verification activity, Reports, Profile, Staff, Notifications. You may regroup them (for example Issue, People, Insights, Settings) and reorder them.

- **Overview `/institution/dashboard`**: the wallet panel (connect, link, network, issuer status; see section 5.2), a “pending corrections” card, and a profile completeness nudge.
- **Students `/institution/students`**: a table (name, student number, programme, enrolment year), search and pagination, an “Add student” form (full name, student number, date of birth, login email, programme, enrolment year) that ends with a **one-time temporary password** panel (section 5.4), and an “Edit student” dialog with the notice that changes affect only future certificates.
- **Certificates `/institution/certificates`**: the **issuing form** (student, certificate template dropdown with the default preselected, certificate type, programme, optional classification, issue date, optional graduation date) with a live preview panel, and the **issued certificates table** (student, type, programme, issue date, status Active or Revoked, on-chain indicator, template name, actions: Preview, Revoke, Retry on-chain step). Issuing and revoking are multi-step flows with wallet prompts (section 5.3). There is also a “correcting certificate” mode, entered from a correction request, which prefills the form and shows a banner.
- **Templates `/institution/templates`**: “Your templates” (cards with a scaled preview, Default and Archived badges, actions: Edit, Clone, Set default, Archive, Download sample PDF, with confirmations), “New template” from three starters (Classic, Modern, Minimal), and the starter gallery with preview controls.
- **Template editor `/institution/templates/new` and `/institution/templates/[id]`**: the densest screen. A sticky top bar (back link, template name, unsaved-changes indicator, reset, download sample PDF, “use as my default” checkbox, save). A left settings panel of about 380 px with **nine collapsible sections** (Page and theme; Border and background; Header; Title; Body; Details; Signatories; Footer; Verification), each with an error dot when it contains an invalid field, and a right pane with the live certificate preview, a preview toolbar (sample data short/long/very long names, or one of my students) and a layout status line (“Text reduced to N% to fit”, or an overflow warning). Controls include colour fields (picker plus hex), segmented controls, sliders, selects that display fonts in their own typeface, a placeholder-insert menu on text fields, a character counter, and a signatory picker with reordering. A fixed notice states that the QR code, certificate ID and verification link cannot be removed. Desktop only: below 1024 px show “Please use a larger screen to edit templates”. Archived templates open read-only with a banner.
- **Corrections `/institution/corrections`**: a table filtered by status, and a detail view showing the student’s request, the original certificate drawn as issued, and Approve (optional note) or Reject (required note), then a “Reissue corrected certificate” action and a “Now revoke the original” prompt. Show the request’s stage (section 5.5).
- **Verification activity `/institution/verifications`**: a table (date and time, certificate type and ID, student, result badge, method QR or manual, verified by) with result and date filters.
- **Reports `/institution/reports`**: summary cards (certificates issued, active, revoked, confirmed on-chain, needing attention, verifications in total and in the last 30 days, results breakdown) and a CSV download with filters.
- **Profile `/institution/profile`**: a completeness checklist; details form (name and registration number read-only; address, contact email, brand colour); logo and seal upload with a checkerboard preview that shows transparency; signatories list (name, title, signature preview, reorder, edit, replace or remove signature, archive) with an authorisation checkbox on signature upload.
- **Staff `/institution/staff`**: the single staff slot (add form, one-time password panel, card with status, edit, deactivate or reactivate, reset password), an information box listing what staff may and may not do, and a paged recent-activity list.
- **Notifications `/institution/notifications`**: a list with an unread filter, mark as read, paging.

### 4.3 Institution staff `/staff/*`

A deliberately tiny area: **Students** (`/staff/students`, the same list, add and edit as the owner) and **Account** (`/staff/account`, change password). The sidebar has one item. No bell.

### 4.4 Student `/student/*`

- **My certificates `/student/dashboard`**: a list of the student’s certificates (type, programme, institution, issue date, status badge, on-chain badge).
- **Certificate `/student/certificates/[id]`**: the certificate drawn large (scaled to fit), details as text, the QR code with the ID, “Copy verification link”, native share, “Download PDF” (disabled with an explanation if revoked), and “Request a correction” (with the request’s status once one exists). Notes appear for revoked certificates (the reason), for unconfirmed on-chain status, and for certificates issued before templates existed.
- **Verification history `/student/history`**: who verified which of my certificates and when (company name or Anonymous).
- **Corrections `/student/corrections`**: my requests with stage badges, the institution’s note and a link to the replacement certificate.
- **Notifications `/student/notifications`**.
- **Profile `/student/profile`**: read-only details with a short explanation of why they are managed by the institution, a notification preference switch (“Notify me when my certificates are verified”), and the change-password form.

### 4.5 Employer `/employer/*`

- **Verify `/employer/dashboard`**: ID input, “Scan QR code” (camera or photo), and the shared verification result. See section 5.1.
- **Bulk verify `/employer/bulk`**: paste or upload up to 100 IDs, parsing summary (“N IDs found, M duplicates removed”), progress bar (groups of 10), results table with outcome badges and summaries, per-row “Full verification” dialog, result counts, filter and CSV download.
- **History `/employer/history`**: paged table of this employer’s verifications.
- **Reports `/employer/reports`**: date range, summary cards, per-day bars drawn with plain HTML and CSS (no chart library), top institutions, CSV download.

### 4.6 Platform administrator `/admin/*`

- **Overview `/admin/dashboard`**: counts, and a prominent “Institutions awaiting verification” card.
- **Institutions `/admin/institutions`**: a table (logo, name, registration number, verified badge, wallet shortened, on-chain issuer badge Approved, Not approved, Unknown or No wallet, certificates issued) with filters and a search box, and row actions behind confirmation dialogs: Verify or Unverify, Grant issuer access (disabled with the reason when not allowed), Revoke issuer access. On-chain actions show progress, a transaction link, or a “submitted, still pending” state with a refresh.
- **Audit log `/admin/audit-log`**: a paged table of administrator actions and system security events (“Security: status mismatch” rows styled distinctly).

### 4.7 Shared interactive components

Certificate preview modal and enlarge viewer; QR scanner dialog (camera plus “choose a photo”); notification bell and panel; wallet status; verification result component; error boundaries (“The preview could not be drawn”, with “Reset preview” and “Reload last saved version”).

## 5. The critical experiences (spend most of your design effort here)

### 5.1 Verification result (safety critical)

An employer or a stranger with a phone must understand the outcome in two seconds, with no blockchain knowledge. Design the result component once and use it on the public page, the employer page and inside the bulk-verification dialog.

#### The five verdicts

These are the only answers the system gives about a certificate.

1. **Valid**: success state. Certificate details as text (student, certificate type, programme, institution, issue date) and the certificate drawn as issued, with an Enlarge button.
2. **Revoked**: a distinct, serious state with the reason. A line says whether the revocation is “confirmed on the blockchain”, “recorded by the issuer; blockchain confirmation is pending”, or whether “the issuer’s records and the blockchain disagree; treat it as revoked”. The certificate is drawn with a large diagonal “REVOKED” mark **that belongs to the page, not to the certificate markup**.
3. **Tampered**: the most severe state. “Do not trust this certificate.” A data integrity warning and “Certificate ID checked: …”. **No details and no drawn certificate, ever.**
4. **Pending-chain**: caution. The certificate exists but its blockchain confirmation is still pending. Identifying details (no classification). **No drawn certificate.**
5. **Not found**: neutral. No certificate with this ID.

#### Not a verdict: the check could not be completed

These states say nothing about the certificate. They must look clearly different from all five verdicts (different layout treatment and icon, not just a different colour), and must never be worded in a way that could be read as “invalid” or “not found”.

- **Could not complete** (network or server problem): explain that the check did not finish, that this says nothing about the certificate, and offer a Retry button.
- **Rate limited** (HTTP 429): show a clear wait time and **do not retry automatically**.

#### Requirements for all of the above

Each verdict and each non-verdict state has an icon, a short title, a one-sentence explanation and a next step, and never relies on colour alone. Under a drawn certificate always show: “This is how the certificate was issued. Only the verification result above is authoritative. If you were given a printed or digital copy, compare it with this one.” There is no download or print button on this page. Keep the page light and fast, because it is opened from QR codes on phones.

### 5.2 Wallet and issuing authority states

The institution’s wallet panel and the issuing form must make these states obvious and recoverable: no wallet extension installed (link to install); installed but not connected; connected to the wrong network (offer to switch to Polygon Amoy); connected account differs from the linked wallet (show both shortened addresses and say how to fix it); wallet linked but not yet approved by the administrator (“Waiting for platform approval”); approved to issue. Explain jargon (wallet, gas, on-chain) with short tooltips or help text, never with blockchain slang in headings.

### 5.3 Issuing, revoking and the on-chain steps

Issuing and revoking are multi-step: the certificate is saved first, then the user approves a transaction in the wallet, then the app waits for network confirmation (polling), then it shows the confirmed state with a transaction link. Design a clear **stepper or progress** component for this, and clear failure and recovery states: wallet prompt rejected, wrong account, network rejection, polling timed out, transaction failed. After a failure the certificate still exists in the database, and a “Retry on-chain step” action must be obvious. The on-chain indicator in tables uses: confirmed, pending, failed, missing (for both issuance and revocation). Revoking is irreversible: use a strong confirmation with a required reason field and a plain warning that verifiers will see it immediately.

### 5.4 One-time secrets

Temporary passwords for new students and staff, and after a staff password reset, are shown **once** in the response. Design a “secret reveal” panel: highlighted, with a copy button, a plain warning (“Share this securely. They must change it when they first sign in. It will not be shown again.”), and an explicit “I have copied it” dismissal. Never put these in toasts or URLs.

### 5.5 Statuses used across the product

Design one consistent badge system for:

| Set | Values |
| --- | --- |
| Certificate status | Active, Revoked |
| On-chain state | Confirmed, Pending, Failed, Missing |
| Verification verdict | Valid, Revoked, Tampered, Pending-chain, Not found |
| Correction stage | Pending, Rejected, Approved and awaiting reissue, Replacement issued, Completed |
| Institution verification | Verified, Awaiting verification |
| Issuer status | Approved, Not approved, Unknown, No wallet |
| Template | Default, Archived |
| Staff | Active, Inactive, “Has not changed the temporary password yet” |

Semantics must be consistent everywhere, and never colour alone. “Could not complete” is not a verdict and has no badge in tables; where a bulk row failed to check, show it as an error row with a retry, not as a verdict badge.

### 5.6 Everywhere else

Every list and page needs designed **loading** (skeletons, no layout shift), **empty** (explain and offer the next action), **error** (explain, offer retry) and **success** states. Forms show inline validation messages under the field, mapped from backend messages, plus a summary where the form is long. Destructive or irreversible actions (revoke certificate, reject correction, grant or revoke issuing authority, archive template, deactivate staff) always use a confirmation dialog that says what will happen and what will not.

## 6. Copy that must stay true

You may improve wording and tone, but keep the meaning of messages that carry security or legal weight:

- the tampered warning;
- the “only the verification result is authoritative” note;
- the notice that the QR code, certificate ID and verification link cannot be removed;
- the signature authorisation checkbox (“I confirm that I am authorised to use this signature on certificates issued by this institution”);
- the one-time password warning;
- the “changes affect only certificates you issue from now on” notes on templates, profile and student editing;
- the revocation warning;
- the “could not complete” message, which must never imply anything about the certificate itself.

If you change any of them, list the before and after in your report. Use plain language, sentence case, short sentences, and British English.

## 7. Visual direction

- **Feel**: calm, credible, modern institutional software, in the spirit of well-made B2B and government-technology products. Generous whitespace on public and student pages. Efficient, denser layouts for tables and the editor. Subtle depth. No gradients as decoration, no glassmorphism, no neon, no coin or chain imagery.
- **Colour**: choose a brand colour that does **not** collide with the semantic colours (the current accent is teal; a deep blue or indigo may separate better from the green used for “valid”). Define neutral, brand, success, warning, danger and info scales with accessible contrast pairs. Valid, revoked, tampered, pending and not found must be clearly distinguishable from each other, in colour and in icon, and the “could not complete” state must be distinguishable from all of them. Colour tokens are CSS variables so that dark mode could be added later.
- **Typography**: a clean, highly legible sans-serif for the interface (loaded with `next/font`, limited weights) and a monospace face for IDs and addresses, which are shown shortened with the full value on hover or copy. The certificate fonts are loaded separately by the renderer; do not touch them. Define a type scale with line heights.
- **Layout**: an 8 px spacing scale, a consistent page header pattern (title, description, primary action), consistent max widths, cards with restrained borders and shadows, consistent radii, and a clear z-index scale.
- **Motion**: subtle, 150 to 200 ms, always disabled under `prefers-reduced-motion`.
- **Imagery**: no stock photos. Empty states and the home page may use simple inline SVG illustrations that you draw, with no external assets.

## 8. What to deliver

1. **Design tokens in code**: CSS variables and the Tailwind theme (colours, type scale, spacing, radii, shadows, z-index, motion, focus ring).
2. **A component library in `src/components/ui/`**, with variants and every state (default, hover, focus, active, disabled, loading, error). At minimum: Button (primary, secondary, ghost, destructive, link; sizes; loading), IconButton, Input, Textarea, Select, Checkbox, Radio and a Segmented control, Switch, Slider, ColorField (picker plus hex), Field (label, hint, error), Card, Badge and StatusPill (all the semantic sets in 5.5), Alert and Banner, Table (with a responsive treatment for phones), Pagination, FilterBar, DateRangeFilter, Tabs, a collapsible Section or Accordion, Dialog, ConfirmDialog, Drawer, Dropdown menu, Popover, Tooltip, Toast, Skeleton, EmptyState, Stepper or progress, CopyButton, SecretReveal, ImagePicker (with a checkerboard transparency preview), ShortId (shortened ID with copy), PageHeader, StatCard, KeyValueList, SidebarNav, Topbar, NotificationBell and its panel, WalletStatus, and the ErrorBoundary fallback. Date and number display goes through the shared formatting helper (section 3).
3. **A living style guide** at `/design-system`, showing every token and every component in every state, with usage notes. It must exist only in development:
   - In `src/app/design-system/page.tsx`, call `notFound()` from `next/navigation` at the top of the page when `process.env.NODE_ENV === 'production'`, so a production build serves a 404 at that URL.
   - Put the showcase content in a separate component loaded with `next/dynamic`, so its code is not part of any production page bundle.
   - Add no link to it anywhere in the app’s navigation.
   - Add a Playwright check, run against the production build, that `/design-system` returns 404.
4. **Redesigned shell and pages** for every route in section 4, using only the design system components.
5. **Documentation**: `docs/design-system.md` (principles, tokens, components, patterns, do and don’t, accessibility rules, how to add dark mode later) and `docs/ui-redesign-report.md` (kept up to date throughout, per section 0: decisions, inventory differences, every change to behaviour-adjacent code, new dependencies with exact versions, bundle sizes before and after, before and after screenshots, test results, known gaps).
6. **Screenshots** in `docs/screenshots/<role>/<page>-<width>.png` at 375, 768 and 1440 px (768 only for key pages), taken with mocked API data (reuse the interception approach and fixtures in the existing `e2e/` specs). Use realistic sample content such as “Example University”, “Bachelor of Science (Honours)”, “Software Engineering”, and a stress-test name like “Maria-Fernanda Albuquerque Santos-Villareal de la Cruz”.
7. **Tests**: all existing Playwright suites passing; new accessibility checks using axe on the public pages, all verification verdicts and the “could not complete” state, login, one table page, one form page and the editor; a responsive check that there is no horizontal scroll at 375 px on any public, student or employer page; and the `/design-system` 404 check above.

## 9. Quality bar

- **Accessibility**: WCAG 2.2 AA. Contrast, visible focus, full keyboard operation, correct roles and names, labelled inputs, errors announced, dialogs trap and restore focus, touch targets of at least 44 px on touch layouts, colour never the only signal, `prefers-reduced-motion` respected.
- **Responsive**: public, student and employer pages are phone-first. Institution and admin pages must work well from tablet width up, with tables degrading gracefully (cards or horizontal containment, never page-level horizontal scroll). The editor is desktop-only.
- **Performance**: no layout shift on load, lazy-load the heavy components, avoid large images and unnecessary fonts.
- **Bundle budget for public pages**:
  1. Before changing anything, run `next build` on `main` and record the **First Load JS** that the build output reports for `/`, `/login`, `/register/institution`, `/register/employer`, `/verify` and `/verify/[certificateUid]`. Put this baseline table in the report.
  2. At Checkpoint 1 and at the end of each role, run the build again and add a column with the new figures.
  3. Each of those routes may grow by **at most 5 kB** over its baseline. The new fonts are excluded from this figure (fonts are not JavaScript), but must use at most two weights for the sans-serif and one for the monospace.
  4. If a route exceeds its budget, fix it (lazy-load, drop a dependency, simplify) before moving on. If it cannot be fixed, explain why in the report and flag it at the next checkpoint.
- **Consistency**: one way to do each thing. Every page uses PageHeader, the same spacing rhythm, the same table, form and dialog patterns.
- **Robustness**: nothing may break with very long names, long IDs, empty data, 100 rows, slow networks or errors.

## 10. Process and checkpoints

1. **Audit**: read the code, list every route and shared component, record the bundle baseline (section 9), and capture “before” screenshots of every page with mocked data. Write a short list of the current UX problems you will solve. Start `docs/ui-redesign-report.md` with all of this.
2. **Checkpoint 1: stop here.** This is the one point in the work where you must stop and wait. Deliver the design direction (brand colour, type, tone), the tokens, about twelve core components, the `/design-system` page, the redesigned **app shell**, the **login page**, the **public verification result page with all five verdicts and the non-verdict states**, the **institution Overview** and the **Students table page**. Run the full checks (section 0, rule 6), update the report with screenshots, decisions, bundle figures and any risks found, then end your turn and wait for my approval. Do not start step 3 until I approve.
3. **After approval**, migrate the remaining pages role by role in this order: public pages, student, employer, institution (Certificates, Profile, Templates and the editor last), staff, admin. At the end of each role, run the full checks, update the report, and commit.
4. **If the session runs out of room** before the work is finished, make sure the report says exactly which role and page you reached and what is next, commit, and stop. A new session will continue from the report.
5. **Final pass**: remove dead code and the old components that are no longer used, run the accessibility and responsive checks, produce the screenshots and finish the documentation and report.

## 11. Definition of done

- Every route in section 4 is redesigned with the new system, with loading, empty, error and success states.
- No behaviour changed: the existing suites pass, the production build passes, and the only edits to files listed in section 3.1 are tiny, reported presentational ones.
- The verification result is unmistakable for all five verdicts, and the “could not complete” and rate-limited states are clearly not verdicts, on a 375 px phone.
- Every public route is within its bundle budget, or the exception is explained in the report.
- Dates, times and numbers follow the British format and Mauritius time rules in section 3, through the shared helper.
- The design system is documented, the style guide page exists in development and returns 404 in a production build, and the accessibility checks pass.
- Every new dependency is pinned to an exact version and listed in the report.
- The branch `ui-redesign` contains clean, logically grouped commits. Nothing is pushed.
