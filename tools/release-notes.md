# Release Notes — Discord Auto Quest

**Version:** v1.5.0

**Status:** Draft

**Release Date:** 10/12/2026

## Overview

Introduces a calm obsidian desktop redesign with a translucent sidebar and sticky command bar, a pointer-draggable Featured Orbs offers banner in Available, consistent Work and Stop controls, and upgraded 3-band Update and Acceptance dialogs while preserving the native quest card layout.

## New Features

- Redesign the desktop shell with an obsidian surface scale, translucent `232px` sidebar rail with sliding active indicator, sticky top command bar with integrated search, and view-keyed directional ambient lighting.
- Add a single-surface **Featured Orbs offers** banner to **Available** with 1:1 pointer drag, edge rubber-banding, velocity-projected snapping, pagination dots, and arrow controls (hidden while searching).
- Add keyboard shortcuts (`1`, `2`, `3` for instant view switching; `/` to focus search), a top-bar **Refresh live feed** action, a sidebar **Updates** trigger, and Smart Tooltips with instant sibling handoff.
- Render structured Markdown release notes (headings, lists, emphasis, inline code, and validated HTTPS links) inside the upgraded Update confirmation dialog while keeping the update banner compact.

## Improvements

- Automatically stop **Work my quests** (and return the button to its stopped state) once all eligible accepted quests finish, with instant live state sync from the backend.
- Match **Work my quests** and **Stop working** to identical width, height, specular highlight, and primary visual weight so toggling never shifts the header layout, paired with an inline Work phase indicator.
- Lead **Ongoing** directly with the active quest card under **Active now** (green `Working` badge and live progress ring) and include a **Browse Available** shortcut while Work is waiting.
- Upgrade **Update** and **Acceptance** dialogs with a 3-band obsidian layout (`AppMark`, version transition metadata, amber active-Work callout, top-right close button, and separated footer) and restyle **Settings & About** with a pill-switch Windows notifications toggle.
- Harmonize preserved quest cards to the obsidian palette without altering card layout or proportions, and respect both `prefers-reduced-motion` and `prefers-reduced-transparency` with zero horizontal overflow down to 320px.

Downloads include the setup EXE, portable ZIP, installer signature, latest.json, and SHA256SUMS. The installer provisions WebView2 when needed; the portable ZIP requires it already installed. These builds have no Windows publisher signature. Updates require confirmation; rewards are claimed in Discord. Linux is excluded and macOS remains paused.

MIT license and required notices are included. See [release verification](https://github.com/edisonmalasan/discord-auto-quest/blob/main/docs/RELEASE_CHECKS.md) for exact-asset evidence.
