# 05_Backend_Schema.md — Backend Schema (Supabase / PostgreSQL)

> **Planning document only.** It does not create a database. AI Studio writes Supabase-ready code that matches these exact names; ChatGPT later creates the Supabase project and applies this schema. Table and column names must match the frontend code exactly. If the final code and this file differ, ChatGPT reports the conflict first and fixes the code directly on `main`.

**Conventions:** `snake_case`; primary keys `id uuid default gen_random_uuid()`; every user-owned table has `user_id uuid not null references auth.users(id) on delete cascade`; timestamps are `timestamptz default now()`; `updated_at` maintained by trigger `set_updated_at()`.

---

## 1. Roles & Auth

- Single role: `owner` (stored in `profiles.role`). The owner is also the admin.
- **Auth settings:** email + password; **sign-ups disabled**; owner account created manually in Supabase Auth; password reset by email enabled.
- No service-role key in the frontend or repo.

## 2. Tables

### 2.1 `profiles`
| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | PK, references auth.users(id) on delete cascade |
| display_name | text | |
| role | text | not null, default `'owner'`, check (role = 'owner') |
| created_at | timestamptz | default now() |
| updated_at | timestamptz | default now() |

### 2.2 `user_settings`
| Column | Type | Constraints / Default |
|--------|------|-----------------------|
| user_id | uuid | PK, FK auth.users |
| language | text | default `'hinglish'`, check in (`hindi`,`urdu`,`english`,`hinglish`) |
| mic_device_id | text | |
| speaker_device_id | text | |
| wake_word_enabled | boolean | default false |
| wake_word | text | |
| interruption_sensitivity | integer | default 50, check 0..100 |
| interface_mode | text | default `'hud'`, check in (`hud`,`classic`) |
| active_character_id | uuid | FK characters(id) on delete set null |
| learn_automatically | boolean | default true |
| auto_update_models | boolean | default false |
| notif_daily_brief | boolean | default true |
| notif_daily_brief_time | time | default `'08:30'` |
| notif_task_complete | boolean | default true |
| notif_wake_chime | boolean | default true |
| quiet_hours_start | time | default `'23:00'` |
| quiet_hours_end | time | default `'07:00'` |
| quiet_mute_live_focus | boolean | default true |
| alert_volume | integer | default 75, check 0..100 |
| character_voice_summary | boolean | default true |
| created_at / updated_at | timestamptz | |

### 2.3 `voices`
| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | PK |
| user_id | uuid | nullable (`null` = built-in preset), FK auth.users |
| name | text | not null (never a real person's name) |
| description | text | |
| provider | text | |
| provider_voice_id | text | |
| sample_path | text | storage path of preview audio |
| is_original | boolean | not null default true, **check (is_original = true)** |
| created_at | timestamptz | |

### 2.4 `characters`
| Column | Type | Constraints / Notes |
|--------|------|---------------------|
| id | uuid | PK |
| user_id | uuid | not null, FK |
| name | text | not null |
| description | text | |
| personality_prompt | text | |
| speaking_style | jsonb | `{ "tone": "", "pace": "", "formality": "" }` |
| language_mix | jsonb | `{ "hindi": 0, "urdu": 0, "english": 0 }`, values sum to 100 (validated in app) |
| voice_id | uuid | FK voices(id) on delete set null |
| voice_settings | jsonb | `{ "pitch": 0, "speed": 1, "stability": 0.7, "emotions": { "HAPPY": 0, "SAD": 0, "ANGRY": 0, "CALM": 0, "EXCITED": 0, "WHISPER": 0, "ROMANTIC": 0, "SERIOUS": 0 } }` (emotion values 0..100) |
| default_emotion | text | default `'CALM'`, check in (`CALM`,`HAPPY`,`SAD`,`ANGRY`,`EXCITED`,`WHISPER`,`ROMANTIC`,`SERIOUS`) |
| greeting | text | |
| hologram_style | text | default `'cyan-bust'` |
| avatar_path | text | storage path in `character-avatars` |
| is_favorite | boolean | default false |
| is_default | boolean | default false |
| created_at / updated_at | timestamptz | |

### 2.5 `conversations`
| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | PK |
| user_id | uuid | not null, FK |
| title | text | |
| mode | text | not null default `'single'`, check in (`single`,`group`) |
| task_type | text | nullable (e.g., `web_development`, `graphic_design`, `web_search`, `writing`, `files`) |
| summary | text | |
| started_at | timestamptz | default now() |
| ended_at | timestamptz | |
| duration_seconds | integer | |

### 2.6 `conversation_characters`
| Column | Type | Constraints |
|--------|------|-------------|
| conversation_id | uuid | FK conversations(id) on delete cascade |
| character_id | uuid | FK characters(id) on delete set null |
| position | integer | speaking order |
| is_muted | boolean | default false |
| PK | | (conversation_id, position) |

### 2.7 `messages`
| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | PK |
| conversation_id | uuid | not null, FK cascade |
| user_id | uuid | not null, FK |
| sender_type | text | not null, check in (`user`,`character`,`system`) |
| character_id | uuid | FK characters(id) on delete set null |
| character_name | text | name snapshot |
| content | text | not null |
| emotion | text | nullable, same allowed values as `characters.default_emotion` |
| audio_path | text | storage path in `conversation-audio` (nullable) |
| created_at | timestamptz | default now() |

### 2.8 `memories`
| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | PK |
| user_id | uuid | not null |
| category | text | not null, check in (`like`,`dislike`,`habit`,`fact`,`other`) |
| content | text | not null |
| source | text | not null default `'manual'`, check in (`manual`,`auto`,`search`) |
| created_at / updated_at | timestamptz | |

### 2.9 `notes`
| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | PK |
| user_id | uuid | not null |
| kind | text | not null default `'note'`, check in (`pinned`,`idea`,`note`) |
| title | text | |
| content | text | not null |
| created_at / updated_at | timestamptz | |

### 2.10 `brief_topics`
| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | PK |
| user_id | uuid | not null |
| topic | text | not null |
| is_active | boolean | default true |
| created_at | timestamptz | |
| unique | | (user_id, topic) |

### 2.11 `briefs`
| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | PK |
| user_id | uuid | not null |
| topic | text | |
| title | text | not null |
| summary | text | |
| source_name | text | |
| source_url | text | |
| category | text | e.g., `tech`, `weather`, `reminder` |
| brief_time | timestamptz | |
| created_at | timestamptz | |

### 2.12 `search_history`
| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | PK |
| user_id | uuid | not null |
| query | text | not null |
| answer_summary | text | |
| sources | jsonb | `[{ "title": "", "site": "", "url": "", "snippet": "" }]` |
| created_at | timestamptz | |

### 2.13 `skills` (global catalog, read-only for the owner)
| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | PK |
| key | text | unique, check in (`web_development`,`graphic_design`,`web_search`,`writing`,`files`) |
| name | text | not null |
| description | text | |
| icon | text | Material Symbols name |

### 2.14 `user_skills`
| Column | Type | Constraints |
|--------|------|-------------|
| user_id | uuid | FK |
| skill_id | uuid | FK skills(id) |
| is_active | boolean | default true |
| PK | | (user_id, skill_id) |

### 2.15 `skill_tasks`
| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | PK |
| user_id | uuid | not null |
| skill_key | text | not null, FK-like check against `skills.key` values |
| title | text | not null |
| command_text | text | |
| status | text | not null default `'queued'`, check in (`queued`,`running`,`done`,`failed`) |
| progress | integer | default 0, check 0..100 |
| project_id | uuid | FK projects(id) on delete set null |
| result | jsonb | |
| error_message | text | |
| created_at | timestamptz | |
| finished_at | timestamptz | |

### 2.16 `projects`
| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | PK |
| user_id | uuid | not null |
| name | text | not null |
| kind | text | not null, check in (`website`,`design`,`writing`,`files`) |
| description | text | |
| created_at / updated_at | timestamptz | |

### 2.17 `project_files`
| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | PK |
| project_id | uuid | not null, FK projects cascade |
| user_id | uuid | not null |
| path | text | not null (e.g., `src/index.html`; folders are derived from path) |
| file_type | text | e.g., `html`, `js`, `json`, `css`, `md` |
| size_bytes | integer | default 0 |
| content | text | text files stored inline |
| storage_path | text | for binary files (bucket `project-exports`) |
| created_at / updated_at | timestamptz | |
| unique | | (project_id, path) |

### 2.18 `generated_images`
| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | PK |
| user_id | uuid | not null |
| task_id | uuid | FK skill_tasks(id) on delete set null |
| prompt | text | not null |
| style_preset | text | |
| aspect_ratio | text | check in (`1:1`,`16:9`,`9:16`) |
| storage_path | text | bucket `generated-images` |
| is_saved | boolean | default false |
| created_at | timestamptz | |

### 2.19 `gestures`
| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | PK |
| user_id | uuid | not null |
| gesture_key | text | not null (`open_palm`,`thumbs_up`,`swipe_left`,`swipe_right`, …) |
| label | text | |
| action | text | not null (e.g., `pause_audio`, `confirm`, `next_character`, `previous_character`) |
| is_enabled | boolean | default true |
| unique | | (user_id, gesture_key) |

### 2.20 `model_configs`
| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | PK |
| user_id | uuid | not null |
| role | text | not null, check in (`llm`,`stt`,`tts`,`image`,`search`) |
| provider | text | not null |
| model_name | text | not null |
| version | text | |
| is_active | boolean | default true |
| created_at | timestamptz | |
| unique | | (user_id, role) where is_active |

### 2.21 `update_proposals`
| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | PK |
| user_id | uuid | not null |
| kind | text | not null, check in (`model`,`prompt`,`config`,`skill`) |
| title | text | not null |
| changelog | text | |
| payload | jsonb | the change to apply |
| previous_payload | jsonb | snapshot for rollback |
| status | text | not null default `'pending'`, check in (`pending`,`approved`,`rejected`,`applied`,`rolled_back`) |
| created_at | timestamptz | |
| decided_at | timestamptz | |
| applied_at | timestamptz | |

### 2.22 `update_history`
| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | PK |
| user_id | uuid | not null |
| proposal_id | uuid | FK update_proposals(id) on delete set null |
| version | text | |
| title | text | not null |
| description | text | |
| created_at | timestamptz | |

## 3. Relationships (summary)

`auth.users 1—1 profiles`, `1—1 user_settings`; `users 1—N` characters, conversations, memories, notes, brief_topics, briefs, search_history, projects, skill_tasks, generated_images, gestures, model_configs, update_proposals, update_history; `voices 1—N characters`; `conversations 1—N messages`; `conversations N—N characters` via `conversation_characters`; `projects 1—N project_files`; `skills N—N users` via `user_skills`; `skill_tasks N—1 projects`; `update_proposals 1—N update_history`.

## 4. Indexes

- `characters(user_id, is_favorite)`, `characters(user_id, name)`
- `messages(conversation_id, created_at)`, `messages(user_id, created_at desc)`
- `conversations(user_id, started_at desc)`
- full-text GIN index on `messages.content` (search in History)
- `memories(user_id, category)`, `notes(user_id, kind)`
- `briefs(user_id, brief_time desc)`
- `skill_tasks(user_id, status, created_at desc)`
- `project_files(project_id, path)`
- `generated_images(user_id, created_at desc)`
- `update_proposals(user_id, status)`

## 5. Row Level Security (RLS)

**Enable RLS on every table above.**

| Table(s) | Policy |
|----------|--------|
| profiles | select/update where `id = auth.uid()`; insert only by trigger |
| user_settings, characters, conversations, messages, memories, notes, brief_topics, briefs, search_history, user_skills, skill_tasks, projects, project_files, generated_images, gestures, model_configs, update_proposals, update_history | select/insert/update/delete where `user_id = auth.uid()` (with-check the same) |
| conversation_characters | all operations where the parent conversation's `user_id = auth.uid()` |
| voices | select where `user_id is null or user_id = auth.uid()`; insert/update/delete only where `user_id = auth.uid()` (built-ins are read-only) |
| skills | select for authenticated; no insert/update/delete |

No anonymous access to any table.

## 6. Storage

Private buckets, all objects stored under `{auth.uid()}/...`:

| Bucket | Content | Max size |
|--------|---------|----------|
| `character-avatars` | uploaded avatar images | 5 MB |
| `generated-images` | Design Studio results | 15 MB |
| `project-exports` | website Zips, binary project files | 50 MB |
| `conversation-audio` | optional stored audio for replay | 25 MB |

Policy for each bucket: select/insert/update/delete only where `(storage.foldername(name))[1] = auth.uid()::text`. Access through signed URLs only.

## 7. Functions & Triggers

| Name | Purpose |
|------|---------|
| `set_updated_at()` | Trigger on tables with `updated_at` |
| `handle_new_user()` | After insert on `auth.users`: create `profiles` row (role `owner`) and `user_settings` row, then call `seed_user_defaults` |
| `seed_user_defaults(p_user_id uuid)` | Insert `user_skills` for all skills, default `gestures` (open_palm → pause_audio, thumbs_up → confirm, swipe_left/right → previous/next character), default `brief_topics`, default `model_configs` (placeholders until providers are decided), and one starter character |
| `get_storage_usage_bytes()` | Returns `sum(project_files.size_bytes)` for `auth.uid()` (used by the Files storage quota bar; quota value 5 GB is a display setting) |
| `apply_update_proposal(p_id uuid)` | Owner-only: applies an approved proposal, writes `update_history`, sets `applied_at` |
| `rollback_update_proposal(p_id uuid)` | Restores `previous_payload`, sets status `rolled_back` |
| `clear_all_memory()` | Deletes the caller's `memories` rows |
| `export_user_data()` | Returns the caller's data as JSON for the Settings export |

## 8. Seed Data

- `skills`: five rows (`web_development`, `graphic_design`, `web_search`, `writing`, `files`) with names "Web Development", "Graphic Design", "Web Search", "Writing", "Files" and Material icon names.
- Built-in `voices` (`user_id = null`): "Sufi Qawwal Style", "Warm Storyteller", "Calm Narrator" (plus any others later). All `is_original = true`; none named after a real person.

## 9. Realtime

Enable Realtime on `skill_tasks` (progress updates) and `update_proposals` (queue changes). Other tables use normal queries.

## 10. Required Backend Operations (summary for the data layer)

CRUD on characters/voices selection; start/end conversation and append messages; list/search history; CRUD memories and notes; manage brief topics and briefs; save search history; create/update skill tasks; CRUD projects and project files; save and list generated images; read/update gestures and settings; read/approve/reject/apply/rollback update proposals; storage usage; export and delete all data.
