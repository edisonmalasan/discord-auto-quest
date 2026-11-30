# State
Updated: 2026-11-30 · Branch: feat/ui-polish-and-release-notes · Last commit: 29d0626 Merge pull request #55 from edisonmalasan/chore/prepare-1.4.0

## Now
Hardened UI polish, compact update banner, and `design-taste-frontend` v2.5.1 + `emil-design-eng` update-dialog redesign implemented, audited, and verified on `feat/ui-polish-and-release-notes`. `skills-lock.json` updated to lock both `design-taste-frontend` v2.5.1 and `emil-design-eng`.

## Done this session
- Implemented safe zero-dependency Markdown release-notes AST parser (`src/lib/release-notes.ts`) and `<ReleaseNotes />` (`src/components/ReleaseNotes.tsx`) with strict `https:`-only credential-free URL validation and zero raw HTML injection.
- Kept `.update-banner` compact (removed inline `<details>` notes dropdown per user feedback) and redesigned `.update-dialog` (`UpdateCenter.tsx`, `src/index.css`) with a `v{current} → v{next}` header, recessed edge-to-edge release-notes band (no nested box-in-box), centered modal `@starting-style` entrance, and `tabular-nums` progress readout.
- Consolidated non-card tokens/radii in `src/index.css` to match `DESIGN.md`, replaced `100vh` with `100dvh`, improved `AboutPopover` Escape handling, `Colophon` CSS classes, `Enrollment` structured review rows + cancellable initial fetch, `OngoingQuests` waiting callout, focus visibility, target sizes, and responsive layout while keeping `QuestCard.tsx` and `QuestCard.test.tsx` untouched.
- Resolved all 10 findings (4 medium, 6 low) from the outside `audit` review and verified `201/201` Vitest tests, `58` Rust tests (`3` ignored), Clippy, `tsc`, Vite build, `check:acceptance`, `check:terms`, `check:content`, `slop-scan.mjs` (`0 block, 0 fix, 0 polish`), and headless Chrome screenshots (`1440px`–`320px`).
- Updated `skills-lock.json` with `design-taste-frontend` v2.5.1 and `emil-design-eng`.

## Next
1. Run final post-edit sanity check (`npm run build`, `npm test`, `npm run check:terms`, `npm run check:acceptance`), commit, push `feat/ui-polish-and-release-notes`, and open PR to `main` (user decides merge/CI check).

## Blockers
- Primary `codex` account at quota until 9:21 AM; used Antigravity accounts per `local/MODELS.md` (note: outside `audit` ran on same-vendor `gemini-4-hydrogen` in a fresh context).

## Open decisions
- Merge PR to `main` after GitHub Actions CI passes (requires user approval per GLOBAL §8).

## Related threads
- Current thread: `514d729e-0f4e-42a3-bb7d-e43b9bf37501`
