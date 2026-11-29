# 03_App_Flow.md — User & Admin Experience

**Product:** Awaaz Studio. The single owner is both user and admin; there is no separate admin panel. Page and route names match the Stitch screen names in `01_PRD.md` Section 6.

---

## 1. Route Map & Navigation

| Screen | Route | Component | Reached from |
|--------|-------|-----------|--------------|
| Boot Sequence & Login | `/login` | `BootLogin` | Any protected route when signed out |
| Home: Main HUD Dashboard | `/` | `HomeDashboard` | After login; logo click |
| Live Voice Conversation (Focus Mode) | `/live` | `LiveVoiceFocus` | Home: expand/focus button on hologram panel |
| Characters Library | `/characters` | `CharactersLibrary` | `CHARACTER` node |
| Character Editor | `/characters/new`, `/characters/:characterId` | `CharacterEditor` | Library: Create / card click |
| Voice & Emotion Settings | `/characters/:characterId/voice` | `VoiceEmotionSettings` | Editor: voice section "Tune" |
| Group Conversation (Apply to All) | `/group` | `GroupConversation` | Library: Apply to All; Home: shortcut |
| Skills Hub | `/skills` | `SkillsHub` | `SKILLS` node |
| Website Builder Workspace | `/skills/website-builder`, `/skills/website-builder/:projectId` | `WebsiteBuilder` | Skills Hub: Web Development |
| Design Studio | `/skills/design-studio` | `DesignStudio` | Skills Hub: Graphic Design |
| Files | `/skills/files` | `FileExplorer` | Skills Hub: Files; Website Builder: "Open files" |
| Visual Hub (Camera & Gesture) | `/visual-hub` | `VisualHub` | Bottom Visual Hub strip |
| Daily Briefs & Web Search | `/briefs` | `BriefsSearch` | Home: YOUR BRIEFS panel; Skills Hub: Web Search; top bar "Explore" |
| Memory, Notes & History | `/memory` | `MemoryNotesHistory` | `MEMORY` node; Home: NOTES tab "Open" |
| Updates & Upgrades | `/updates` | `UpdatesUpgrades` | Settings: Updates; version tag in top bar |
| Settings | `/settings` | `Settings` | `SETTING` node |
| Notification Settings | `/settings/notifications` | `NotificationSettings` | Settings: Notifications |
| Not Found | `*` | `NotFound` | Unknown URL |

**Global navigation:**
- Desktop: top utility bar (logo, version, Feedback, Manage Billing, Support, Explore, `classic` toggle) + node rail on Home; secondary screens show a back arrow and a breadcrumb in the top bar (e.g., `SKILLS / FILES`).
- Mobile: node row on Home; secondary screens use a back arrow and compact header.
- Feedback / Manage Billing / Support are placeholders (toast "Coming soon"). Explore opens `/briefs`.
- `classic` toggle switches `interface_mode` between `hud` and `classic` and persists in `user_settings`.

## 2. Auth Flow

1. Visit any route → no session → redirect to `/login`.
2. Boot animation plays (skippable), then login panel appears.
3. Submit email + password → loading ("AUTHENTICATING…") → success: go to the originally requested route (default `/`).
4. Failure: inline error "ACCESS DENIED" and shake; no hint whether email or password was wrong.
5. "Forgot password": sends a Supabase reset email; confirmation toast.
6. Sign out (Settings) → clear state → `/login`.
7. Session expiry during use → modal "Session ended", then `/login`.

## 3. Home Flow (`/`)

- Layout: BRIEFS panel (left), node rail, hologram panel (center), VOICE/NOTES panel (right), Visual Hub strip (bottom).
- Mic button: starts a voice session with the **active character** (state machine in Section 4).
- TERMINATE: ends the session.
- Character chip (e.g., `ACTIVE // AIZA-01`) opens a quick-switch sheet listing characters.
- VOICE tab: live transcript; NOTES tab: pinned notes and idea log (add / edit inline).
- Empty state (no characters): hologram shows a placeholder with "CREATE YOUR FIRST CHARACTER" → `/characters/new`.

## 4. Live Voice Conversation Flow (`/live`, also used on Home)

State machine: `IDLE → LISTENING → THINKING → SPEAKING → IDLE`.

1. **IDLE:** mic ready. Tap mic or say wake word → `LISTENING`.
2. **LISTENING:** waveform ring reacts to input; live partial caption. Silence/end of utterance → `THINKING`.
3. **THINKING:** `● is thinking`; request sent to `/api/chat`.
4. **SPEAKING:** sentences streamed to TTS with emotion tag; emotion chip updates; captions appear.
5. **Barge-in:** user speaks during SPEAKING and sensitivity threshold met → stop audio, abort request → `LISTENING`.
6. **TERMINATE:** from any state → stop audio and mic → `IDLE`.
7. Messages are saved to `messages`; the conversation row is created on first utterance and closed on TERMINATE.

**Errors:** mic denied (inline card with instructions + keyboard input fallback), network lost (toast, retry), provider error (toast "Voice service unavailable", state back to IDLE).

## 5. Characters Flow

- **Library (`/characters`):** search, filter chips (ALL / FAVORITES / CUSTOM / DEFAULT), grid of cards with play-sample, favorite star. Selecting cards enters multi-select mode with bottom bar **APPLY TO ALL** and **DELETE**.
- **Create / Edit (`/characters/new`, `/characters/:characterId`):** form fields per PRD FR-03; SAVE validates name (required) and language mix (sums to 100). DUPLICATE creates "Name (copy)". DELETE opens confirm modal.
- **Voice & Emotion (`/characters/:characterId/voice`):** choose voice preset, preview, adjust pitch/speed/stability, emotion intensities, default emotion; SAVE returns to editor.
- **Test character:** short voice sample using the current (unsaved) values.
- Empty state: "No characters yet" with CREATE CHARACTER button.

## 6. Apply to All Flow (`/group`)

1. Entry from library multi-select (characters preselected) or from Home shortcut (all characters selected).
2. Choose order: round-robin / random / custom (drag to reorder).
3. Speak or type one prompt.
4. Each selected character responds **in sequence**, in its own voice; the speaking avatar glows; messages tagged with character name and color.
5. Per-character mute; master mic; **STOP ALL** halts everything.
6. Conversation saved with `mode = 'group'` and rows in `conversation_characters`.

## 7. Skills Flow

- **Skills Hub (`/skills`):** cards for Web Development, Graphic Design, Web Search, Writing, Files with ACTIVATE; RECENT TASKS list (status chips RUNNING / DONE / FAILED, progress bars); voice command bar ("Bolen: ek website banao…").
- A command creates a `skill_tasks` row (Queued → Running → Done/Failed) and routes to the relevant workspace when applicable.
- **Website Builder:** chat/voice panel + file tree + code editor + live preview (mobile/tablet/desktop switch) + progress stepper. Top bar: RUN, DOWNLOAD ZIP, SAVE. On mobile tabs: CHAT / CODE / PREVIEW.
- **Design Studio:** prompt → 4 variations in a grid; REGENERATE, UPSCALE, EDIT, DOWNLOAD, SAVE; side panel with style presets, aspect ratio, history. Loading skeletons while generating.
- **Files:** directory list (left), file table (name/type/size/modified), inspector (preview summary, OPEN IN BUILDER, DELETE), search, NEW FILE, storage quota bar. Empty state: "Koi file nahi mili. Filter clear karke dobara check karein."
- Task completion triggers a notification if `notif_task_complete` is on and not in quiet hours.
- Writing skill: result opens as editable text in a simple panel inside Skills Hub and can be saved as a file in Files.

## 8. Visual Hub Flow (`/visual-hub`)

1. Entry from bottom strip tabs `visual hub` / `gesture`.
2. First visit: camera permission request card.
3. Granted: live camera frame with corner-bracket HUD overlay and hand-skeleton points; badge `GESTURE RECOGNIZING`.
4. Gesture list shows mapping (gesture → action) with edit and enable toggles.
5. Camera on/off toggle; leaving the page stops the camera.
6. Denied: explanation card and "Try again".

## 9. Briefs & Search Flow (`/briefs`)

- Left: globe + topic list (add/remove topics); brief cards (title, source, time).
- Search/voice input → loading → AI summary card with source chips + source cards.
- READ ALOUD speaks the summary in the active character's voice. SAVE TO MEMORY creates a `memories` row (category `fact`).
- No-results state with suggestion chips. Error state with retry.

## 10. Memory, Notes & History Flow (`/memory`)

- Tabs: **MEMORIES**, **NOTES**, **HISTORY**.
- Memories: cards by category, edit/delete, ADD MEMORY, "Learn automatically" toggle, CLEAR ALL MEMORY (confirm modal).
- Notes: pinned notes and idea log; create/edit/delete.
- History: searchable list grouped by date; filters (character, date, task type); open a conversation → transcript, audio replay (when audio stored), Export (`.txt`/`.json`), Delete, Continue (reopens `/live` or `/group` with that conversation).

## 11. Updates Flow (`/updates`)

1. Shows current assistant version and active models.
2. "Check for updates" → loading → list of available updates with changelog, or "SYSTEM UP TO DATE".
3. Toggle **Auto-update models**: only model-version switches that pass a health check apply automatically.
4. Approval queue: each `update_proposals` item has REVIEW, APPROVE, REJECT.
5. APPROVE applies the change; a history entry is added; ROLLBACK is available for applied updates.
6. All other kinds (prompt/config/skill) **always** need approval.

## 12. Settings Flow (`/settings`, `/settings/notifications`)

- Sections: Account, Language, Mic & Speaker (with test), Wake word, Interruption sensitivity, Interface mode, Notifications (→ `/settings/notifications`), Data & Privacy, Connected services, Updates (→ `/updates`), Sign out.
- **Notification Settings:** Daily Morning Brief (time), Skills Task Completion, Wake Word Chime; Quiet Hours (start/end, mute during Live Voice Focus Mode); Alert Volume slider; Character Voice Summary toggle; RESET DEFAULTS and SAVE SETTINGS; toast "All notification channels synced."
- Data & Privacy: export all data (`.json`), delete all data (double-confirm modal).
- Connected services badges: Speech, Voice, AI, Search, Image generation, Camera (CONNECTED / DISCONNECTED based on health check).

## 13. Global States

| State | Behavior |
|-------|----------|
| Loading | Skeleton blocks in HUD style; hologram shows "INITIALIZING" |
| Empty | Icon + one-line message + primary action |
| Error | Toast with retry; inline card for blocking errors |
| Offline | Top banner "OFFLINE"; voice disabled, local data readable |
| Permission denied (mic/camera) | Inline card with how-to-enable steps and fallback |

## 14. Permissions

Owner only for every route except `/login`. No role switching. All API routes require a valid session token.
