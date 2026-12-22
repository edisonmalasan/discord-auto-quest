# Changelog

This project follows Semantic Versioning. Versions below 1.0 are provisional; prereleases are intended for testing.

## Unreleased

- Add a session stage at the top of Ongoing: a liquid orb filled to the active quest's measured percent, with the quest name, time left, up next and the quest's own art. Stopped sessions say how many quests are ready and the Orbs to earn.
- Fly orbs from the stage into Completed once Discord confirms a completion. It plays once per completion and is skipped when the window is hidden or reduced motion is set.
- Light Ongoing and Available with the quest's own accent colour from Discord. Completed stays emerald.
- Add a sliding navigation indicator, a live dot on Ongoing, a progress hairline under the top bar, rolling counts, direction-aware view changes, cards that glide when the queue reorders, skeleton shimmer, a play and stop glyph morph, toasts that stack up to three with a visible clock, popover exits, and dialogs that grow from their button. Everything collapses with reduced motion.
- Focus search with `Ctrl+F` or `Ctrl+K`.
- Show how to connect when Discord is closed or unreachable, instead of a view that never finishes loading.
- Fix Stop after Discord exits. Work no longer stays paused, and Restart Discord and closing the window are no longer blocked.
- Close the window after a running action finishes instead of ignoring the request, and say why it stays open while an update installs.
- Stop flashing a console window on restart.
- Stop debugger events from accumulating during long sessions.
- Keep simultaneous notifications and completions from replacing each other.
- Make the Updates button report the real result.
- Stop the accept dialog from saying to reconnect while it reads an offer.
- Stop progress from rounding up to 100% early.
- Stop a stale close warning from returning with the next session.
- Stop the featured banner flinging after a pause during a drag.
- Stop the tooltip flashing empty as it hides.
- Let failed-action messages be dismissed.

## 1.6.0 — 2026-12-20

- Show active and pending quests in a single grid, keeping the active card visible during search and preserving queue order.
- Show remaining time for the active timed task when Discord supplies matching progress.
- Use a compact sidebar on narrow desktop windows and expand it for connection recovery.
- Simplify featured offers and completed reward headings while preserving quest card design and actions.

## 1.5.0 — 2026-12-10

- Redesign the desktop workspace shell with a calm obsidian palette, translucent sidebar and sticky top command bar, directional ambient lighting, integrated search with `/` shortcut, and `1` / `2` / `3` keyboard view navigation while preserving the existing quest card layout and proportions.
- Add a single-surface Featured Orbs offers banner in Available with 1:1 pointer drag, progressive rubber-banding, momentum-projected snapping, and pagination controls (automatically hidden while searching).
- Unify the global `Work my quests` and `Stop working` controls to matching geometry and visual weight, automatically stop Work (and return the button to `Work my quests`) once all eligible accepted quests finish, add an inline Work phase readout and manual `Refresh live feed` button with Smart Tooltips, and place `Updates`, `Settings & About` (with pill-switch Windows notifications), and `ConnectionStatus` in the lower sidebar rail.
- Upgrade the Update and Acceptance confirmation dialogs to a 3-band obsidian surface with app mark, `v{current} → v{next} · Windows x64` metadata, amber active-Work callout, structured Markdown release notes, and separated footer; respect `prefers-reduced-motion` and `prefers-reduced-transparency`.

## 1.4.0 — 2026-11-29

- Group Completed quests into Unclaimed rewards, Claimed rewards, and Other completed sections so unclaimed rewards appear first while retaining all reward types, search-independent sidebar counts, and Discord handoffs.
- Render update release notes as structured HTML (headings, lists, emphasis, code, and validated HTTPS links) inside the update confirmation dialog while keeping the update banner compact, and polish non-card workspace tokens, dialogs, popovers, focus visibility, and narrow-viewport reflow without altering quest cards.

## 1.3.1 — 2026-11-05

- Keep one Windows app instance per desktop session. Repeat launches restore and focus the existing window, show a five-second notice, and preserve the current view and Work session.
- Keep the window and instance guard available if an update installer cannot start.

## 1.3.0 — 2026-10-26

- Group Ongoing into Active now, Pending, Needs manual play, and Needs attention using backend session ownership and queue order.
- Automatically exclude achievement-only objectives from Work while preserving timed activity tasks and supported alternatives.
- Add a bell notification dropdown and five-second floating feedback with retained instructions, unread indicators, and completion navigation.
- Remove long routine Work status text and card-footer feedback; preserve visible recovery errors.

## 1.2.2 — 2026-10-25

- Dismiss acceptance feedback after five seconds without hiding unresolved errors or changing keyboard focus.
- Accept supported Orbs offers with compatible client metadata and automatically confirm Desktop for supported Desktop/console alternatives.
- Preserve one-time acceptance when enrollment arrives during review; recover Desktop selection without enrolling again. Unknown requirements and Console-selected quests retain a Discord handoff.

## 1.2.1 — 2026-10-25

- Strengthen content protection and release verification while preserving existing quest workflows.
- Separate public validation builds from production credentials and require approved, version-matched production inputs.
- Keep existing releases unchanged. Packaged verification remains required before publication.

## 1.2.0 — 2026-10-25

- Review and accept supported Desktop/console OR offers with Desktop intent; verify native Desktop selection before Work queue eligibility.
- Recover selection for eligible accepted quests with Use Desktop, preserving 0% and confirmed acceptance if selection fails. Console-selected quests continue in Discord.
- Show only confirmed positive Orbs rewards in Available, including arbitrary amounts and mixed-reward offers. Keep every reward type in Ongoing and Completed.
- Serialize acceptance and selection with Work reconciliation; uncertain results are never automatically retried.
- Exact packaged live acceptance, platform selection, installation, and existing updater/notification checks remain release gates.

## 1.1.1 — 2026-10-24

- Announce completion only from backend-confirmed session events. Loading historical completed quests or observing an unrelated completion no longer produces a second announcement.
- Preserve the 1.1.0 tag and draft; exact 1.1.1 packaged acceptance remains required before publication.

## 1.1.0 — Unreleased

- Keep explicitly started Work active while waiting for accepted quests, process supported quests sequentially, and pick up new acceptances until Stop.
- Confirm cleanup before another session, closing the app, or installing an update; pause uncertain work for deliberate recovery.
- Show valid 0% immediately after acceptance and use the same task for progress and execution.
- Show new completion notices, with optional Windows notifications for installed copies.
- Add confirmed, signed in-app updates for installed copies and manual ZIP links for portable copies. Existing 1.0.1 users install this version manually once.
- Rename the About heading, remove the card preview overlay, and use the app icon for setup and uninstall.
- Require Rust 1.90 and refresh dependency notices. Linux remains excluded and macOS remains paused.

Packaged installation, live account checks, and signed update acceptance remain release gates. See docs/RELEASE_CHECKS.md.

## 1.0.1 — 2026-10-24

- Include Discord's live video playback progress in the quest percentage refresh, while keeping completion dependent on Discord's confirmation.
- Refresh video and activity Work progress from Discord's acknowledgments without extra requests or estimated progress.

## 1.0.0 — 2026-10-24

- Prepare the first stable Windows x64 release and its GitHub draft workflow.
- Include the quest workspace, connection recovery, and deliberate in-app acceptance for supported offers.
- Start the documented major/minor/patch compatibility commitment.
- Keep unsigned distribution, Windows-only support, and all packaged acceptance gates. Earlier beta checks do not establish acceptance of the 1.0.0 downloads.

## 0.2.0-beta.2 — Unreleased

- Review and confirm supported quest offers inside the app, with a Discord fallback.
- Separate acceptance from Work and show uncertain results without automatic retries.
- Verified acceptance of one desktop-play offer in the packaged Windows app. Broader acceptance coverage and the full beta.2 installation/release gates remain unverified.

## 0.2.0-beta.1 — Unreleased

- Windows x64 public beta packaging and release preparation.
- Ongoing, Available, and Completed quest workspace with search and explicit Discord handoffs.
- Clear stale-data, connection-recovery, and uncertain-operation handling.
- Current-user installation and portable distribution, with unsigned-build information.

Known limits: a fresh accept-to-completion cycle and broader quest coverage are unverified. Linux/macOS are unsupported. See README.md for task limitations.
