# 04_UI_UX_Design_Brief.md — UI/UX Design Brief (Based on Stitch Design)

---

## 0. MANDATORY INSTRUCTION (READ FIRST)

**The code inside the Google Drive Zip `AwaazStudio_UI_Stitch.zip` is the single source of truth for the UI.**

- Use that Zip's code as the base for every screen. **Do not create a new design.**
- Do **not** change layout, colors, typography, spacing, radii, components, copy, or icons from the Zip.
- Convert the Zip's HTML into React + TypeScript components as described in `02_TRD.md` Section 4; only **wire** behavior (data, auth, forms, navigation, audio).
- Read `awaaz_studio_design_system.md` inside the Zip: it is the authoritative token file. If anything in this brief differs from the Zip, **the Zip wins**.
- For screens that are **not in the Zip yet** (marked Pending in Section 5), build them using the same tokens, components and patterns (Section 7). Do not invent a different visual language.

**Provisional status:** at the time of writing, the Zip contains Home, Files and Notification Settings only. When the final Zip is approved, this file will be updated to match it, and the Zip then overrides Section 7 for every screen it covers.

---

## 1. Design Concept

Futuristic sci-fi **HUD** (heads-up display), dark-only, "calm orbital command deck". The active holographic character is always the focal point. Reference: user-provided HUD screenshot (three-column cockpit, four color-coded nodes wired to the center character, VOICE/NOTES panel, Visual Hub strip).

## 2. Design Tokens (from Stitch design system)

### Colors

| Token | Hex | Use |
|-------|-----|-----|
| `background` | `#05080F` | Page void |
| `surface` | `#0A0E16` | Base surface |
| `surface-container-low` | `#0F141F` | Low panels |
| `surface-container` | `#151B29` | Glass panels (75–85% opacity) |
| `surface-container-high` | `#1E2638` | Raised panels |
| `on-surface` / `on-background` | `#E0E2ED` | Main text |
| `on-surface-variant` | `#94A3B8` | Secondary text |
| `primary` | `#22D3EE` | Neon cyan: HUD frame, active states, MEMORY node |
| `on-primary` | `#00363E` | Text on primary |
| `primary-container` | `#004E5A` | Cyan containers |
| `on-primary-container` | `#A2EEFF` | Text on cyan containers |
| `secondary` | `#22C55E` | Neon green: SKILLS node |
| `secondary-container` / `on-secondary-container` | `#003915` / `#6BFF8F` | Green containers |
| `tertiary` | `#EF4444` | Neon red: CHARACTER node, TERMINATE |
| `tertiary-container` / `on-tertiary-container` | `#68000A` / `#FFDAD7` | Red containers |
| `error` | `#EF4444` | Errors (same as tertiary) |
| `outline` | `#859397` | Borders (30–60% opacity with primary) |
| `outline-variant` | `#1E293B` | Subtle dividers |
| `settings-white` | `#F8FAFC` | SETTING node |

Dark-only. No light theme.

### Typography

| Role | Font | Notes |
|------|------|-------|
| Display / headline | Orbitron 600–700 | `display-lg` 40/48 (mobile 28/36), `headline-lg` 24/32, `headline-md` 18/24, letter-spacing 0.75–1.5px |
| Body | Rajdhani 500 | `body-lg` 18/26, `body-md` 15/22 |
| Label / telemetry | JetBrains Mono 500–600 | UPPERCASE; `label-lg` 13/18, `label-sm` 11/16, plus the smallest label token defined in the Zip design system file |
| Urdu / Hindi | Noto Nastaliq Urdu, Noto Sans Devanagari | Fallbacks; transcripts support RTL runs |

### Spacing (4 px base)

`gutter-xs 4`, `gutter-sm 8`, `gutter-md 12`, `gutter-lg 16`, `gutter-xl 24`, `section 32`, `page-margin 20`.

### Shape & Radius

Panels use **chamfered corners** via `clip-path` (`hud-chamfer` 14 px, `hud-chamfer-sm` 8 px) plus a 1 px glowing border. TERMINATE uses a **hexagon** (`hud-hex`). Radii: `xs 2`, `sm 4`, `DEFAULT 6`, `md 8`, `lg 12`, `full 9999`.

### Elevation

No drop shadows. Depth = translucent glass fills + 1 px glowing borders + subtle radial inner glow. Background: 28 px cyan coordinate grid (`hud-grid-bg`) and scanlines (`hud-scanlines`).

### Motion

State change 120 ms ease-out; surface enter 200 ms `cubic-bezier(0.2,0,0,1)`; exit 150 ms `cubic-bezier(0.3,0,1,1)`. Ambient: rotating globe (`globe-spin`, 28 s), voice waveform ring, hologram particle shimmer. Respect `prefers-reduced-motion` (disable ambient loops).

### Icons

Material Symbols Outlined (e.g., `graphic_eq`, `tune`, `memory`, `bolt`, `face`, `settings`, `mic`, `power_settings_new`, `visibility`, `pan_tool`).

## 3. Component Styles

- **Buttons:** primary = cyan glow border with uppercase mono label; icon buttons square chamfered; **TERMINATE** = red hexagon with `power_settings_new`; mic button beside it.
- **Cards / panels:** chamfered glass, title in small mono uppercase, status chip at top right (e.g., `SYNCED`, `LIVE`, `ARMED`, `INDEXED`).
- **Tabs:** underlined mono labels (`VOICE` / `NOTES`, `BRIEFS`); node tabs colored per node.
- **Forms:** dark inputs with 1 px outline, cyan focus glow, mono labels; toggles and sliders with cyan active track.
- **Modals / sheets:** chamfered glass; mobile uses bottom sheets.
- **Chips / badges:** tight radii, mono uppercase, dot badge for live states.
- **Toasts:** bottom-center HUD strip, cyan (info), green (success), red (error).
- **Empty states:** icon + one-line Roman Urdu/English message + primary action.

## 4. Layout & Responsive Behavior

| Item | Desktop (≥ 1024 px, reference 1440) | Mobile (reference 390) |
|------|-------------------------------------|------------------------|
| Home | 3 columns: left BRIEFS + globe, node rail, center hologram, right VOICE/NOTES; top bar; bottom Visual Hub strip | Hologram on top, node row as horizontal tabs, BRIEFS/VOICE/NOTES as tabs, compact Visual Hub bar |
| Secondary screens | Top bar with breadcrumb + back arrow, content grid, inspector/side panels | Compact header + back arrow, single column, bottom sheets for side panels |
| Navigation | Node rail + top bar links | Node row + bottom Visual Hub bar |

Breakpoint: Tailwind `lg` (1024 px) separates mobile and desktop variants. Both variants exist in the Zip for every screen.

## 5. Screen-to-Route Mapping

| Stitch Screen | Route | Component | Zip folders | Status |
|---------------|-------|-----------|-------------|--------|
| Boot Sequence & Login | `/login` | `BootLogin` | — | Pending |
| Home: Main HUD Dashboard | `/` | `HomeDashboard` | `home_main_hud_dashboard_desktop`, `home_main_hud_dashboard_mobile` | **In Zip** |
| Live Voice Conversation (Focus Mode) | `/live` | `LiveVoiceFocus` | — | Pending |
| Characters Library | `/characters` | `CharactersLibrary` | — | Pending |
| Character Editor | `/characters/new`, `/characters/:characterId` | `CharacterEditor` | — | Pending |
| Voice & Emotion Settings | `/characters/:characterId/voice` | `VoiceEmotionSettings` | — | Pending |
| Group Conversation (Apply to All) | `/group` | `GroupConversation` | — | Pending |
| Skills Hub | `/skills` | `SkillsHub` | — | Pending |
| Website Builder Workspace | `/skills/website-builder[/:projectId]` | `WebsiteBuilder` | — | Pending |
| Design Studio | `/skills/design-studio` | `DesignStudio` | — | Pending |
| Files | `/skills/files` | `FileExplorer` | `file_explorer_directory_view_desktop`, `file_explorer_directory_view_mobile` | **In Zip** (from earlier export; must be merged into the final Zip) |
| Visual Hub (Camera & Gesture) | `/visual-hub` | `VisualHub` | — | Pending |
| Daily Briefs & Web Search | `/briefs` | `BriefsSearch` | — | Pending |
| Memory, Notes & History | `/memory` | `MemoryNotesHistory` | — | Pending |
| Updates & Upgrades | `/updates` | `UpdatesUpgrades` | — | Pending |
| Settings | `/settings` | `Settings` | — | Pending |
| Notification Settings | `/settings/notifications` | `NotificationSettings` | `notification_settings_desktop`, `notification_settings_mobile` | **In Zip** |

## 6. Known Issues in the Current Zip (AI Studio must handle)

1. **Tailwind CDN:** pages load `cdn.tailwindcss.com`. Replace with a proper build-time Tailwind setup using the same config values.
2. **Remote image URL:** the hologram bust is loaded from a Stitch-hosted `lh3.googleusercontent.com/aida/...` URL that may expire. Save it as `public/assets/hologram-bust.png` if obtainable; otherwise use a CSS/SVG particle-bust fallback and list it in the Images workflow.
3. **Globe image:** earlier Home export embedded a ~1.4 MB base64 PNG; the newer export uses a lighter version. Use the lightweight version and store the globe as a static file or SVG; never embed large base64 in components.
4. **Sample content:** names and places in the mock copy (e.g., character "AIZA-01"/"ZOYA", "Delhi/NCR" weather) are placeholders. Show real data from services; keep mock copy only in mock data. Mock weather/brief location text must not be hard-coded into components.
5. **Placeholder links:** Feedback, Manage Billing, Support are non-functional (toast "Coming soon").
6. **Multiple exports:** screens came from separate Stitch exports; verify Home, Files and Notification Settings share identical top bar, tokens and component styles after merge.
7. **Missing screens:** see Pending in Section 5.

## 7. Building Pending Screens (same language, no redesign)

Use `00_Stitch_UI_Prompts.md` (screen-by-screen descriptions) as the content spec, and compose from the Home/Files/Notification Settings patterns:

- Wrap every screen in `HudShell`: grid background, scanlines, top utility bar (logo, version, Feedback, Manage Billing, Support, Explore, `classic` toggle) and, where relevant, the bottom `VISUAL HUB READY` strip.
- Secondary screens follow the Files / Notification Settings pattern: back arrow + breadcrumb, chamfered panels, status chip, uppercase mono labels, cyan primary actions, red only for destructive/terminate actions.
- Color-code by node: Memory screen cyan accents, Skills screens green accents, Characters screens red accents, Settings screens white accents.
- Hologram bust (Live Voice, Characters, Group) reuses the Home hologram component with state-driven glow (Idle / Listening / Thinking / Speaking).
- Login/Boot: hologram forming animation + chamfered login panel with `ACCESS` button and `ACCESS DENIED` error state.
- Every screen needs loading (skeleton), empty, and error states in HUD style.
- Mobile variants: single column, bottom sheets for side panels, tabs for multi-panel layouts.

## 8. Image & Icon Direction

- Images: hologram bust (cyan particle wireframe), globe (cyan wireframe) and optional character hologram variants. All other visuals are CSS/SVG HUD elements.
- Icons: Material Symbols Outlined only; consistent stroke weight; no mixed icon sets.
- Avatars: holographic style thumbnails; user-uploaded avatars are cropped to chamfered frames.

## 9. Accessibility

- Contrast: `on-surface` on `surface-*` meets WCAG AA; neon colors only for accents and large text.
- Visible focus ring (cyan 2 px) on every interactive element; full keyboard operation.
- ARIA labels on icon-only buttons (mic, terminate, node tabs); `aria-live="polite"` on captions/transcript.
- Captions for all spoken output; waveform has a text status alternative.
- Reduced-motion support; touch targets ≥ 44 px on mobile.
- RTL support for Urdu text inside transcripts (`dir="auto"`).

## 10. Inconsistency Checklist for AI Studio

After Pass 1 and Pass 2, verify against the Zip (Mobile + Desktop): top bar content, node colors, hologram panel, TERMINATE hexagon, VOICE/NOTES panel, Visual Hub strip, Files layout (directory list + table + inspector), Notification Settings (toggles, quiet hours, volume slider). Any difference must be corrected to match the Zip.
