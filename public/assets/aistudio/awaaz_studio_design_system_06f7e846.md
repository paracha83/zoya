---
name: "Awaaz Studio HUD"
description: "Dark-only futuristic sci-fi HUD voice-assistant design system with neon cyan, green, red, and white node telemetry, chamfered glass panels, and technical monospace typography."
---

## Overview

**Awaaz Studio** is a personal voice character assistant built around a futuristic sci-fi heads-up display (HUD). The interface evokes a calm, high-precision orbital command deck: near-black navy space (`#05080F`) layered with a faint coordinate grid, subtle scanlines, and chamfered translucent glass panels framed by crisp 1px glowing borders.

The primary focus is always the active holographic character bust in the center, flanked by telemetry widgets (briefs, rotating wireframe globe) on the left, live voice/notes transcripts on the right, and four color-coded system nodes (`MEMORY`, `SKILLS`, `CHARACTER`, `SETTING`) wired directly into the core.

## Colors

Awaaz Studio is **dark-only**. All surfaces step outward from the `#05080F` void without pure `#000000` halation. Neon cyan (`#22D3EE`) anchors the primary HUD frame and `MEMORY` node; emerald green (`#22C55E`) identifies `SKILLS`; alert red (`#EF4444`) marks `CHARACTER` and the hexagonal `TERMINATE` control; crisp white (`#F8FAFC`) denotes `SETTING`.

```yaml
colors:
  primary: "#22D3EE"
  on-primary: "#021A20"
  primary-container: "#083344"
  on-primary-container: "#A2EEFF"
  skills: "#22C55E"
  on-skills: "#021F0D"
  skills-container: "#052E16"
  on-skills-container: "#BBF7D0"
  character: "#EF4444"
  on-character: "#1A0303"
  character-container: "#450A0A"
  on-character-container: "#FECACA"
  setting: "#F8FAFC"
  on-setting: "#05080F"
  surface: "#05080F"
  on-surface: "#E2F4FA"
  on-surface-variant: "#8AB4C4"
  surface-container-low: "#080D17"
  surface-container: "#0B1220"
  surface-container-high: "#101A2E"
  surface-container-highest: "#16233D"
  outline: "#1E3A4C"
  outline-variant: "#122534"
  error: "#EF4444"
  on-error: "#1A0303"
  error-container: "#450A0A"
  on-error-container: "#FECACA"
  success: "#22C55E"
  on-success: "#021F0D"
  warning: "#F59E0B"
  on-warning: "#1F1202"
```

## Typography

Three Google Fonts drive the HUD hierarchy: **Orbitron** for futuristic display headings and top-level titles, **Rajdhani** for legible UI body copy and bilingual Hinglish/Roman Urdu transcripts, and **JetBrains Mono** for uppercase telemetry labels, status indicators, and timestamps. Screens displaying Nastaliq Urdu or Devanagari script also load Noto Nastaliq Urdu and Noto Sans Devanagari as script fallbacks.

```yaml
typography:
  display-lg:
    fontFamily: "Orbitron"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: 1.5px
  display-lg-mobile:
    fontFamily: "Orbitron"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: 1px
  headline-lg:
    fontFamily: "Orbitron"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: 1px
  headline-md:
    fontFamily: "Orbitron"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0.75px
  headline-sm:
    fontFamily: "Orbitron"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0.75px
  title-md:
    fontFamily: "Rajdhani"
    fontSize: 17px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0.25px
  body-lg:
    fontFamily: "Rajdhani"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Rajdhani"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 1.2px
  label-md:
    fontFamily: "JetBrains Mono"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 1px
  label-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 10px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.8px
```

## Layout & Spacing

Desktop (`1440px`) uses a three-column HUD cockpit grid: left column for `YOUR BRIEFS` and the rotating wireframe globe, a narrow connector rail for the four color-coded system nodes (`MEMORY`, `SKILLS`, `CHARACTER`, `SETTING`), the dominant center holographic character frame, and the right column for `VOICE` / `NOTES` transcripts, anchored by a persistent top utility bar and bottom `VISUAL HUB READY` strip.

Mobile (`390px`) stacks the center holographic character panel at the top, followed by the four system nodes as a horizontal tab row, and swipeable/tabbed `BRIEFS` / `VOICE` / `NOTES` panels with a bottom `VISUAL HUB` sheet bar. All spacing adheres to a 4px base grid.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 20px
```

## Elevation & Depth

Depth is conveyed through **translucent glass fills** (`surface-container` at 75–85% opacity), **1px crisp glowing borders** (`outline` and `primary` at 30–60% opacity), and subtle radial inner glows rather than drop shadows. Background surfaces carry a faint `24px` cyan coordinate grid and subtle horizontal scanlines.

## Shapes

Panels, cards, and primary HUD frames use **chamfered (angled-cut) corners** (`clip-path: polygon(12px 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%, 0 12px)`) paired with a 1px SVG or pseudo-element border. The `TERMINATE` action uses a sharp **hexagonal** silhouette. Standard inputs, chips, and badges use tight technical radii.

```yaml
rounded:
  none: 0px
  xs: 2px
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

HUD telemetry feels crisp, instantaneous, and mechanical. State transitions (node selection, mic toggle, tab switch) complete within `120ms`. Panels and drawers enter with a tight decelerating glide (`200ms`). Ambient animations are strictly purposeful: the rotating wireframe globe, active voice waveform rings, and holographic particle shimmer.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Calm, technical, and personal. System labels are concise uppercase telemetry (`VISUAL HUB READY`, `● is thinking`, `SYS v2.4`).
- **Bilingual Copy:** Supports English, Hinglish, and Roman Urdu naturally in transcripts and character dialogue (e.g., *"Haan, main sun rahi hoon — batao aaj ka kya plan hai?"*), with character names clearly tagging every transcript line.
- **Action Labels:** Direct, single-verb or two-word HUD commands (`TERMINATE`, `ACTIVATE`, `SAVE`, `ACCESS`, `CLASSIC`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
