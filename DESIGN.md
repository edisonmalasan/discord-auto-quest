---
name: discord-auto-quest
description: A calm obsidian desktop workspace for live Discord quests, pairing Steam-inspired spatial depth with preserved Discord-style quest cards and original brand identity.
colors:
  ground: "#101116"
  surface: "#171920"
  surface-2: "#1c1f27"
  sidebar: "#14151c"
  header: "rgba(17, 19, 24, 0.82)"
  card: "#191b22"
  card-hero: "#20232d"
  card-border: "rgba(255, 255, 255, 0.075)"
  card-border-hover: "rgba(255, 255, 255, 0.14)"
  rule-soft: "rgba(255, 255, 255, 0.06)"
  rule: "rgba(255, 255, 255, 0.10)"
  rule-strong: "rgba(255, 255, 255, 0.16)"
  ink: "#f2f3f7"
  ink-secondary: "#a9adbc"
  ink-tertiary: "#7d8191"
  spot: "#5865f2"
  spot-hover: "#6572ff"
  accent-ink: "#b9c1ff"
  stop: "#c83e4d"
  stop-hover: "#d94a59"
  success: "#3ec985"
  success-ink: "#7ae2b0"
  warn: "#e9ae35"
  warn-ink: "#f3ca74"
  danger: "#f87171"
  danger-ink: "#fca5a5"
  focus: "#a5b4fc"
  notification-surface: "#1c1f29"
  notification-toast: "#1e212b"
  notification-rule: "rgba(255, 255, 255, 0.08)"
  notification-unread: "#8793ff"
  recovery-fill: "rgba(153, 27, 27, 0.22)"
  recovery-border: "rgba(248, 113, 113, 0.32)"
  recovery-ink: "#fecaca"
  overlay-shadow: "rgba(6, 7, 11, 0.72)"
typography:
  sans: "'gg sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif"
  mono: "ui-monospace, 'Cascadia Code', Consolas, monospace"
layout:
  sidebar: "224px"
  content-inset: "clamp(24px, 2.7vw, 46px)"
  card-gap: "16px"
  card-width: "360–440px at supported desktop sizes"
rounded:
  modal: "14px"
  panel: "12px"
  card: "10px"
  control: "8px"
  compact-control: "7px"
  badge: "5px"
---

# Discord Auto Quest design system

Discord Auto Quest uses a calm obsidian desktop shell inspired by modern dark game-library utilities, paired with preserved Discord-style quest cards. Its original quest-badge mark and **Discord Auto Quest** display name identify it as an independent utility. The **Settings & About** popover retains the backend-confirmed version, MIT licence, and unaffiliation statement.

## Workspace shell and ambient depth

The window grounds itself on deep obsidian (`#101116`) with subtle, directional ambient lighting washes (`.ambient-canvas`) keyed to the active view. In **Ongoing** and **Available** the wash takes the accent colour of the quest on show, read from Discord, instead of a fixed mood; **Completed** stays calm emerald. Ambient lighting crossfades (`380ms ease`) and is hidden when `prefers-reduced-transparency: reduce` is active.

### Sidebar and compact navigation

The 224px sidebar uses a solid obsidian surface. A 32px quest badge and the app name sit above **Quests**. Ongoing, Available, and Completed retain their counts when the user searches. A tinted indigo background and count badge identify the selected view.

**Updates** and **Settings & About** sit above the Discord connection status. A dot marks a new version. Connection problems expose the relevant action, including **Restart Discord**, **Try again**, or **Check again**.

From 781px through 1010px, the connected sidebar becomes an 80px rail. Navigation labels sit below their icons. Utility buttons keep their accessible names and tooltips. The full sidebar returns for connection recovery so messages and buttons remain readable. At 780px and below, navigation stacks above the workspace.

### Sticky top command bar

A translucent sticky top bar (`rgba(17, 19, 24, 0.82)`, `backdrop-filter: blur(18px) saturate(140%)`) sits above the workspace with a subtle bottom rule and a soft fade after 8px of scrolling.

- **Recessed search input:** per-view placeholder (`Search ongoing quests…`, `Search available Orbs quests…`, `Search completed quests…`), `/` keyboard shortcut hint, and an inline clear button (`×`) when non-empty. Each view retains its own search query and scroll position during the session.
- **Right action cluster** groups Refresh and Notifications beside a divider and one global Work button. Refresh spins once on click. A lavender dot signals unread notifications, and the bell’s accessible name includes the unread count.
- **Consistent Work / Stop toggle:** both `Work my quests` (blurple `#5865f2`) and `Stop working` (crimson `#c83e4d`) share the exact same `158px` minimum width, `38px` height, `8px` radius, specular top highlight, and primary visual weight so toggling never shifts header layout.

### Inline banners and views

Compact inline banners (`.banners-stack`) sit cleanly beneath the top bar for application updates, Work recovery/operation alerts (with a `Confirm Stop` quick action when Work is paused), and stale-feed notices (with a `Reconnect` action).

- **Ongoing** leads with one grid of original quest cards. The active card stays first during search. **Up next** and **Queued** follow the full backend order even when a search hides an earlier card. Stopped sessions show **Pending**. **Needs manual play** and **Needs attention** remain separate. Waiting sessions offer **Browse Available**.
- A **session stage** sits at the top of Ongoing and replaces the header status text and the waiting callout. A liquid orb fills to the active quest's measured percent, beside the quest name, the time left and the next quest in the queue, over that quest's own art. A stopped session states how many quests are ready and the Orbs to earn. Remaining time comes from the last fresh Discord reading when the active task matches the measured task and uses seconds. It does not count down between readings. Reaching the target hides the estimate while Discord confirms completion.
- **Completion:** once Discord confirms a completion, orbs fly from the stage into **Completed**. The flight plays once per completion and is skipped when the window is hidden or reduced motion is set.
- **Available** features up to three Orbs offers with artwork, a title, reward, end date and acceptance button. Drag, pagination dots and arrows change the slide. The position indicator shows the current offer and total. Searching hides the banner and filters the original cards under **All Orbs offers**.
- **Completed:** presents a clean header with no summary stat strip, grouping cards into **Unclaimed rewards** first and **Claimed rewards** below. **Other completed** (expired or unconfirmed reward status) remains hidden whenever empty and appears only when Discord actually returns such an entry, keeping sidebar counts and visible cards honest.

The responsive grid uses container queries (`container-name: quests`) to show one, two, and three columns (`440px`, `896px`, `1352px` max widths) so a lone card stays compact and left-aligned. The development-only visual fixture entry is excluded from production builds.

## Preserved quest card anatomy and type

Quest cards keep their native layout, proportions, hierarchy, and button arrangement while harmonizing colors, borders, and elevation to the obsidian theme (`#191b22` card ground, `#20232d` hero backing, `rgba(255, 255, 255, 0.075)` hairline border, subtle shadow without hover lift).

Each card contains hero artwork, a neutral scrim blending into the card surface, a wordmark, publisher/end date, `80×80` reward art/progress ring, uppercase quest title (`12/16 px`, weight `700`), reward and boost (`16/20 px`, weight `600`), description (`12/16 px`), and a separated action footer (`16/20 px`, weight `500`, minimum `40 px` height). Publisher/date use `14/18 px`.

The font stack begins with `gg sans` when locally available, falling back to system UI sans (`-apple-system`, `BlinkMacSystemFont`, `'Segoe UI'`, `'Noto Sans'`, `Helvetica`, `Arial`). No proprietary font binary is bundled.

Quest media is read at runtime. Still hero artwork displays in cards and featured slides; previews continue in Discord. Missing media preserves dimensions and readable text. Game tiles are never used as reward artwork. Orbs use an original blue reward illustration when the record supplies no image; other rewards use observed artwork or an explicit neutral fallback. Publisher verification and selected platform are never invented when unavailable. The boost pill is informational.

## Honest states and actions

The normalized model in `src/lib/quest-view.ts` drives counts, membership, ordering, progress, and actions. Accepted-but-expired entries remain in Ongoing as expired. Discord's completion record alone moves a quest to Completed. Claimable, claimed, expired rewards, and unknown reward status remain distinct; participation expiry is not treated as the reward deadline.

An accepted quest with a coherent task shows a progress ring even at zero. Alternative tasks keep their values and targets paired; ambiguous platform selection shows requirements rather than an invented percentage. Counts and seconds remain distinct. Streaming/activity cards retain their voice-channel requirements.

Available membership and counts include only confirmed positive Orbs rewards, before search and sorting. The empty state says `No available Orbs quests`. Accepted and completed rewards retain all reward types.

**Accept quest** opens a 3-band obsidian review modal (`Cancel` / `Close` initial focus, top-right close button, structured `Reward` / `Platform` / `Ends` / requirements band, `Open in Discord`, `Confirm acceptance`). Known Desktop/console alternatives select Desktop only after confirmed acceptance. Accepted but unconfirmed selection is recoverable with `Use Desktop`; Console-selected quests use a Discord handoff. Active jobs and conflicting actions block selection. Acceptance feedback disappears after five seconds without moving keyboard focus; unresolved errors stay visible with recovery actions.

`Watch in Discord`, `Claim in Discord`, and `View reward in Discord` are explicit handoffs. External CTA buttons open validated HTTPS destinations and report failures. `Copy quest link` copies only the public quest URL. One anchored card menu opens at a time, with arrow navigation, Escape/outside dismissal, and keyboard focus restoration.

## Continuous sessions, updates, and notifications

The global Work control starts a session, including with an empty queue, and transitions cleanly between `Work my quests` and `Stop working`. Once all eligible accepted quests finish, Work automatically stops after confirming runtime cleanup and immediately returns the button to `Work my quests`. Connection recovery never silently resumes an uncertain job.

Application updates use a compact inline banner (and a sidebar `Updates` trigger) opening a 3-band obsidian confirmation dialog:

- **Header:** `42×42` app mark, `Update to {version}?`, `v{current} → v{next} · Windows x64` version line, top-right close button, and a dedicated amber callout when Work is active explaining that Work will stop cleanly first.
- **Release notes band:** recessed `#13151c` scrollable band rendering structured Markdown (headings, paragraphs, lists, emphasis, inline code, fenced code, dividers, and validated HTTPS links) with zero raw HTML injection.
- **Progress and footer:** clean download progress bar when installing, plus a separated footer noting `App will restart automatically` alongside `Cancel` and `Update now` / `Stop Work and update`.

Installed copies expose optional Windows notifications via a pill-switch checkbox in **Settings & About**; portable copies link directly to the GitHub release page (`Download new ZIP`).

The top-bar bell dropdown retains up to 50 recent app-session messages, unread indicators, expandable full instructions, `Mark all read`, outside dismissal, and Escape focus restoration. Up to three interruptible corner toasts stack and expire after five seconds and pause while hovered or focused. Critical Work recovery remains visible outside transient toasts. No message history is persisted.

## Motion, choreography, and accessibility

Motion follows a restrained desktop budget using shared curves (`--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`, `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`):

- **Instant press feedback:** buttons, nav items, and utility controls scale subtly (`0.97` / `0.95` / `0.94`) over `100ms var(--ease-out)` on `:active`.
- **Pointer-gated hovers:** all hover backgrounds and border shifts are gated behind `@media (hover: hover) and (pointer: fine)`. There are no card hover lifts or neon glows. Loops run only while they report live state (Work running, loading, refreshing). Entrances never replay on a poll.
- **Origin-aware vs. centered entrances:** popovers (`Settings & About` from bottom-left, `Notifications` and card `•••` menus from top-right) scale from `0.95` over `180ms var(--ease-out)`. Modals stay centered (`scale(0.96)` via `@starting-style` over `200ms var(--ease-out)`). Toasts enter from bottom (`translateY(16px) scale(0.97)` over `250ms var(--ease-drawer)`).
- **Zero latency for keyboard power actions:** keyboard shortcuts (`1`/`2`/`3` view switching, `/`, `Ctrl+F` and `Ctrl+K` search focus) and keyboard-opened menus/popovers transition instantaneously (`0ms`).
- **Navigation and counts:** a sliding indicator follows the selected view, and a live dot marks **Ongoing** while Work runs. A progress hairline under the top bar shows from every view. Counts roll to new values. View changes are direction-aware. Cards enter once per view change and glide when the queue reorders, never on a poll. Loading skeletons shimmer, and the Work button's play and stop glyphs morph.
- **Overlays:** toasts stack up to three with a visible clock. Popovers animate out as well as in, and dialogs grow from the button that opened them.
- **Quest cards are unchanged.**
- **Accessibility preferences:** `@media (prefers-reduced-motion: reduce)` collapses every transition, loop and flight and removes transform motion; `@media (prefers-reduced-transparency: reduce)` replaces translucent chrome with solid obsidian surfaces and disables ambient washes.

The [roadmap](docs/ROADMAP.md) records verified progress.
