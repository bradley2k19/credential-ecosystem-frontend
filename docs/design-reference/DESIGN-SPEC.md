# Testamur design specification

> **4 December 2026:** colour values in this file are superseded by ADDENDUM §8 (Direction D: charcoal, paper and brass) and `tokens.css`. Everything else stands.

Companion to `tokens.css` (exact values) and `boards/` (approved mock-ups). Read `ADDENDUM.md` first.

## 1. Principles

1. **Calm registry software.** Warm paper surfaces, exact type, charcoal for action, brass as the one accent. Colour is saved for meaning.
2. **The verdict is the product.** On any verification result, nothing may compete with the verdict colour, icon and title.
3. **Plain words.** No blockchain slang in headings. “Public record”, “wallet”, “recorded” — with a short popover where a term needs explaining.
4. **Bold where it sells, quiet where it decides.** Public marketing pages are bold (charcoal, brass, heavy headlines, guilloche). Everything a person acts on (results, tables, forms) is calm.
5. **Never colour alone.** Every status has tone + icon + word.

## 2. Colour

Values in `tokens.css`. Rules:

- Primary action: `brand-700` fill, white text. Hover `brand-800`. One primary button per area.
- Links: `brand-700`, underlined on hover; inline links in body text are always underlined.
- Text: `neutral-900` main, `neutral-600` secondary (never lighter than `neutral-500` for text).
- Borders: `neutral-100` for cards and dividers, `neutral-300` for input borders.
- Focus: 2 px `brand-600` ring, 2 px offset, on every interactive element. On charcoal (sidebar, public heroes, evidence panel) the ring is `brass-light` instead.
- Semantic tints: always pair the `-50` background with the `-700` text of the same hue (all ≥ 5.5 : 1).
- Palette: charcoal, paper and brass everywhere, see ADDENDUM §8.

## 3. Typography

See ADDENDUM §3 for faces. Scale (in `tokens.css`):

| Token | Spec | Face |
| --- | --- | --- |
| display | 36/44 600 | Serif (public heroes use `clamp(46px, 6.2vw, 84px)`, line-height 1.05) |
| h1 | 28/36 600 | Serif (page titles in the app are 32/40) |
| h2 | 22/30 600 | Serif |
| h3 | 18/26 600 | Sans |
| body | 16/24 400 | Sans |
| body-sm | 14/20 400 | Sans (tables, dense forms) |
| caption | 12/16 400 | Sans |
| mono | 13/20 400 | Code Pro |

Eyebrows / section labels: 12 px, 600, uppercase, letter-spacing 0.06 em (app) or 0.22 em (public, brass-dark on paper or brass light on charcoal).

## 4. Layout

- 8 px spacing scale. Page padding 32 px desktop, 16 px phone.
- **PageHeader** on every app page: serif title, one-line description, primary action on the right.
- App content max width 1180–1240 px. Public content max width 1240 px.
- Cards: white, 1 px `neutral-100` border, radius 10 px, `shadow-sm` at most.
- Tables: 12 px uppercase-free header on `neutral-25`, 14–15 px rows, 12–13 px vertical padding. Wide tables scroll inside their card (`overflow-x: auto`); below 768 px rows become cards (see `boards/Components2.dc.html`).

### App shell (all signed-in roles)

- Sidebar 248 px expanded; 64 px icon rail with tooltips. **Navy background** with light text; colours and focus ring in ADDENDUM §4b. Rules for which state applies when are in brief §4 (unchanged).
- Sidebar contents: logo, an identity card (institution / company / role), navigation.
- Institution navigation groups: *Overview* · **Issue**: Certificates, Templates, Corrections · **People**: Students, Staff · **Insights**: Verification activity, Reports · **Settings**: Profile, Notifications.
- Student: My certificates, Verification history, Corrections, Notifications, Profile.
- Employer: Verify, Bulk verify, History, Reports (no bell).
- Staff: Students only; “My account” link in the top bar (no bell).
- Admin: Overview, Institutions, Audit log (no bell). Admin identity card has a brass border and brass monogram.
- Top bar 60 px: bell (institution and student), email, Sign out.
- Below 768 px: top bar with menu button, logo, bell; navigation in a left drawer (`boards/FinalPhones.dc.html`).

## 5. Status badges (StatusPill)

Pill: 12 px 600, icon 12 px, padding 3 × 9 px, radius pill, 1 px border in the `-100` tone.

| Set | Value | Tone | Icon |
| --- | --- | --- | --- |
| Certificate | Active | success | check |
|  | Revoked | danger | ban |
| On-chain | Confirmed | success | check |
|  | Pending | warning | clock |
|  | Failed | danger | x |
|  | Missing | neutral | dashed circle |
| Verdict | Valid | success | check |
|  | Revoked | danger | ban |
|  | Tampered | **solid danger-900, white text** | octagon-alert |
|  | Pending-chain | warning | clock |
|  | Not found | neutral | search |
| Correction | Pending | warning | clock |
|  | Rejected | danger | x |
|  | Approved, awaiting reissue | brand | clock |
|  | Replacement issued | brand | check |
|  | Completed | success | check |
| Institution | Verified | success | check |
|  | Awaiting verification | warning | clock |
| Issuer | Approved | success | check |
|  | Not approved | danger | x |
|  | Unknown / No wallet | neutral | dashed circle |
| Template | Default | brand | star (filled) |
|  | Archived | neutral | archive |
| Staff | Active | success | check |
|  | Inactive | neutral | dashed circle |
|  | Has not changed the temporary password yet | warning | alert-triangle |

“Could not complete” has **no** pill anywhere.

## 6. Verification result (safety critical)

One component, used on `/verify/[id]`, employer Verify and the bulk dialog. See `boards/VerifyStates.dc.html` (phone) and `boards/VerifyDesktop.dc.html`.

| State | Container | Icon | Title | Shows |
| --- | --- | --- | --- | --- |
| Valid | success-50 band, white card | white shield-check on success-700 disc | “Valid certificate” | details + drawn certificate + Enlarge |
| Revoked | danger-50 band, danger-200 border | white ban on danger-700 disc | “Revoked certificate” | reason, blockchain line, details, drawing with page-level REVOKED stamp |
| Tampered | **solid danger-900 band**, 2 px danger-900 border | danger-900 octagon on white square | “Do not trust this certificate” | integrity warning, ID checked. **No details, no drawing.** |
| Pending-chain | warning-50 band | white clock on warning-700 disc | “Not yet confirmed” | details without classification, Check again. No drawing. |
| Not found | neutral-50 band | white search-x on neutral-600 disc | “No certificate with this ID” | ID checked, retry input, Scan QR |
| Could not complete | **no band**: white card, 2 px dashed neutral-300 border, centred | outlined square, cloud-off | “The check did not finish” | “This tells you nothing about the certificate, good or bad.” + Try again |
| Rate limited | same as above | outlined square, timer | “Please wait before checking again” | wait time, disabled button with the time, “We will not retry on our own.” |

Every verdict: icon, title (serif), one-sentence explanation, **Next:** line. Under any drawn certificate, the authoritative note (§9). No download or print button.

REVOKED stamp: 64 px (desktop) / 38–44 px (phone) sans 600, letter-spacing 0.12 em, danger-700, 4–5 px border, rotated −24°, on a 70 % white backing; the certificate under it at 55 % opacity. It is page markup layered over the renderer, never inside it.

## 7. Key patterns

- **Issuing / revoking stepper:** Saved → Approve in MetaMask → Waiting for the network → Recorded. Failed step in danger with the reason; recovery is always “Retry on-chain step”. Success shows the transaction link. (`boards/InstIssueFlow.dc.html`)
- **Destructive confirmation:** icon, question title, “Will happen / Will not happen” list, required reason where the API needs one, secondary “Keep …” + danger confirm.
- **One-time secret:** sign-in slip (ADDENDUM §6, `boards/Components.dc.html`, `boards/Students.dc.html`).
- **Forms:** label above field, hint under label text, error under field in danger-700 with `aria-invalid` and `aria-describedby`; long forms add an error summary at the top that links to each field.
- **Empty / loading / error / success:** `boards/States.dc.html`. Skeletons match final layout; loading of a verification uses neutral colours only.
- **Template editor:** 100 dvh; rail sidebar; 60 px top bar; 380 px settings panel with nine collapsible sections and error count in the section header; fixed QR notice at the bottom of the panel; preview pane with sample-data segmented control and a layout status pill. (`boards/InstEditor.dc.html`)

## 8. Logo

Files in `logo/`. Mark and name charcoal `#15171C`; on charcoal, mark brass light and name paper (`*-reversed.svg`); app icon charcoal tile with brass-light T. See ADDENDUM §8.3.

- **Construction:** 48-unit grid. Crossbar 34 × 5.2 units with bracketed serifs dropping to 16.5; stem 5 units, centred; tick arm at 45°. The bottom point is the only sharp corner.
- **Clear space:** half the mark’s height on every side.
- **Minimum size:** horizontal lockup 120 px wide (30 mm print); mark alone 20 px; below that use `app-icon.svg` (down to 16 px).
- **Don’t:** recolour (especially green/red/amber — they mean verdicts), stretch, rotate, retype the name in another font, place on busy backgrounds, add shadows, glows, gradients or outlines.

## 9. Copy that carries meaning (proposed “after” text)

| Message | Approved wording |
| --- | --- |
| Tampered | “Do not trust this certificate.” + “The stored certificate no longer matches the fingerprint recorded on the blockchain when it was issued.” + “Data integrity warning: Its contents may have been altered after issue. We are not showing its details so that altered information cannot be mistaken for the real certificate.” |
| Authoritative note | “This is how the certificate was issued. Only the verification result above is authoritative. If you were given a printed or digital copy, compare it with this one.” (unchanged) |
| QR notice (editor) | “The QR code, certificate ID and verification link are always on the certificate and cannot be removed.” |
| Signature authorisation | “I confirm that I am authorised to use this signature on certificates issued by this institution” (unchanged) |
| One-time password | “Share this securely. They must change it when they first sign in. It will not be shown again.” (unchanged) |
| Changes affect future only | “Changes affect only certificates you issue from now on. Certificates already issued keep the details they were issued with.” |
| Revocation | “Will happen: anyone who verifies it sees ‘Revoked’ and your reason, straight away. Will not happen: it is not deleted. Revoking cannot be undone.” |
| Could not complete | “The check did not finish. A network or server problem interrupted it. This tells you nothing about the certificate, good or bad.” |
| Rate limited | “Please wait before checking again. There have been a lot of checks from this connection in a short time. This tells you nothing about the certificate.” |

Record the current (“before”) text from the code next to each in the report.

## 10. Accessibility checklist (in addition to brief §9)

- Touch targets ≥ 44 px on phone layouts (buttons are 48 px tall there).
- Icon-only buttons have `aria-label`; decorative SVG has `aria-hidden="true"`.
- Toggle chips use `aria-pressed`; tabs use `role="tablist"`; steppers mark the current step with `aria-current="step"`; switches use `role="switch"`.
- Visually hidden file inputs sit inside a `position: relative` label (brief §3.2 rule 1).
- Unread notifications have a visually hidden “Unread” label as well as the dot and tint.
- Logo has `aria-label="Testamur"` so screen readers say the word, not the capitals letter by letter.
