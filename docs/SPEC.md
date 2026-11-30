# Spec: Workspace UI Polish and Structured Release Notes
Status: approved 2026-11-30 (/goal + Hardened) · Scope size: hardened

## Part A: plain language
### Outcome
Keep the update banner compact (removing the inline expandable release-notes box), render release notes inside the update confirmation dialog with clean, scannable typography and safe clickable HTTPS links, and remove UI slop across the workspace, dialogs, notifications, popover, and stylesheet (`src/index.css`) while keeping quest cards untouched.

### In scope
- Parse and render update release notes (`UpdateCenter.tsx`) inside the confirmation dialog as structured HTML elements (headings, paragraphs, bullet/numbered lists, dividers, bold, italic, inline code, safe HTTPS links) with zero raw HTML injection, and remove the redundant inline `<details>` disclosure from `.update-banner`.
- Style the modal release notes container and `<progress>` indicator cleanly.
- Consolidate non-card CSS tokens and radii in `src/index.css` to match `DESIGN.md`, replace `100vh` with `100dvh`, and deduplicate shared dialog and reduced-motion rules.
- Polish non-card UI surfaces (`UpdateCenter`, `Enrollment`, `Notifications`, `AboutPopover`, `Colophon`, `ConnectionStatus`, `QuestWorkspace`, `OngoingQuests`, `CompletedQuests`) for clean visual hierarchy, WCAG 2.2 AA focus/contrast/target ergonomics, restrained `ease-out` panel transitions, and zero horizontal overflow down to 375px / 320px.
- Add unit tests for release-notes parsing, XSS safety, HTTPS link handling, and UI interactions; verify with `vitest`, `typecheck`, `build`, `slop-scan.mjs`, `check:acceptance`, `check:terms`, `check:content`, `cargo test`, `cargo clippy`, headless browser viewport/overflow/screenshot checks, and an async outside `audit` gate.

### Out of scope
- Any edits to `src/components/QuestCard.tsx`, `src/components/QuestCard.test.tsx`, or quest card visual anatomy.
- Changes to Rust backend quest logic, Discord protocol behavior, or `UpdateState` IPC schema.
- Adding new npm runtime dependencies.

### Risks and tradeoffs
- **CSS regression on quest cards:** Refactoring `src/index.css` could inadvertently alter card spacing, typography, or menu animations. Mitigated by keeping all card selectors intact and verifying `QuestCard.test.tsx` + `QuestActions.test.tsx` + visual renders.
- **Untrusted Markdown / URL payloads in release notes:** Improper parsing could allow HTML/XSS or non-HTTPS links. Mitigated by pure React AST rendering (no `dangerouslySetInnerHTML`) and strict `https:` URL validation reusing `openUrl`.
- **Test selector stability:** Changing accessible roles, button labels, or exact visible strings in non-card components could break existing tests. Mitigated by preserving existing accessible names and verified copy.

### How "done" is judged
- **Given** an available update with Markdown release notes (headings, bold labels, bullet lists, inline code, and an `https://` link)
  **When** the user views the update banner and opens `Review update`
  **Then** the banner stays compact without an inline release-notes box, and the dialog renders structured headings, lists, emphasized text, and clickable external links with no raw `#`, `**`, or `- ` syntax.
- **Given** release notes containing raw HTML or unsafe link schemes (`<img src=x onerror=alert(1)>`, `[bad](unsafe:alert(1))`)
  **When** `UpdateCenter` opens the confirmation modal
  **Then** raw HTML tags display as harmless plain text and unsafe links are not rendered as clickable anchors.
- **Given** the workspace rendered at desktop (`1440px`, `1024px`) and narrow (`700px`, `375px`, `320px`) widths
  **When** the user switches views, searches, opens `About Discord Auto Quest`, opens `Notifications`, or opens dialogs
  **Then** there is zero horizontal overflow, focus rings remain unobscured, Escape/outside dismissal restores focus, and all non-card surfaces use unified tokens from `DESIGN.md`.
- **Given** the complete Hardened change set
  **When** all automated suites (`npm test`, `npm run typecheck`, `npm run build`, `npm run check:acceptance`, `npm run check:terms`, `npm run check:content`, `cargo test`, `cargo clippy`, `slop-scan.mjs`), browser visual/layout verification, and the async `audit` run finish
  **Then** every check passes with zero high-severity audit findings and zero Block anti-slop findings.

### Standards applied
- **Design tokens & surface intent**: Define semantic color, typography, radius, and motion tokens in one system (`https://www.w3.org/community/design-tokens/`, `https://github.com/pbakaus/impeccable`).
- **WCAG 2.2 AA Contrast, Focus, Reflow & Target Size**: Minimum 4.5:1 text contrast, unobscured `:focus-visible`, zero horizontal overflow down to 320px/375px, and accessible interactive targets (`https://www.w3.org/TR/WCAG22/#contrast-minimum`, `https://www.w3.org/TR/WCAG22/#focus-not-obscured-minimum`, `https://www.w3.org/TR/WCAG22/#reflow`, `https://www.w3.org/TR/WCAG22/#target-size-minimum`).
- **Motion & Reduced Motion**: Transform/opacity transitions with `ease-out` and full `prefers-reduced-motion: reduce` support (`https://github.com/emilkowalski/skills`, `https://www.w3.org/TR/WCAG22/#animation-from-interactions`).
- **Software Delivery**: Gherkin Given/When/Then criteria, failing tests before/with behavior changes, Conventional Commits, Keep a Changelog (`https://cucumber.io/docs/gherkin/reference/`, `https://www.conventionalcommits.org/en/v1.0.0/`, `https://keepachangelog.com/en/1.1.0/`).
- **UI & Code Anti-Slop + Design Taste + Emil Design Engineering**: No raw Markdown in UI, no violet accents, no nested box-in-box modals, origin-aware popovers with centered modal scale-in (`scale(0.96)` + `@starting-style` over `200ms var(--ease-out)`), button press feedback (`scale(0.97)`), no stub markers or `any` casts (`anti-slop`, `design-taste-frontend` v2.5.1, `emil-design-eng`).

## Part B: technical notes
### Design
- `src/lib/release-notes.ts`: Pure parser turning `notes: string` into block AST nodes (`heading` 1–3, `paragraph`, `list` ordered/unordered, `codeblock`, `rule`) and inline AST nodes (`text`, `strong`, `em`, `code`, `link` with inline children). Validates `link.href` with `new URL(raw)` allowing only `protocol === 'https:'` and empty `username`/`password`.
- `src/components/ReleaseNotes.tsx`: Renders the parsed AST cleanly as React nodes (`h4`/`h5`, `p`, `ul`/`ol`, `pre>code`, `hr`, `strong`, `em`, `code`, `<a ...>` calling `openUrl` on click with error fallback).
- `src/components/UpdateCenter.tsx`: Renders `<ReleaseNotes notes={state.notes} />` inside `<div className="update-release-notes">` in the confirmation dialog, keeping the update banner compact with no inline release-notes box.
- `src/components/Enrollment.tsx`, `Notifications.tsx`, `AboutPopover.tsx`, `Colophon.tsx`, `ConnectionStatus.tsx`, `QuestWorkspace.tsx`, `OngoingQuests.tsx`: Structural/semantic cleanup (consistent CSS classes instead of mixed Tailwind utility overrides in `Colophon.tsx`, clean structured rows in `Enrollment.tsx`, `document` Escape listener in `AboutPopover.tsx`, cancellable initial offer fetch in `Enrollment.tsx`, clean status/waiting banners) while keeping all text/roles tested by Vitest compatible.
- `src/index.css`: Full semantic token block in `:root` / `@theme`, `100dvh`, `DESIGN.md` radii (`10px`, `9px`, `8px`, `7px`, `5px`), custom `<progress>` track/bar, `.release-notes` typography, unified dialog/popover/toast elevation, unobscured `:focus-visible`, `@starting-style` panel transitions, responsive `@media (max-width: 700px)` stacked layout, and single `@media (prefers-reduced-motion: reduce)`.

### Data
- Input `UpdateState.notes: string | null` (unchanged). No persistence, no network calls during parsing.

### Interfaces
- `parseReleaseNotes(markdown: string): ReleaseNoteBlock[]`
- `ReleaseNotes({ notes, onLinkError }: { notes: string; onLinkError?: (message: string) => void })`

### Edge cases
- Empty/whitespace-only `notes`: returns `[]` and renders nothing.
- Malformed or unclosed `**`, `*`, `` ` ``, `[text](url)`: falls back cleanly to literal text without throwing or infinite loops.
- Parentheses inside URLs or trailing punctuation (`https://example.com/a(b).`): trims trailing sentence punctuation cleanly when not part of balanced parens.
- Extremely long unspaced tokens or URLs: `overflow-wrap: anywhere` prevents horizontal overflow inside banners, dialogs, and 320px/375px viewports.

### Security
- Zero `dangerouslySetInnerHTML`.
- Raw HTML tags (`<img ...>`, inline HTML elements) remain plain React text nodes.
- Only `https:` URLs with no embedded credentials are clickable; invalid/unsafe schemes (`unsafe:`, `data:`, `http:`, `file:`) render as non-interactive text.
