# Testamur: design reference for the UI redesign

Approved design for the frontend redesign, produced on 2 December 2026. Put this folder at `docs/design-reference/` in the frontend repository.

Live canvas (the owner can open it; it may not be reachable from your session): https://claude.ai/artifact/7gbtqxht6T9ZkZCWE5Pbik

## Read in this order

1. `../ui-redesign-brief.md`: the original brief (process, rules, what must not change).
2. `ADDENDUM.md`: what changed since the brief (name, logo, fonts, public colours, decisions, open questions). **Overrides the brief where they differ.**
3. `DESIGN-SPEC.md`: principles, tokens explained, status badges, verification result, patterns, logo rules, copy.
4. `tokens.css`: exact values, ready to adapt to the Tailwind version in the repo.
5. `boards/`: the approved mock-ups, one file per board.

## About the board files

Each `*.dc.html` file is a static mock-up written for a design canvas: plain HTML with inline styles and some sample data in a small script block. They **will not render on their own** (they expect the canvas runtime, `support.js`). Read them as precise visual specifications: exact colours, sizes, spacing, wording, states and accessibility attributes. **Do not copy their markup into the app**; rebuild with the components in `src/components/ui/`, using the tokens.

Sample names, numbers and dates in the boards are fictional.

## Board → route map

| Board | Route or component | Notes |
| --- | --- | --- |
| `DirD.dc.html` | **Direction D (approved).** `/` home, `/verify/[certificateUid]` result layout, institution overview, brand sheet | Wins over `Home`, `VerifyDesktop` and `Overview` for looks. Scroll motion listed on the board |
| `DirDApp.dc.html` | Main page of each role: `/student/dashboard`, `/employer/dashboard`, `/institution/dashboard`, `/staff/students`, `/admin/dashboard` | Direction D inside the app; rules in ADDENDUM §8.7 apply to all other signed-in pages |
| `Main.dc.html` | Tokens | Colour scales, verdict mapping, type, spacing, radii, z-index, motion, public accents |
| `Components.dc.html` | `src/components/ui/*` part 1 | Button, Field, controls, StatusPill (all sets), sign-in slip, stepper, Alert, ShortId, KeyValueList, StatCard, EmptyState, ConfirmDialog, WalletStatus |
| `Components2.dc.html` | `src/components/ui/*` part 2 | FilterBar, DateRangeFilter, Tabs, Pagination, Dropdown, Tooltip, Popover, Toast, ImagePicker, Banners, ErrorBoundary, NotificationBell, Drawer, table-as-cards |
| `LogoGuidelines.dc.html` | `Logo` component | Final logo rules (SVGs in `logo/`) |
| `States.dc.html` | All lists and pages | Loading, empty, error, success |
| `VerifyStates.dc.html` | Verification result component | 5 verdicts + 2 non-verdict states at 390 px |
| `VerifyDesktop.dc.html` | `/verify/[certificateUid]` | Superseded for layout by `DirD` screen 2; content and states still apply |
| `Home.dc.html` | `/` | Superseded by `DirD` home (kept for content reference) |
| `VerifyEntry.dc.html` | `/verify` |  |
| `Login.dc.html` | `/login` | Shows rate-limit alert |
| `RegisterInstitution.dc.html` | `/register/institution` | Shows error summary + field error |
| `RegisterEmployer.dc.html` | `/register/employer` | Shows submitting state |
| `ChangePassword.dc.html` | `/change-password` |  |
| `PublicPhones.dc.html` | Public pages at 390 px | Home, verify, QR scanner dialog, registration success |
| `StudentPhones.dc.html` | `/student/*` at 390 px | Dashboard, certificate, revoked certificate, history, corrections, request sheet, profile |
| `StudentDesktop.dc.html` | `/student/certificates/[id]` |  |
| `StudentDashDesktop.dc.html` | `/student/dashboard` |  |
| `StudentHistoryDesktop.dc.html` | `/student/history` |  |
| `StudentCorrectionsDesktop.dc.html` | `/student/corrections` |  |
| `StudentNotificationsDesktop.dc.html` | `/student/notifications` |  |
| `StudentProfileDesktop.dc.html` | `/student/profile` |  |
| `EmployerVerify.dc.html` | `/employer/dashboard` | Revoked result |
| `EmployerBulk.dc.html` | `/employer/bulk` | Finished run with one failed row |
| `EmployerBulkDialog.dc.html` | Bulk “Full verification” dialog | Tampered |
| `EmployerHistory.dc.html` | `/employer/history` |  |
| `EmployerReports.dc.html` | `/employer/reports` | Plain HTML/CSS bar chart |
| `EmployerPhones.dc.html` | Employer at 390 px |  |
| `Overview.dc.html` | `/institution/dashboard` | Shell expanded, wallet on wrong network |
| `Students.dc.html` | `/institution/students` | Shell as rail, sign-in slip after adding |
| `InstCertificates.dc.html` | `/institution/certificates` | Issuing form, live preview, issued table |
| `InstIssueFlow.dc.html` | Issue / revoke dialogs |  |
| `InstCorrections.dc.html` | `/institution/corrections` |  |
| `InstVerifications.dc.html` | `/institution/verifications` |  |
| `InstReports.dc.html` | `/institution/reports` |  |
| `InstProfile.dc.html` | `/institution/profile` |  |
| `InstStaff.dc.html` | `/institution/staff` |  |
| `InstNotifications.dc.html` | `/institution/notifications` |  |
| `InstTemplates.dc.html` | `/institution/templates` |  |
| `InstEditor.dc.html` | `/institution/templates/new` and `/[id]` |  |
| `InstEditorSmall.dc.html` | Editor below 1024 px |  |
| `StaffStudents.dc.html` | `/staff/students` | With Add student drawer |
| `EditStudentDialog.dc.html` | Edit student (owner and staff) |  |
| `StaffAccount.dc.html` | `/staff/account` |  |
| `AdminDashboard.dc.html` | `/admin/dashboard` |  |
| `AdminInstitutions.dc.html` | `/admin/institutions` |  |
| `AdminDialogs.dc.html` | Admin confirmations | Verify, grant (pending), revoke |
| `AdminAudit.dc.html` | `/admin/audit-log` |  |
| `FinalPhones.dc.html` | Student notifications, employer history, phone menu | 390 px |
| `_history/` | Branding explorations | Not to implement; kept for the report |

## Starting prompt for Claude Code

> Read `docs/ui-redesign-brief.md`, then `docs/design-reference/README.md`, `ADDENDUM.md` and `DESIGN-SPEC.md`. The addendum overrides the brief where they differ. The visual design is approved: implement it to match `docs/design-reference/boards/`, using `tokens.css` and the SVGs in `logo/`. Follow the brief’s process: audit the code and list differences from the brief, record the bundle baseline on `main`, create the `ui-redesign` branch, build Checkpoint 1, then stop and wait for my approval. Keep `docs/ui-redesign-report.md` up to date as you go.


## Change request for a build already in progress (Direction D)

If Claude Code has already built Checkpoint 1 with the blue version, replace `docs/design-reference/` with this pack and send:

> The design has changed: read `docs/design-reference/ADDENDUM.md` §8 (Direction D: charcoal, paper and brass) and `boards/DirD.dc.html`. Update `tokens.css` values first (the variable names are unchanged), swap the logo assets for the new files in `logo/` (use `*-reversed.svg` on charcoal), then rebuild the home page and the verification result to match `DirD`, including the CSS scroll-driven motion in §8.6. Then restyle the main page of each role to match `boards/DirDApp.dc.html` and apply the §8.7 rules to every other signed-in page. Check every other screen against its recoloured board. Do not change behaviour, APIs, test selectors or the files the brief protects. Report contrast checks in `docs/ui-redesign-report.md`, then stop at the checkpoint for my approval.
