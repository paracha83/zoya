# 00_Stitch_UI_Prompts.md (v2: HUD Reference Design)

**Project:** Voice Character Assistant (personal use, web app)
**Maqsad:** Google Stitch mein saari screens **Mobile + Desktop dono** ke liye banwana, phir UI code Zip download karna.
**Design reference:** User ka diya hua screenshot (futuristic HUD assistant). Is ka style har screen par lagu hai.

---

## Kaise Istemaal Karein

1. Stitch mein naya project kholen.
2. **Reference screenshot ko Stitch mein image ke taur par upload/attach karen** (WhatsApp wali HUD image), taake woh style ka reference rahe.
3. Neeche ka **Global Design Brief** har batch ke prompt ke **sab se upar** paste karen.
4. Batch 1 (screens 1-5), phir Batch 2 (6-10), phir Batch 3 (11-15) generate karwayen. Har screen Mobile + Desktop dono mein.
5. Saari screens ban jayen to **UI code Zip** download karke Claude ko dikhayen.

> Prompts English mein hain kyunke Stitch English par behtar kaam karta hai. UI ka text Hinglish/Roman Urdu/English ho sakta hai.

---

## Total Screens (15)

| # | Screen | Batch |
|---|--------|-------|
| 1 | Boot Sequence & Login | 1 |
| 2 | Home: Main HUD Dashboard | 1 |
| 3 | Live Voice Conversation (Focus Mode) | 1 |
| 4 | Characters Library | 1 |
| 5 | Character Editor | 1 |
| 6 | Voice & Emotion Settings | 2 |
| 7 | Group Conversation (Apply to All) | 2 |
| 8 | Skills Hub | 2 |
| 9 | Website Builder Workspace | 2 |
| 10 | Design Studio (Graphics) | 2 |
| 11 | Visual Hub (Camera & Gesture) | 3 |
| 12 | Daily Briefs & Web Search | 3 |
| 13 | Memory, Notes & History | 3 |
| 14 | Updates & Upgrades | 3 |
| 15 | Settings | 3 |

---

## Global Design Brief (Har Batch Ke Saath Paste Karen)

```
Design a futuristic sci-fi HUD voice-assistant web app called "Awaaz Studio" (working name) for a single personal user. Follow the attached reference screenshot closely in style and layout.
Generate EVERY screen in BOTH Mobile (390px wide) and Desktop (1440px wide) versions.

Visual style: dark-only theme. Near-black navy background (#05080F) with a faint grid and subtle scanlines and floating particles. Neon cyan (#22D3EE) is the primary glow color; green (#22C55E) for Skills; red (#EF4444) for Character and the Terminate button; white for Settings. Panels have chamfered (angled-cut) corners, thin glowing 1px borders, and a translucent glass fill. Uppercase small labels in a techy monospace font (JetBrains Mono / Share Tech Mono), headings in Orbitron or Rajdhani. Urdu/Devanagari text uses Noto Nastaliq Urdu / Noto Sans Devanagari.
Signature elements: a holographic wireframe bust of the active character made of glowing cyan particles inside a framed center panel; a status line under it such as "● is thinking" / "● listening" / "● speaking"; a red hexagonal "TERMINATE" button with a mic button beside it; four node tabs MEMORY, SKILLS, CHARACTER, SETTING connected to the center panel by glowing colored lines; a rotating wireframe globe widget; a bottom "VISUAL HUB" strip with "visual hub" and "gesture" tabs and a READY status; a right-side panel with VOICE and NOTES tabs showing a transcript where each line is labeled with the character name.
Top bar links: Feedback, Manage Billing, Support, Explore, plus a "classic" mode toggle and version tag.
The app supports Hindi, Urdu (Roman and Nastaliq) and English; show sample text in Hinglish/Roman Urdu.
Navigation: Desktop = three-column HUD layout (left widgets, center character, right voice/notes) with the four nodes between left and center. Mobile = center character panel on top, the four nodes as a horizontal tab row, and the left/right panels as swipeable tabs and a bottom sheet.
Include empty, loading and error states where relevant. Keep every screen visually consistent.
```

---

## Batch 1: Screens 1 to 5

```
[Paste Global Design Brief here first, and attach the reference screenshot]

Screen 1: BOOT SEQUENCE & LOGIN
Full-screen boot animation look: the holographic particle bust forming in the center, system lines like "INITIALIZING VOICE CORE... OK" in monospace. Below it a chamfered login panel for a single owner: email, password, "Remember this device" toggle, "ACCESS" button, forgot password link. Include error state (ACCESS DENIED) and loading state.

Screen 2: HOME - MAIN HUD DASHBOARD
Exactly follow the reference layout. Left panel: rotating wireframe globe widget titled "YOUR BRIEFS" with a small list of news/brief items. Between left and center: four node buttons MEMORY, SKILLS, CHARACTER, SETTING connected by cyan, green, red and white glowing lines to the center panel. Center panel: framed holographic character bust, status "● is thinking", red hexagonal TERMINATE button and a mic button, plus a "classic" mode toggle above. Right panel: VOICE and NOTES tabs with a transcript labeled by character name. Bottom strip: "VISUAL HUB READY" with "visual hub" and "gesture" tabs. Top bar: Feedback, Manage Billing, Support, Explore.

Screen 3: LIVE VOICE CONVERSATION (FOCUS MODE)
Full-focus version of the center panel: large holographic bust filling the screen with an audio waveform ring around it. States: Idle, Listening, Thinking, Speaking (each with a different glow/animation). Live captions at the bottom, active character name chip, emotion chip (e.g. "CALM"), mic, mute, interrupt, and red TERMINATE buttons, a keyboard-input toggle, and a quick-switch character strip.

Screen 4: CHARACTERS LIBRARY
Grid of chamfered character cards, each with a small holographic avatar, name, one-line personality, voice name and a play-sample button. Search bar, filter chips (ALL, FAVORITES, CUSTOM, DEFAULT), a "CREATE CHARACTER" button, and a multi-select mode with a bottom action bar "APPLY TO ALL" and "DELETE". Include an empty state.

Screen 5: CHARACTER EDITOR
Form to create or modify a character: avatar/hologram style picker, name, short description, personality text area, speaking style notes (tone, pace, formality), language mix (Hindi/Urdu/English), voice selector with preview button, default emotion, sample greeting line, and SAVE, DUPLICATE, DELETE buttons. A "TEST CHARACTER" mini voice panel with a small hologram preview at the bottom (mobile) or right side (desktop).
```

---

## Batch 2: Screens 6 to 10

```
[Paste Global Design Brief here first, and attach the reference screenshot]

Screen 6: VOICE & EMOTION SETTINGS
Per-character voice controls: voice picker list with preview play buttons (original stylized voices, e.g. "Sufi Qawwal Style", "Warm Storyteller", "Calm Narrator"), sliders for pitch, speed and stability, an emotion mixer with chips (HAPPY, SAD, ANGRY, CALM, EXCITED, WHISPER, ROMANTIC, SERIOUS) each with an intensity slider, a default emotion dropdown, and a live preview text box with PLAY. Add a note: "Original voices only, no cloning of real people."

Screen 7: GROUP CONVERSATION (APPLY TO ALL)
Several holographic character busts in a row at the top, the speaking one glowing brighter with a waveform. Conversation feed with each message tagged by character name and color. Controls: "APPLY TO ALL" toggle, order selector (round-robin / random / custom), per-character mute, master mic and "STOP ALL" red button. Character selection side panel (desktop) or bottom sheet (mobile).

Screen 8: SKILLS HUB
Opened from the green SKILLS node. Grid of skill modules: WEB DEVELOPMENT, GRAPHIC DESIGN, WEB SEARCH, WRITING, FILES, each with an icon, status and "ACTIVATE" button. "RECENT TASKS" list with status chips (RUNNING, DONE, FAILED) and progress bars. A voice command bar at the bottom: "Bolen: ek website banao...". Include empty state.

Screen 9: WEBSITE BUILDER WORKSPACE
Split layout: left = voice/chat panel with task instructions, middle = file tree and code editor, right = live preview with a device-size switcher (mobile/tablet/desktop). Top bar: project name, RUN, DOWNLOAD ZIP, SAVE. On mobile use tabs: CHAT, CODE, PREVIEW. Include a task progress stepper.

Screen 10: DESIGN STUDIO (GRAPHICS)
Voice/prompt input at the top, canvas with a grid of 4 generated image variations, toolbar: REGENERATE, UPSCALE, EDIT, DOWNLOAD, SAVE. Side panel for style presets, aspect ratio (1:1, 16:9, 9:16) and image history. Include loading skeleton and empty state.
```

---

## Batch 3: Screens 11 to 15

```
[Paste Global Design Brief here first, and attach the reference screenshot]

Screen 11: VISUAL HUB (CAMERA & GESTURE)
Expanded version of the bottom "VISUAL HUB" strip. Live camera feed frame with HUD overlays (corner brackets, detected hand skeleton points), tabs "VISUAL HUB" and "GESTURE". Gesture list showing recognized gestures and their mapped actions (e.g. open palm = stop, thumbs up = confirm, swipe = switch character) with edit buttons. Camera permission request state, "GESTURE RECOGNIZING" status badge, and a camera on/off toggle.

Screen 12: DAILY BRIEFS & WEB SEARCH
Left: rotating globe with "YOUR BRIEFS" topic list and a few news-style cards (title, source, time). Search/voice input at the top, AI answer summary card with source chips, source cards list, "READ ALOUD" button using the active character's voice, and "SAVE TO MEMORY". Include loading and no-results states.

Screen 13: MEMORY, NOTES & HISTORY
Opened from the MEMORY node. Three tabs: MEMORIES (editable cards for likes, habits, important facts with edit/delete, "ADD MEMORY", toggle "Learn automatically"), NOTES (list of saved notes), HISTORY (searchable past conversations grouped by date with character avatars, open to see transcript, audio replay, export, delete, continue). A "CLEAR ALL MEMORY" danger button with a confirmation modal.

Screen 14: UPDATES & UPGRADES
Current assistant version and AI model, a list of available updates with changelog, toggle "Auto-update models when new versions are available", an approval queue where each proposed improvement has REVIEW, APPROVE and REJECT buttons, a rollback option and an update history timeline. Show "CHECKING FOR UPDATES" loading and "SYSTEM UP TO DATE" states.

Screen 15: SETTINGS
Opened from the white SETTING node. Grouped sections: Account, Language (Hindi / Urdu / English / Hinglish), Microphone and Speaker selection with test button, Wake word on/off, Interruption sensitivity slider, Interface mode (HUD / classic), Notifications, Data and Privacy (export data, delete data), Connected services status (Speech, Voice, AI, Search, Image generation, Camera shown as CONNECTED/DISCONNECTED badges), and Sign out.
```

---

## Stitch Ke Baad

Zip download karke Claude ko dein. Claude saari screens review karega, phir aap Zip ko Google Drive mein upload karenge.
