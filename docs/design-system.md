# Testamur design system

For developers working on this frontend. The approved design is in [design-reference/](design-reference/README.md); this page says how it is built and how to use it. See every token and component in every state at `/design-system` while `npm run dev` is running (a production build answers 404 there).

Direction D (charcoal, paper and brass) is used on every page: the rules for signed-in pages are in ADDENDUM §8.7.

## Principles

1. **Calm registry software.** Quiet surfaces, exact type, charcoal for action, brass as the one accent. Colour is saved for meaning.
2. **The verdict is the product.** On a verification result, nothing competes with the verdict's colour, icon and title.
3. **Plain words.** "Public record", "wallet", "recorded". Explain a term in a popover, never with blockchain slang in a heading.
4. **Bold titles, quiet work.** Charcoal frames the product (public hero, sidebar, primary buttons). Work, and every verdict, sits on paper. The big headlines are for public pages. A signed-in page starts with its name in one plain row, and the work follows at once. The guilloche is for public pages only.
5. **Never colour alone.** Every status has a tone, an icon and a word.

## Tokens

`src/styles/tokens.css` holds every value as a CSS variable. `src/app/globals.css` maps them onto Tailwind 4 utilities, so write `bg-brand-700`, `rounded-lg`, `shadow-md`, `text-h1`, `z-(--z-dropdown)`, and never a hex value or a Tailwind default colour (`slate`, `teal`, `emerald`...).

| Family | Use |
| --- | --- |
| `neutral` 0 to 900 | Text 900 (main), 600 (secondary), 500 at the lightest. Borders 100 (cards), 200 (secondary buttons), 300 (inputs). Page background 25 |
| `brand` | Primary buttons and links 700, hover 800, focus ring 600, information 50 with 900 text |
| `success`, `warning`, `danger` | A 50 background with the 700 text of the same hue |
| `danger-900` as a background | Tampered only |
| `charcoal`, `paper`, `paper-2`, `line`, `brass`, `brass-deep`, `brass-light`, `brass-dark` | Every page. Rules are `line` (1 px) and `charcoal` (2 px). Small labels are `brass-dark` on paper and `brass-light` on charcoal; `brass-deep` is for the italic word of a public headline; plain `brass` is for lines only. `paper-2` is the table a certificate lies on |
| `sidebar-*` | The charcoal sidebar, rail and phone drawer: `bg-sidebar`, `text-sidebar-text`, `bg-sidebar-active`... Nothing else |

Type utilities carry size, line height and weight: `page-title` (the name of a signed-in page, 28 px), `text-figure` (56 px key figures), `text-h1`, `text-h2`, `text-h3`, `text-body`, `text-body-sm`, `text-caption`, `text-code`. Dialog titles are `font-serif text-h2`; IDs, addresses and times in lists are `font-mono`.

Direction D type: `display-heavy` (verdicts, figures, names of things in a list), `mono-label` (section labels, column headings, field names; add `text-brass-dark`). Their fonts come with `displayFonts`, which `AppShell` puts on every signed-in page.

Motion in the app is two utilities, both on load, both off under `prefers-reduced-motion`: `row-in` (with `--row`, the place in the list) and `count-up` (with `--to`). There is no scroll motion in the app.

Utilities made for this system: `text-link` (a link in text), `eyebrow` (small uppercase label), `checkerboard` (shows transparency), `on-charcoal` (put it on any charcoal container: every focus ring inside becomes brass, because the dark one cannot be seen there; a white box inside it takes `[--focus:var(--brand-600)]`), `eyebrow-public` and `public-column` (the wide-set label and the content width of the public pages).

### Adding a dark theme later

Components only use token utilities, and those keep the variables live (`@theme inline`). Redefine the variables of `tokens.css` under `[data-theme="dark"]`, set `color-scheme: dark` there, and check each 50/700 pair again. Do not use `prefers-color-scheme`: it once turned the page black. The certificate is drawn from the institution's design and must not change with the theme.

## Components

In `src/components/ui/`, one family per file, all at module scope.

| Component | Use it for |
| --- | --- |
| `Button`, `ButtonLink`, `IconButton` | An action; a link that looks like one; an icon with a required `label`. One primary per area. `onCharcoal`, `onCharcoalOutline` and the size `xl` are for public pages |
| `Field` with `Input`, `Textarea`, `Select`, `PasswordInput`; `SearchInput`; `Switch`; `Checkbox` | Every form row. `Field` connects label, hint and error |
| `FilterChips` | One choice out of a few, always visible, with counts |
| `ImageStage`, `FileButton`, `ChosenImage` | An image on a checkerboard, choosing a file, and the chosen image before it is saved |
| `ErrorSummary` | On top of a long form: how many problems there are, each leading to its field |
| `StatusPill` | Every status. The sets are in one table in the file; add a status there, never inline. `label` words a status for one audience |
| `Alert` | A message on the page, announced according to its tone |
| `PageHeader` | The top of every signed-in page: its name, as in the sidebar, and its main action on the same row. No label, no lead sentence: an explanation belongs to its `Block` |
| `Block`, `BlockHeader` | A part of a page, opened by a 2 px charcoal rule. No box and no side padding |
| `Figures`, `Figure` | Key figures side by side. Pass the number, not text: whole numbers below 1,000 count up |
| `AttentionRow` | A row of "what needs you": one word, what it is about, one action |
| `KeyValueList`, `Aside` | Label and value as ruled rows; a remark beside the work |
| `DataTable`, `Pagination` | Lists as ruled rows. The table becomes a ruled list when its own place is narrower than its columns need (`needs`: 640, 832 or 896 px), whatever the window. In a column, write `as-table:` and `as-list:`, never `md:`. `rowTone="danger"` sets a row apart |
| `Dialog`, `Drawer`, `ConfirmDialog` | A short task; a form that belongs to the list behind it; a destructive action |
| `ExplainPopover`, `Tooltip` | An explanation; the name of an icon |
| `CopyButton`, `ShortId`, `SecretReveal` | Copying; a shortened ID; a one-time password |
| `Skeleton`, `EmptyState`, `ErrorState`, `Stepper` | The states of a list; a flow with several confirmations |
| `SidebarNav`, `IdentityCard` | The navigation on charcoal, in its three forms (`expanded` with numbers, `rail` with icons, `touch`). The numbers are drawn, not text: they are not part of a link's name. Used by `AppShell` |
| `Logo` | The only way to show the logo. `tone="reversed"` on charcoal |

Product components built on them: `AppShell` (with `SessionCheck`), `NotificationBell`, `VerificationResult` and `VerificationRequestError`, `WalletStatusCard`, `IssuedCertificates`, `OnChainProgressDialog` and `RevokeDialog`, `ChangePasswordForm`, `QrScannerDialog`, `NotificationsPage`, `CorrectionStageBadge`, `CorrectionRequestDialog`, `StudentCertificatePills`, `VerdictPill` (a stored result in plain words), `VerificationChecking`, `QrPhotoButton`, and `VerifiedCertificate` (the drawn certificate with its stamp and "Enlarge"; always lazy, inside an `ErrorBoundary`). The template editor has its own dense controls in `components/templates/EditorControls.tsx` (slider with a number, colour with hex, segmented choice, font list): a test drives each of them.

### Public pages (`src/components/public/`)

| Component | Use it for |
| --- | --- |
| `PublicHeader`, `PublicFooter`, `Guilloche` | The charcoal marketing pages: Home and Verify entry |
| `PublicFrame` | The calm white frame of an address that does not exist |
| `PublicVerdict`, `CheckedStrip` | The public verification result. The employer's page and the bulk dialog use `VerificationResult` |
| `display.module.css`, `displayFonts` | The headlines, labels and all motion of Home and the public result. Signed-in pages use the same three fonts through the utilities above, never this file |
| `AuthFrame`, `RegisterFrame` | Signing in; registering |
| `QrScanButton` | Any public button that scans. It loads the scanner when pressed and opens the result |
| `HeroIdForm`, `VerifyEntryForm`, `PublicVerifyForm` | The certificate ID field on Home, on Verify entry, and on a result without a verdict. All three use `useCertificateIdForm` |
| `HeroCertificate`, `WhereTheIdIs` | Drawings of a certificate |

## Patterns

- **A list page**: `PageHeader`, then one `Block` with a filter row, `DataTable` and `Pagination`. Loading shows skeleton rows, empty says why and offers the next step, an error offers "Try again".
- **A form**: `noValidate`, an error under each field written as an instruction ("Enter the programme."), focus on the first field with a problem, server messages mapped to their field, anything else in an `Alert` on top.
- **White boxes** are for certificates, alerts, dialogs, and the one "specification" box beside a page (1.5 px charcoal border). Everything else sits on the paper.
- **Square corners** (`rounded-none!`) are for the main action of a page or a row. Buttons in forms, filters and dialogs keep their small radius.
- **A destructive action**: `ConfirmDialog` with what will happen and what will not. The way out names what stays ("Keep certificate").
- **A one-time password**: `SecretReveal`, never a toast, a URL or storage.
- **A certificate ID from a person**: `normaliseCertificateUid()` first, then `validateCertificateUid()`. The server compares IDs exactly, and they are lower case. Put `certificateIdInput` on the field, so phones do not correct or capitalise it.
- **Verification**: always `VerificationResult`. When there is no answer, `VerificationRequestError`. Give the component a `key` per certificate ID, so a verdict never outlives its ID.
- **Dates, times, numbers**: only through `src/lib/format.ts`. Calendar dates (issue, graduation, birth) use `formatDate…`; moments (a check, a request) use `formatDay…`, `formatTime` and `formatMoment…`, in Mauritius time.

## Do and don't

| Do | Don't |
| --- | --- |
| Put an `sr-only` element inside a `relative` parent | Leave it loose in a scrolling table: the page then scrolls sideways |
| Use a native dialog through `Dialog`, `Drawer` or `ConfirmDialog` | Build an overlay from a `div` |
| Load the certificate renderer, the scanner and the editor with `next/dynamic` | Import them statically in a public page |
| Keep public artwork and text in server components | Import `Logo` or `Guilloche` in a client component of a public page |
| Let text wrap (`min-w-0 wrap-anywhere`), and shorten an ID only through `ShortId`, which keeps the full value | Use `truncate`, `line-clamp`, a fixed width or `whitespace-nowrap` on anything that comes from data |
| Give a headline a line height of at least 1, and mask it with `clip-path` past its ink | Put `overflow: hidden` around a line of text |
| Name a button's action in its label | Put a reason only in a tooltip |
| Separate things with rules and space | Put a list or a form into a white card |
| Use `border`, `shadow-sm` at most | Use `backdrop-blur`, `filter` or blend modes on large areas |

## Accessibility rules

- Text contrast of at least 4.5 : 1. The 2 px focus ring is global: never remove it. It is charcoal on light surfaces and brass inside `on-charcoal`.
- On phones every control is at least 44 px high (the components do this).
- Icons next to text are `aria-hidden`; an icon alone needs a `label`.
- Steps and lists say their state in words for screen readers, not only with a colour or a shape.
- All motion stops under `prefers-reduced-motion`.
- Run `npm run test:a11y` (axe at 375 and 1440 px, and the sideways-scroll check) after changing a page, and `npx playwright test e2e/text-fit.spec.ts` (no text is cut off at 1440, 1024, 768 and 390 px, also with very long names).

## Keeping public pages light

Each public route may grow by at most 5 kB over the baseline in [ui-redesign-report.md](ui-redesign-report.md). Measure with `npm run build`, `npm start`, then `npm run bundle-size`. What helped: one component per file, artwork, text and button contents on the server (passed as props or `children`), lazy heavy parts, and `"use no memo"` in tiny wrappers whose children are new on every render.
