# 06_Implementation_Plan.md — Implementation Plan (Internal Build Order for AI Studio)

**Audience:** Google AI Studio. This is an internal execution plan to build the **whole website in one run** after the message `Follow the plan`. It is not a set of user prompts.

**Inputs you receive:** `01_PRD.md`, `02_TRD.md`, `03_App_Flow.md`, `04_UI_UX_Design_Brief.md`, `05_Backend_Schema.md`, this file, and the Google Drive Zip `AwaazStudio_UI_Stitch.zip`.

---

## 0. Ground Rules

1. **UI comes from the Drive Zip.** Use its code as the base; do not design anything new for screens that exist in it. Never change layout, colors, typography, spacing, components or copy from the Zip (see `04`).
2. Stack: React 18 + TypeScript + Vite, Tailwind (build-time), React Router, TanStack Query, Zustand, Supabase JS.
3. Names (tables, columns, routes, components, env vars) must match the documents **exactly**.
4. Write **Supabase-ready** code, but do **not** try to create the database. Missing Supabase env must not crash the app: show seeded in-memory data (mock mode).
5. Default `VITE_USE_MOCK_AI=true` so every voice/AI feature is demonstrable without providers. Provider wiring happens later through `/api/*` and the AI Gateway step.
6. No secrets in code. No service-role key. Only `VITE_` variables in the client.
7. Ensure Cloudflare readiness from the start (Section 9).
8. If a Pending screen has no Zip code, build it from the same tokens/patterns (see `04`, Section 7).

## 1. Build Order

### Step 1: Project base and UI foundation
- Scaffold Vite + React + TS; install dependencies: `react-router-dom`, `@tanstack/react-query`, `zustand`, `@supabase/supabase-js`, `tailwindcss`, `postcss`, `autoprefixer`, `@uiw/react-codemirror` (+ language packs), `jszip`, `@mediapipe/tasks-vision`.
- Extract the Zip. Move Tailwind config values into `tailwind.config.ts`; move custom CSS helpers into `src/styles/hud.css`; load all fonts in `index.html`; remove the Tailwind CDN script.
- Copy needed images from the Zip into `public/assets/`; replace remote/base64 images (see `04` Section 6).
- Create `.env.example`, `.npmrc` (`legacy-peer-deps=true`), `public/_redirects`, `package-lock.json` only (no bun lock files).

### Step 2: Design system and shared components
- Build `src/components/ui/*` and `src/components/hud/*` (HudShell, TopBar, NodeRail, HologramPanel, TerminateButton, MicButton, VoiceNotesPanel, BriefsPanel, GlobeWidget, VisualHubStrip, Chamfer) directly from the Zip markup.
- Implement `classic` mode toggle (simplified layout, same tokens) and `useUiMode` store.
- Toast, Modal, Skeleton, EmptyState in HUD style.

### Step 3: Routing, auth and data layer
- `routes.tsx` with all routes from `03_App_Flow.md` Section 1; `AuthGuard`; `NotFound`.
- `src/lib/supabase.ts`, `src/lib/env.ts` (env validation with friendly setup screen).
- `src/types/db.ts` mirroring `05_Backend_Schema.md`.
- Service modules in `src/services/*` with Supabase implementations and in-memory mock fallbacks using the same function signatures.
- AI service interface (`src/services/ai/index.ts`) with `mockProvider` and `gatewayProvider`.

### Step 4: Core screens (Zip-based first)
1. **Home: Main HUD Dashboard** (`/`) from `home_main_hud_dashboard_*`: BRIEFS panel, node rail navigation, hologram panel with status states, VOICE/NOTES panel with real data, Visual Hub strip.
2. **Files** (`/skills/files`) from `file_explorer_directory_view_*`: directory list, table, inspector, search, quota bar, empty state.
3. **Notification Settings** (`/settings/notifications`) from `notification_settings_*`: all toggles, quiet hours, volume slider, SAVE/RESET.
4. **Boot Sequence & Login** (`/login`).

### Step 5: Voice engine
- `useMic`, `useAudioLevel`, `useTts`, `voiceSession` store with the state machine `IDLE → LISTENING → THINKING → SPEAKING`.
- Barge-in, TERMINATE, keyboard input fallback, sentence-level TTS queue, emotion chip updates.
- **Live Voice Conversation (Focus Mode)** (`/live`) and wire Home to the same engine.
- Mock provider returns scripted Hinglish/Roman Urdu replies with emotion tags and synthesizes audio through the browser's speech synthesis so the flow is demonstrable.

### Step 6: Characters
- **Characters Library**, **Character Editor**, **Voice & Emotion Settings** with preview/test, duplicate, delete confirm, validation (language mix = 100).
- **Group Conversation (Apply to All)** with ordering, sequential speaking, per-character mute, STOP ALL.

### Step 7: Skills
- **Skills Hub** with task list and command bar; `skill_tasks` lifecycle (mock progress simulation).
- **Website Builder Workspace**: file tree, CodeMirror editor, sandboxed iframe preview (`sandbox="allow-scripts"`), device switcher, mobile tabs (CHAT / CODE / PREVIEW), progress stepper, DOWNLOAD ZIP via `jszip`.
- **Design Studio**: prompt input, 4-variation grid, Regenerate/Upscale/Edit/Download/Save, style presets, aspect ratios, history, skeletons.

### Step 8: Intelligence and personal data screens
- **Visual Hub (Camera & Gesture)**: camera permission, in-browser hand tracking, gesture mapping editor, actions wired to the voice engine. No frames uploaded or stored.
- **Daily Briefs & Web Search**: topics, brief cards, search with summary + sources, Read aloud, Save to Memory.
- **Memory, Notes & History**: three tabs, learn-automatically toggle, clear-all confirm, history search/filter/replay/export/delete/continue.

### Step 9: System screens
- **Updates & Upgrades**: version info, update list, auto-update toggle, approval queue (Review/Approve/Reject), rollback, history timeline.
- **Settings**: all sections from `03_App_Flow.md` Section 12, device selectors with test, services status badges, data export/delete, sign out.

### Step 10: Server routes (stubs)
- Create `functions/api/_auth.ts` and route files `chat.ts`, `stt.ts`, `tts.ts`, `search.ts`, `image.ts`, `briefs.ts` with JWT verification, validation and clear `TODO(provider)` markers. Do not hard-code any provider SDK or keys; the AI Gateway wiring is completed in a later step.

### Step 11: Polish and QA
- Loading, empty, error and offline states on every screen.
- Responsive check at 390 px and 1440 px (plus 320 / 768 / 1920).
- Accessibility pass (focus rings, ARIA labels, captions, reduced motion).
- Compare every screen against the Zip (Mobile + Desktop) and fix differences.

## 2. Page / Component Checklist

| Route | Component | Source |
|-------|-----------|--------|
| `/login` | `BootLogin` | Build from tokens |
| `/` | `HomeDashboard` | Zip: `home_main_hud_dashboard_*` |
| `/live` | `LiveVoiceFocus` | Build from tokens + Home hologram |
| `/characters` | `CharactersLibrary` | Build from tokens |
| `/characters/new`, `/characters/:characterId` | `CharacterEditor` | Build from tokens |
| `/characters/:characterId/voice` | `VoiceEmotionSettings` | Build from tokens |
| `/group` | `GroupConversation` | Build from tokens |
| `/skills` | `SkillsHub` | Build from tokens |
| `/skills/website-builder[/:projectId]` | `WebsiteBuilder` | Build from tokens |
| `/skills/design-studio` | `DesignStudio` | Build from tokens |
| `/skills/files` | `FileExplorer` | Zip: `file_explorer_directory_view_*` |
| `/visual-hub` | `VisualHub` | Build from tokens |
| `/briefs` | `BriefsSearch` | Build from tokens |
| `/memory` | `MemoryNotesHistory` | Build from tokens |
| `/updates` | `UpdatesUpgrades` | Build from tokens |
| `/settings` | `Settings` | Build from tokens |
| `/settings/notifications` | `NotificationSettings` | Zip: `notification_settings_*` |

If the Drive Zip contains additional or updated screens, prefer the Zip over "Build from tokens".

## 3. Dependencies Between Steps

Step 1 → 2 → 3 are prerequisites for everything. Step 5 (voice engine) is required before Steps 6, 7 (task commands) and 8 (Read aloud, gestures). Step 3 services are required by all screens. Step 10 can be done any time after Step 3.

## 4. Mock Data Requirements

Seed in-memory data (used when Supabase env is missing or `VITE_USE_MOCK_AI=true`): 3 characters with Hinglish/Roman Urdu greetings, 3 original voice presets, sample briefs (tech, weather, reminder; no hard-coded city in components), notes, memories, 3 skill tasks in different statuses, a sample website project with 6 files, 4 sample generated images (CSS gradients/SVG placeholders), default gestures, 2 update proposals.

## 5. Testing Checkpoints

1. After Step 3: app boots, routes resolve, `/login` guard works, missing-env screen appears when needed.
2. After Step 4: Home, Files and Notification Settings match the Zip on mobile and desktop.
3. After Step 5: full voice loop works in mock mode (listen → think → speak), barge-in and TERMINATE work.
4. After Step 6: create/edit/duplicate/delete character; Apply to All speaks sequentially.
5. After Step 7: a skill task progresses; Website Builder preview renders; Zip downloads; Design Studio shows 4 variations.
6. After Step 8–9: camera permission flow, memory/notes/history CRUD, update approve/reject/rollback.
7. Final: `npm run build` passes; no console errors on any route.

## 6. Supabase-Ready Requirements

Service functions call tables/columns exactly as in `05_Backend_Schema.md`; use the user's session; never use a service-role key; handle empty results and errors; use signed URLs for storage; enums (emotion, status, kinds) defined once in `src/types/db.ts`.

## 7. What Not to Do

- Do not redesign the UI or add a light theme.
- Do not use real people's names for voices or claim to clone any real voice.
- Do not upload or store camera frames.
- Do not add Vercel configuration; hosting is Cloudflare only.
- Do not add billing, multi-user or public sign-up features.
- Do not commit `.env` files or secrets.

## 8. Pass 2 Expectations (when the same files + Zip are provided again)

Re-read all documents and the Zip, compare with the existing code, and: complete anything missing or incomplete; fix any UI difference from the Zip; make code consistent with `05_Backend_Schema.md` names; verify Section 9; run the final checklist below.

## 9. Cloudflare Readiness

- `npm run build` outputs to `dist`.
- `public/_redirects` contains `/* /index.html 200`.
- Only `package-lock.json` exists; no `bun.lock` / `bun.lockb`.
- Root `.npmrc` contains `legacy-peer-deps=true`.
- Node version pinned (`.nvmrc` with 20).
- `.env.example` lists every variable from `02_TRD.md` Section 11 with empty values.
- `functions/api/*` present and free of secrets.

## 10. Final Checklist

- [ ] All 17 routes work and match `03_App_Flow.md`
- [ ] Home, Files, Notification Settings identical to the Zip (mobile + desktop)
- [ ] Pending screens consistent with the same design tokens
- [ ] Voice loop, interrupt, TERMINATE, emotions work in mock mode
- [ ] Characters CRUD, voice settings, Apply to All work
- [ ] Skills tasks, Website Builder, Design Studio, Files work
- [ ] Visual Hub gestures work locally, nothing uploaded
- [ ] Briefs/search, Memory/Notes/History, Updates, Settings work
- [ ] Loading / empty / error / offline states present everywhere
- [ ] Table/column/enum names match `05_Backend_Schema.md`
- [ ] No secrets or service-role keys; `VITE_` only on the client
- [ ] `npm run build` passes; Cloudflare readiness items satisfied
