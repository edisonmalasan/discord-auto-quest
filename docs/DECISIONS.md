# Decisions

Kinds (GLOBAL §9): **Locked by user** (never change; if you think it is wrong, say so and wait) · **Decided on delegation** (working answer; propose changes with a reason, never silently) · **Open** (no answer yet; give options, cost and a recommendation).

## 2026-11-30 Remove inline release-notes dropdown from update banner
Kind: Locked by user
Context: Expanding the inline `<details>` release-notes box inside `.update-banner` created a tall scrolling block above the workspace while `Review update` already opens the confirmation modal with full release notes.
Decision: Remove the inline `<details className="update-notes">` disclosure from `.update-banner` and show structured release notes inside the `Review update` confirmation dialog only (updating `DESIGN.md` to match).
Consequences: The update banner remains compact on both desktop and narrow viewports; portable copies link directly to the GitHub release page via `Download new ZIP`.
What would change it: Explicit user request to re-add a release-notes viewer to the banner.

## 2026-11-30 Keep quest cards untouched

Kind: Locked by user
Context: Prior review and user instructions protect the native-style quest card layout and test contract while polishing the rest of the workspace UI.
Decision: Do not modify `src/components/QuestCard.tsx` or `src/components/QuestCard.test.tsx`, and preserve every card selector and layout contract in `src/index.css`.
Consequences: Card classes (`.quest-card`, `.quest-hero`, `.quest-details`, `.quest-footer`, `.quest-menu`, `.quest-grid`, `.quest-group .quest-grid`, `.work-card-badge`) remain unchanged.
What would change it: Explicit user approval to modify quest cards.

## 2026-11-30 Zero-dependency safe Markdown renderer for release notes
Kind: Decided on delegation
Context: `UpdateCenter.tsx` displays raw Markdown (`#`, `##`, `**bold**`, `- `, `[label](url)`) inside `<p>` with `white-space: pre-wrap`. `BOTS.md` §11 discourages adding dependencies and `check-acceptance.mjs` enforces a 1 MiB asset ceiling.
Decision: Build a small, pure-TS block/inline Markdown parser (`src/lib/release-notes.ts`) and React renderer (`src/components/ReleaseNotes.tsx`) with zero new runtime packages and zero `dangerouslySetInnerHTML`. Allow only `https:` URLs without embedded credentials via `@tauri-apps/plugin-opener` `openUrl`.
Consequences: Raw HTML payloads render as harmless literal text; bundle size grows minimally; only the documented Markdown subset (`#`–`###`, paragraphs, lists, `---`, `**bold**`, `*italic*`, `` `code` ``, `[label](https://...)`) is formatted.
What would change it: Need for full GFM tables/code fences inside release notes.

## 2026-11-30 Token consolidation and responsive stack below 700px
Kind: Decided on delegation
Context: `src/index.css` mixes `@theme` tokens with ~45 hardcoded hex colors, four `100vh` values, mixed radii outside `DESIGN.md`, duplicate `prefers-reduced-motion` blocks, and a fixed 190px side-by-side sidebar below 700px that squeezes content at 375px.
Decision: Consolidate non-card colors and radii onto CSS custom properties aligned with `DESIGN.md`, switch `100vh` to `100dvh`, deduplicate reduced-motion/dialog rules, and stack `.workspace` vertically below 700px so `.quest-main` spans full width down to 320px/375px.
Consequences: Consistent visual hierarchy across dialogs, banners, notifications, and popovers without affecting desktop (>= 701px) sidebar geometry or quest card rules.
What would change it: Changing `DESIGN.md` breakpoints or introducing a separate mobile drawer.

## 2026-11-30 Apply design-taste-frontend v2.5.1 rules appropriate to a desktop app
Kind: Decided on delegation
Context: `design-taste-frontend` v2.5.1 targets marketing pages for full-screen section pacing, hero deals, and SEO metadata, whereas Discord Auto Quest is a Tauri desktop utility governed by `DESIGN.md`.
Decision: Apply the desktop-relevant v2.5.1 and `anti-slop` principles: strict token/radius/elevation discipline (border or subtle shadow, never heavy stacked elevation), sentence-case verb+object UI copy, no raw Markdown or placeholder tells, zero violet accents, restrained `ease-out` transitions with `prefers-reduced-motion` parity, 375px/320px zero-overflow responsiveness, and WCAG 2.2 AA contrast, focus visibility, and target sizing.
Consequences: Preserves the authentic Discord-inspired desktop workspace defined in `DESIGN.md` while eliminating UI slop.
What would change it: Building a separate public marketing website.
