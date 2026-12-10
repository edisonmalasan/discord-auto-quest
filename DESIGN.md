---
name: discord-auto-quest
description: A calm obsidian desktop workspace for live Discord quests, pairing Steam-inspired spatial depth with preserved Discord-style quest cards and original brand identity.
colors:
  ground: "#111318"
  surface: "#171920"
  surface-2: "#1c1f27"
  sidebar: "rgba(17, 19, 24, 0.78)"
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
  sidebar: "232px"
  content-inset: "28px"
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

The window grounds itself on deep obsidian (`#111318`) with subtle, directional ambient lighting washes (`.ambient-canvas`) keyed to the active view: cool indigo for **Ongoing**, warm directional washes for **Available** featured offers, and calm emerald for **Completed**. Ambient lighting crossfades smoothly (`380ms ease`) and is hidden when `prefers-reduced-transparency: reduce` is active.

### Left sidebar (`232px`)

A translucent obsidian rail (`rgba(17, 19, 24, 0.78)`) holds:

- **Brand header:** `30×30` rounded quest-badge mark and `Discord Auto Quest` title (`14.5px`, weight `700`, `-0.02em`).
- **Primary navigation:** `Ongoing`, `Available`, and `Completed` with a sliding vertical active pill (`3px × 20px`), clean icons, search-independent `tabular-nums` counts (`—` while loading), and a quiet `6px` green live dot beside `Ongoing` while Work is running or waiting.
- **Lower utility stack:** an `Updates` button (with a subtle indicator dot when a newer version is available), `Settings & About` (opening an origin-aware popover anchored at bottom-left with version/licence details, `Check for updates`, and an optional pill-switch `Windows notifications` toggle for installed copies), and a grounded `ConnectionStatus` card pinned at the bottom showing live Discord readiness or deliberate recovery actions (`Restart Discord`, `Try again`, `Check again`).

### Sticky top command bar

A translucent sticky top bar (`rgba(17, 19, 24, 0.82)`, `backdrop-filter: blur(18px) saturate(140%)`) sits above the workspace with an Apple-style soft scroll-edge fade when scrolled (`scrollTop > 8`) instead of a harsh permanent divider:

- **Recessed search input:** per-view placeholder (`Search ongoing quests…`, `Search available Orbs quests…`, `Search completed quests…`), `/` keyboard shortcut hint, and an inline clear button (`×`) when non-empty. Each view retains its own search query and scroll position during the session.
- **Right action cluster:** circular `Refresh live feed` button (400 ms spin on click), circular `Notifications` bell button (red circular unread count badge, origin-aware dropdown panel), Smart Tooltips (`340ms` initial hover delay, instant `0ms` sibling handoff within `260ms`), an understated inline Work phase indicator (`Working · 1 of N`, `Waiting for quests`, `Work paused`, hidden on narrower viewports), and one global `Work my quests` / `Stop working` primary button.
- **Consistent Work / Stop toggle:** both `Work my quests` (blurple `#5865f2`) and `Stop working` (crimson `#c83e4d`) share the exact same `158px` minimum width, `38px` height, `8px` radius, specular top highlight, and primary visual weight so toggling never shifts header layout.

### Inline banners and views

Compact inline banners (`.banners-stack`) sit cleanly beneath the top bar for application updates, Work recovery/operation alerts (with a `Confirm Stop` quick action when Work is paused), and stale-feed notices (with a `Reconnect` action).

- **Ongoing:** opens first. When Work is active, the running quest leads directly as its preserved `QuestCard` under **Active now** (with a green `Working` badge and live progress ring — no separate horizontal progress strip), followed by **Pending** (`Up next`, `Queued`, or `Pending` when stopped), **Needs manual play** (`Auto-skipped` or `Manual play`), and **Needs attention**. When Work is waiting for accepted quests, a waiting callout offers a `Browse Available` shortcut.
- **Available:** when not searching, leads with a single-surface cinematic **Featured Orbs offers** banner showcasing up to three live Available offers with 1:1 pointer drag, progressive rubber-banding (`c = 0.55`), momentum-projected slide snapping (`d = 0.994`), expanding pagination dots, and prev/next arrows. Below it sits **All Orbs offers** in the standard responsive quest grid.
- **Completed:** presents a clean header with no summary stat strip, grouping cards into **Unclaimed rewards** first and **Claimed rewards** below. **Other completed** (expired or unconfirmed reward status) remains hidden whenever empty and appears only when Discord actually returns such an entry, keeping sidebar counts and visible cards honest.

The responsive grid uses container queries (`container-name: quests`) to show one, two, and three columns (`440px`, `896px`, `1352px` max widths) so a lone card stays compact and left-aligned. Below `780px`, the sidebar stacks cleanly on top of the main workspace with zero horizontal overflow down to `320px`. The development-only visual fixture entry is excluded from production builds.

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

The top-bar bell dropdown retains up to 50 recent app-session messages, unread indicators, expandable full instructions, `Mark all read`, outside dismissal, and Escape focus restoration. Interruptible corner toasts expire after five seconds and pause while hovered or focused. Critical Work recovery remains visible outside transient toasts. No message history is persisted.

## Motion, choreography, and accessibility

Motion follows a restrained desktop budget using shared curves (`--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`, `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`):

- **Instant press feedback:** buttons, nav items, and utility controls scale subtly (`0.97` / `0.95` / `0.94`) over `100ms var(--ease-out)` on `:active`.
- **Pointer-gated hovers:** all hover backgrounds and border shifts are gated behind `@media (hover: hover) and (pointer: fine)`. There are no card hover lifts, neon glows, looping decorations, or poll-driven entrance effects.
- **Origin-aware vs. centered entrances:** popovers (`Settings & About` from bottom-left, `Notifications` and card `•••` menus from top-right) scale from `0.95` over `180ms var(--ease-out)`. Modals stay centered (`scale(0.96)` via `@starting-style` over `200ms var(--ease-out)`). Toasts enter from bottom (`translateY(16px) scale(0.97)` over `250ms var(--ease-drawer)`).
- **Zero latency for keyboard power actions:** keyboard shortcuts (`1`/`2`/`3` view switching, `/` search focus) and keyboard-opened menus/popovers transition instantaneously (`0ms`).
- **Accessibility preferences:** `@media (prefers-reduced-motion: reduce)` collapses transitions and removes transform motion; `@media (prefers-reduced-transparency: reduce)` replaces translucent chrome with solid obsidian surfaces and disables ambient washes.

The [roadmap](docs/ROADMAP.md) records verified progress.
