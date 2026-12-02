# Addendum to the UI redesign brief

Decided with the project owner on 2 December 2026, after the brief was written.
**Where this file and the brief disagree, this file wins.** Everything the brief says that is not changed here still applies (branch, no push, Checkpoint 1 stop, tests, bundle budget, British English, Mauritius time, files you must not touch).

## 1. The visual design is already approved

The full design was produced and approved on a design canvas before any code was written. The source of every board is in `boards/` (see `README.md` for the board → route map). Your job is to **implement** it, not to redesign it. Where a board and the brief disagree about behaviour, the brief wins (the boards are static mock-ups with sample data). Where they disagree about looks, the boards win.

The process in brief section 10 still applies to the code: audit first, record the bundle baseline, build Checkpoint 1 in code, **stop and wait for approval**, then migrate role by role.

## 2. Product name and logo

- The product is called **Testamur** (Latin for “we testify”). Replace the working name “Credential Ecosystem” everywhere, through one constant, for example `src/lib/brand.ts`:
  ```ts
  export const BRAND = { name: 'Testamur', meaning: 'We testify' } as const;
  ```
- The logo is a serif capital **T** whose stem finishes as the short stroke of a tick, next to the name set in Source Serif 4 Semibold **capitals**, letter-spacing 0.18 em (0.2 em when stacked).
- Use the SVGs in `logo/`. The name is already converted to outlines, so **no font is loaded for the logo**. Build one `Logo` component (`variant: 'horizontal' | 'stacked' | 'mark' | 'tile'`, `tone: 'brand' | 'white' | 'ink'`) that renders inline SVG with `role="img"` and `aria-label="Testamur"`.
- Favicons and app icon: generate 16, 32, 180 and 512 px PNGs from `logo/app-icon.svg` (`favicon.svg` can be used directly where SVG favicons are supported).
- Logo rules (clear space, minimum sizes, don’ts) are in `DESIGN-SPEC.md` §8.

## 3. Typography (replaces brief §7 “Typography” and the font limits in §9)

One family, three faces, all loaded with `next/font/google`:

| Use | Face | Weights |
| --- | --- | --- |
| Page titles, h1, h2 (≥ 18 px), verdict titles, display text | **Source Serif 4** | 600 only |
| Everything else: body, tables, forms, buttons, labels, h3 and smaller | **Source Sans 3** | 400, 600 |
| Certificate IDs, wallet addresses, transaction hashes, codes | **Source Code Pro** | 400 |

This is one more font file than the brief allowed (the serif). It was approved deliberately; record it in the report as a design decision. Fonts still do not count towards the 5 kB JavaScript budget. Load the serif with `display: 'swap'` and preload it only on public pages.

## 4. Colour additions (public pages only)

On top of the token set in `DESIGN-SPEC.md` §2, the **public marketing pages** (`/`, `/verify` entry, `/register/*`, `/change-password`, and the side panel of `/login`) use:

| Token | Value | Use |
| --- | --- | --- |
| `--navy` | `#182358` | Hero bands, split-screen side panels, public header |
| `--brass` | `#B08D57` | Thin rules, large Roman numerals, guilloche lines. **Decoration only; never for text below 24 px.** |
| `--brass-light` | `#D9C49B` | Text on navy (8.5 : 1) |
| `--parchment` | `#F6F1E6` | Public page background |

The **verification result** (`/verify/[certificateUid]`, the employer result and the bulk dialog) stays in the calm app palette: no brass, no guilloche, no navy hero. This keeps the verdict colours unmistakable.

The guilloche pattern (fine looping lines) is plain inline SVG (a set of rotated ellipses; see `boards/Home.dc.html`). It is static: no animation, no `filter`, no blend modes. Mark it `aria-hidden="true"`.

### 4b. Navigation sidebar (all signed-in roles)

Decided after the hand-off was first written: the app sidebar, the 64 px icon rail and the phone menu drawer are **navy** (`--navy`, `#182358`), matching the public pages. The rest of the app stays light.

| Element | Value |
| --- | --- |
| Sidebar / rail / drawer background | `#182358` |
| Logo mark and name | white |
| Link text | `#DCE2F8` (12 : 1 on navy); hover: white on `rgba(255,255,255,0.08)` |
| Link icons | `#B9C4F0` |
| Current page | white text on `rgba(255,255,255,0.12)`, icon `#D9C49B` (brass light), `aria-current="page"` |
| Group labels (Issue, People…) | `#8C9BE3`, 11 px uppercase (5.8 : 1) |
| Identity card | 1 px `rgba(255,255,255,0.18)` border; secondary line `#B9C4F0`; “Verified institution” `#9FD6B2` |
| Admin identity card | 1 px brass border on `rgba(176,141,87,0.12)` |
| Count badges in the sidebar | navy text on `#D9C49B` (corrections keep the amber warning badge) |
| Dividers in the rail | `rgba(255,255,255,0.15)` |
| **Focus ring inside the sidebar** | 2 px `#D9C49B`, 2 px offset (the normal blue ring is not visible on navy) |

The top bar (bell, email, Sign out) stays white. Brass stays decoration-only: here it marks the current page and focus, never body text.

## 5. Student-facing wording for on-chain status

Students never see the word “on-chain”. In the student area only:

| Internal state | Student sees |
| --- | --- |
| Confirmed | On public record |
| Pending | Being recorded |
| Failed / Missing | Not on public record yet (with the institution’s contact) |

Colours and icons are the same as everywhere else. Institution, employer and admin pages keep Confirmed / Pending / Failed / Missing.

## 6. Interaction decisions taken during design

- **One-time passwords** use the “sign-in slip” design (login email + temporary password, each with its own Copy button, password grouped in fours, neutral styling, “Shown once”, dismissed only by “I have copied it”). Not the amber box from the first draft.
- **Correction requests from students** are free text only. Do not add categories; the API may not accept them.
- **Add student** opens in a side panel (drawer) over the list; **Edit student** is a centred dialog.
- **Bulk-verify rows that failed to check** are shown as a dashed row with “Try again”, never with a verdict badge.
- **Admin “Grant issuer access”** is disabled with the reason written underneath, not only in a tooltip.

## 7. Things the designer could not confirm (check in the code, then report)

1. Student phone verify page says the graduate is told their certificate was checked, without the checker’s name. Confirm against how anonymous verifications appear in `/student/history`.
2. Certificates with on-chain state **Missing** only offer “Preview”. If the API supports recording them, add “Retry on-chain step”.
3. The tampered banner on Verification activity tells the institution to contact the platform administrator. If the system already alerts the admin, say so instead.
4. Admin “Grant issuer access” is assumed disabled until the institution is verified **and** has linked a wallet. Use the real rule from the API.
5. Issuer status **Unknown** is described as “could not read the status from the blockchain just now”. Confirm.
6. The verify-institution dialog tells the administrator to check the registration number against the official register before verifying. Keep, change or remove as the owner prefers.
7. Every “before” string in brief §6 must be taken from the current code; the “after” wording is in `DESIGN-SPEC.md` §9.
