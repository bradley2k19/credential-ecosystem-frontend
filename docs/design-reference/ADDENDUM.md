# Addendum to the UI redesign brief

Decided with the project owner on 2 December 2026, after the brief was written, and updated on 4 December 2026 with the approved **Direction D** (§8), which replaces the blue colours everywhere.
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

> **Superseded by §8 (4 December 2026).** Navy becomes charcoal and parchment becomes paper. The guilloche rules below still apply.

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

> **Colours superseded by §8:** the sidebar is charcoal `#15171C`; link text `#E3D9C4`; logo mark brass light, name paper. Layout and behaviour below are unchanged.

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


## 8. Direction D: charcoal, paper and brass (approved 4 December 2026)

Registry blue and navy are retired. The source boards are `boards/DirD.dc.html` (brand sheet, home, verification result, institution overview) plus every other board, which has been recoloured to match. `tokens.css` keeps the old variable names with new values, so most of the change is in that one file.

### 8.1 Palette

| Token | Value | Use | Contrast |
| --- | --- | --- | --- |
| `--charcoal` (`--brand-700`, `--brand-900`) | `#15171C` | Primary buttons, links, logo, app sidebar, public hero, final call to action | 15.5 : 1 on paper |
| `--charcoal-800` (`--brand-800`) | `#2E3138` | Hover (lighter, not darker), raised surfaces on charcoal | |
| `--paper` (`--neutral-25`) | `#F3EEE4` | Background of every page. Cards and inputs stay white | |
| `--paper-2` (`--neutral-50`) | `#EAE3D5` | Alternate sections, table stripes | |
| `--line` | `#CFC5B2` | Rules and control borders | |
| `--brass` | `#B08D57` | Decoration on paper (2.7 : 1, **never text on paper**); buttons and large text on charcoal (5.8 : 1) | |
| `--brass-light` | `#D9C49B` | Text, icons and the focus ring on charcoal | 10.5 : 1 |
| `--brass-dark` | `#7A5A2B` | Small monospace labels on paper | 5.5 : 1 |
| Neutrals | warm greys | `#3A3A3F` body, `#5A554B` secondary, `#66604F` muted | all ≥ 4.9 : 1 on paper-2 |

Status colours (success, warning, danger, tampered) are **unchanged**. “Not found” uses the warm neutral greys. Brass never carries a status.

### 8.2 Dark areas (deliberate exception, approved by the project owner)

The brief asks for no dark backgrounds by default. The owner approved these charcoal areas, and only these: the public header and hero on `/`, the fact strip is brass, the final “Try it” band, the verification result’s header, ID strip, evidence panel and “Another one?” bar, the app sidebar, icon rail and phone drawer, and primary buttons. This is **not** a dark theme: no `prefers-color-scheme` rules, no theme switch, and every working page and every verdict sits on paper.

### 8.3 Components

- **Buttons:** primary charcoal with white text, square corners on public pages; hover `#2E3138`. On charcoal, the primary button is brass with charcoal text. Destructive stays danger-700.
- **Focus ring:** 2 px charcoal with 2 px paper offset on light areas; 2 px brass light on charcoal.
- **Links:** charcoal (or paper on charcoal) with a 2 px brass underline, offset 5 px. Never colour alone.
- **Logo:** on paper, mark and name charcoal. On charcoal, mark brass light `#D9C49B` and name paper `#F3EEE4` (`logo/*-reversed.svg`). App icon: charcoal tile, brass-light T. `*-white.svg` files remain for one-colour white use only.

### 8.4 Public type (home and verification result)

Headlines in Source Sans 3 700 with −0.045 em tracking (`--text-hero` 128 px, `--text-section` 88 px; about 56 and 44 px on phones), with one word in Source Serif 4 italic in brass (brass light on charcoal). Section labels `[ 01 ]` in Source Code Pro 600, 12 px, uppercase, 0.12 em, brass-dark. The app keeps the existing type scale.

### 8.5 Verification result (replaces the “calm palette, no navy” rule in §4)

Follow `DirD.dc.html` screen 2: charcoal header and certificate-ID strip with a brass “checked” stamp (decorative, `aria-hidden`); the verdict on paper with an 8 px verdict-colour rule, the verdict icon disc and the heavy verdict word; the evidence (stored vs public fingerprint, 8 blocks) on a charcoal panel; details as a ruled list; the certificate image on paper-2; “What to do next”; a charcoal “Another one?” bar with the search form. The other verdicts reuse this layout with their own colour, icon and words from `VerifyStates.dc.html`. Brass never appears inside the verdict block.

### 8.6 Motion

On load: as in `DirB2`/`DirD` (headline lines rise, certificate settles, callouts draw, evidence blocks light up, counters count). **On scroll (home only), CSS scroll-driven animations**, listed on the board: hero lifts away, section labels type in, headlines rise line by line, step numbers slide in with a brass rail filling beside them, result tiles and people cards stagger in, spec rules draw across, the “Try it” guilloche turns slowly. Rules:

- CSS only (`animation-timeline: view()`), no library, no JavaScript, no scroll listeners. Wrap every scroll animation in `@supports (animation-timeline: view())` so other browsers show the page still and complete.
- Animate only `transform`, `opacity` and `clip-path`. Nothing that hides content if the animation does not run.
- `prefers-reduced-motion: reduce` turns all of it off (the existing rule in `tokens.css` covers this).
- This replaces the brief’s “no decorative animation” limit for the home page only. The app stays calm: only the counters and the evidence blocks animate.

### 8.7 Inside the app (`boards/DirDApp.dc.html`)

The main page of each role is redrawn in Direction D: student **My certificates**, employer **Verify**, institution **Overview**, staff **Students**, admin **Overview**. Content and actions are unchanged from their original boards; only presentation changes. Apply the same rules to **every other signed-in page**, taking content from that page's own board:

1. Page title: one plain row. A single-line `h1` with the page’s name as in the sidebar (Source Sans 3 700, 28 px, charcoal, the same at every width), and the page’s primary action on the right of the same row. Exactly one `h1` per page. *(Changed by the owner on 4 December 2026. It was a 64 px headline of two lines with one italic word.)*
2. Nothing else above the work: no `[ 01 ]` label, no date and no lead sentence. The big headlines are for public pages only: `/`, `/verify`, `/verify/[certificateUid]`, `/login`, `/register/*` and `/change-password`. The sidebar items keep their numbers. *(Changed by the owner on 4 December 2026.)*
3. Lists as ruled rows (1 px `--line`); a 2 px charcoal rule opens each block. Boxed cards only for the certificate image and alerts. Tables keep real `<table>` markup, styled as ruled rows.
4. Key figures 56 px heavy, tabular; small integers count up once on load.
5. Sidebar: charcoal, numbered items, active item with a brass-light inset bar, brass-light mark and paper name.
6. Calm: only title lines, row fade-in and counters animate, on load. No scroll motion in the app. Forms, dialogs, filters and pagination keep their existing components in the new colours.

**Two pages differ from `DirDApp.dc.html`** (owner, 4 December 2026):

- **Institution overview**: the sections of `Overview.dc.html` in this style: wallet and issuing authority with its step checklist, pending corrections, profile completeness, and three figures. No to-do list, no “Today on your certificates”, no issuing set-up card.
- **Employer verification result**: the top is only the verdict (icon and word), one sentence that says what it means, and “Next”. A revoked one has its reason strip below that. The certificate ID, the date and time, “Saved to your history” and the notes about the public record are rows in the list of details. The charcoal ID strip and the brass “checked” stamp belong to the public result only.
