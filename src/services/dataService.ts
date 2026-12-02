import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  BriefItem,
  BriefTopic,
  Character,
  Conversation,
  EmotionTag,
  GeneratedImage,
  GestureMapping,
  MemoryCategory,
  MemoryItem,
  MemorySource,
  Message,
  ModelConfig,
  NoteItem,
  NoteKind,
  Project,
  ProjectFile,
  SearchHistoryItem,
  SearchSource,
  SkillDefinition,
  SkillKey,
  SkillTask,
  SkillTaskStatus,
  UpdateHistoryItem,
  UpdateProposal,
  UserSettings,
  UserSkill,
  VoicePreset,
} from '../types/db';
import { createSvgDataUrl, DEMO_OWNER_ID, HOLOGRAM_IMAGES, mockStore } from './mockStore';

let userBootstrap: Promise<void> | null = null;

async function ensureUserBootstrap(): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  if (!userBootstrap) {
    userBootstrap = (async () => {
      const { data: authData, error: authError } = await supabase!.auth.getUser();
      const user = authData.user;
      if (authError || !user) return;

      const snapshot = mockStore.getSnapshot();
      const { data: existingCharacters, error: charactersError } = await supabase!
        .from('characters')
        .select('id')
        .limit(1);
      if (charactersError) return;

      if (!existingCharacters || existingCharacters.length === 0) {
        const voiceRows = snapshot.voices.map((voice) => ({
          ...voice,
          id: `${user.id}-${voice.id}`,
          user_id: user.id,
        }));
        const { error: voiceError } = await supabase!
          .from('voices')
          .upsert(voiceRows, { onConflict: 'id', ignoreDuplicates: true });
        if (voiceError) return;

        const characterRows = snapshot.characters.map((character) => ({
          ...character,
          id: `${user.id}-${character.id}`,
          user_id: user.id,
          voice_id: character.voice_id ? `${user.id}-${character.voice_id}` : null,
        }));
        const { error: seedError } = await supabase!
          .from('characters')
          .upsert(characterRows, { onConflict: 'id', ignoreDuplicates: true });
        if (seedError) return;
      }

      const voiceRows = snapshot.voices.map((voice) => ({
        ...voice,
        id: `${user.id}-${voice.id}`,
        user_id: user.id,
      }));
      const { error: builtInVoiceError } = await supabase!
        .from('voices')
        .upsert(voiceRows, { onConflict: 'id', ignoreDuplicates: true });
      if (builtInVoiceError) console.warn('Could not seed built-in voices:', builtInVoiceError);

      // Add built-in subject teachers for existing accounts without replacing user-created characters.
      const teacherRows = snapshot.characters
        .filter((character) => character.id.startsWith('char-teacher-'))
        .map((character) => ({
          ...character,
          id: `${user.id}-${character.id}`,
          user_id: user.id,
          voice_id: character.voice_id ? `${user.id}-${character.voice_id}` : null,
        }));
      const { error: teacherError } = await supabase!
        .from('characters')
        .upsert(teacherRows, { onConflict: 'id', ignoreDuplicates: true });
      if (teacherError) console.warn('Could not seed built-in teachers:', teacherError);

      const { data: settings } = await supabase!
        .from('user_settings')
        .select('user_id')
        .eq('user_id', user.id)
        .maybeSingle();
      if (!settings) {
        const { data: defaults } = await supabase!
          .from('characters')
          .select('id')
          .eq('is_default', true)
          .limit(1)
          .maybeSingle();
        await supabase!
          .from('user_settings')
          .insert({
            ...snapshot.settings,
            user_id: user.id,
            active_character_id: defaults?.id ?? null,
          });
      }
    })().catch((error) => {
      console.warn('Could not initialize the signed-in user workspace:', error);
    }).finally(() => {
      userBootstrap = null;
    });
  }
  await userBootstrap;
}

async function getActiveUserId(): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) return DEMO_OWNER_ID;
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

// ============================================================================
// SETTINGS
// ============================================================================
export async function getUserSettings(): Promise<UserSettings> {
  if (isSupabaseConfigured && supabase) {
    const uid = await getActiveUserId();
    if (uid) {
      const { data, error } = await supabase
        .from('user_settings')
        .select('*')
        .eq('user_id', uid)
        .maybeSingle();
      if (!error && data) return data as UserSettings;
    }
  }
  return mockStore.getSnapshot().settings;
}

export async function updateUserSettings(patch: Partial<UserSettings>): Promise<UserSettings> {
  if (isSupabaseConfigured && supabase) {
    const uid = await getActiveUserId();
    if (uid) {
      const { data, error } = await supabase
        .from('user_settings')
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq('user_id', uid)
        .select()
        .single();
      if (!error && data) return data as UserSettings;
    }
  }
  let updated!: UserSettings;
  mockStore.update((d) => {
    d.settings = { ...d.settings, ...patch, updated_at: mockStore.stamp() };
    updated = d.settings;
  });
  return updated;
}

// ============================================================================
// VOICES & CHARACTERS
// ============================================================================
export async function listVoices(): Promise<VoicePreset[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.from('voices').select('*').order('name');
    if (!error && data && data.length > 0) return data as VoicePreset[];
  }
  return mockStore.getSnapshot().voices;
}

export async function listCharacters(): Promise<Character[]> {
  await ensureUserBootstrap();
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('characters')
      .select('*')
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: true });
    if (!error && data) return data as Character[];
  }
  return mockStore.getSnapshot().characters;
}

export async function getCharacterById(id: string): Promise<Character | null> {
  const all = await listCharacters();
  return all.find((c) => c.id === id) ?? null;
}

export async function saveCharacter(
  input: Omit<Character, 'id' | 'user_id' | 'created_at' | 'updated_at'> & { id?: string }
): Promise<Character> {
  const uid = (await getActiveUserId()) ?? DEMO_OWNER_ID;
  const avatarPath = input.avatar_path ?? HOLOGRAM_IMAGES[input.hologram_style] ?? HOLOGRAM_IMAGES['cyan-bust'];

  if (isSupabaseConfigured && supabase) {
    if (input.id) {
      const { data, error } = await supabase
        .from('characters')
        .update({ ...input, avatar_path: avatarPath, updated_at: new Date().toISOString() })
        .eq('id', input.id)
        .select()
        .single();
      if (!error && data) return data as Character;
    } else {
      const { data, error } = await supabase
        .from('characters')
        .insert({ ...input, user_id: uid, avatar_path: avatarPath })
        .select()
        .single();
      if (!error && data) return data as Character;
    }
  }

  let saved!: Character;
  mockStore.update((d) => {
    const now = mockStore.stamp();
    if (input.id) {
      const idx = d.characters.findIndex((c) => c.id === input.id);
      if (idx >= 0) {
        saved = { ...d.characters[idx], ...input, avatar_path: avatarPath, updated_at: now };
        d.characters[idx] = saved;
        return;
      }
    }
    saved = {
      ...input,
      id: input.id ?? makeId('char'),
      user_id: uid,
      avatar_path: avatarPath,
      created_at: now,
      updated_at: now,
    };
    d.characters.push(saved);
  });
  return saved;
}

export async function duplicateCharacter(id: string): Promise<Character | null> {
  const orig = await getCharacterById(id);
  if (!orig) return null;
  const { id: _id, user_id: _u, created_at: _c, updated_at: _up, ...rest } = orig;
  return saveCharacter({
    ...rest,
    name: `${orig.name} (copy)`,
    is_default: false,
  });
}

export async function deleteCharacters(ids: string[]): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('characters').delete().in('id', ids);
  }
  mockStore.update((d) => {
    d.characters = d.characters.filter((c) => !ids.includes(c.id));
    if (d.settings.active_character_id && ids.includes(d.settings.active_character_id)) {
      d.settings.active_character_id = d.characters[0]?.id ?? null;
    }
  });
}

// ============================================================================
// CONVERSATIONS & MESSAGES
// ============================================================================
export async function listConversations(): Promise<Conversation[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('conversations')
      .select('*')
      .order('started_at', { ascending: false });
    if (!error && data) return data as Conversation[];
  }
  return [...mockStore.getSnapshot().conversations].sort((a, b) =>
    b.started_at.localeCompare(a.started_at)
  );
}

export async function listMessages(conversationId?: string): Promise<Message[]> {
  if (isSupabaseConfigured && supabase) {
    let q = supabase.from('messages').select('*').order('created_at', { ascending: true });
    if (conversationId) q = q.eq('conversation_id', conversationId);
    const { data, error } = await q;
    if (!error && data) return data as Message[];
  }
  const all = mockStore.getSnapshot().messages;
  return conversationId ? all.filter((m) => m.conversation_id === conversationId) : all;
}

export async function startConversation(
  title: string,
  mode: 'single' | 'group' = 'single',
  taskType: SkillKey | null = null
): Promise<Conversation> {
  const uid = (await getActiveUserId()) ?? DEMO_OWNER_ID;
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('conversations')
      .insert({ user_id: uid, title, mode, task_type: taskType })
      .select()
      .single();
    if (!error && data) return data as Conversation;
  }
  let created!: Conversation;
  mockStore.update((d) => {
    created = {
      id: makeId('conv'),
      user_id: uid,
      title,
      mode,
      task_type: taskType,
      summary: null,
      started_at: mockStore.stamp(),
      ended_at: null,
      duration_seconds: 0,
    };
    d.conversations.unshift(created);
  });
  return created;
}

export async function appendMessage(params: {
  conversation_id: string;
  sender_type: 'user' | 'character' | 'system';
  character_id?: string | null;
  character_name?: string | null;
  content: string;
  emotion?: EmotionTag | null;
}): Promise<Message> {
  const uid = (await getActiveUserId()) ?? DEMO_OWNER_ID;
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('messages')
      .insert({
        conversation_id: params.conversation_id,
        user_id: uid,
        sender_type: params.sender_type,
        character_id: params.character_id ?? null,
        character_name: params.character_name ?? null,
        content: params.content,
        emotion: params.emotion ?? null,
      })
      .select()
      .single();
    if (!error && data) return data as Message;
  }
  let created!: Message;
  mockStore.update((d) => {
    created = {
      id: makeId('msg'),
      conversation_id: params.conversation_id,
      user_id: uid,
      sender_type: params.sender_type,
      character_id: params.character_id ?? null,
      character_name: params.character_name ?? null,
      content: params.content,
      emotion: params.emotion ?? null,
      audio_path: null,
      created_at: mockStore.stamp(),
    };
    d.messages.push(created);
  });
  return created;
}

export async function deleteConversation(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('conversations').delete().eq('id', id);
  }
  mockStore.update((d) => {
    d.conversations = d.conversations.filter((c) => c.id !== id);
    d.messages = d.messages.filter((m) => m.conversation_id !== id);
  });
}

// ============================================================================
// MEMORIES & NOTES
// ============================================================================
export async function listMemories(): Promise<MemoryItem[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('memories')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) return data as MemoryItem[];
  }
  return [...mockStore.getSnapshot().memories];
}

export async function addMemory(
  category: MemoryCategory,
  content: string,
  source: MemorySource = 'manual'
): Promise<MemoryItem> {
  const uid = (await getActiveUserId()) ?? DEMO_OWNER_ID;
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('memories')
      .insert({ user_id: uid, category, content, source })
      .select()
      .single();
    if (!error && data) return data as MemoryItem;
  }
  let created!: MemoryItem;
  mockStore.update((d) => {
    const now = mockStore.stamp();
    created = {
      id: makeId('mem'),
      user_id: uid,
      category,
      content,
      source,
      created_at: now,
      updated_at: now,
    };
    d.memories.unshift(created);
  });
  return created;
}

export async function updateMemory(id: string, content: string, category: MemoryCategory): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase
      .from('memories')
      .update({ content, category, updated_at: new Date().toISOString() })
      .eq('id', id);
  }
  mockStore.update((d) => {
    const item = d.memories.find((m) => m.id === id);
    if (item) {
      item.content = content;
      item.category = category;
      item.updated_at = mockStore.stamp();
    }
  });
}

export async function deleteMemory(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('memories').delete().eq('id', id);
  }
  mockStore.update((d) => {
    d.memories = d.memories.filter((m) => m.id !== id);
  });
}

export async function clearAllMemories(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.rpc('clear_all_memory');
  }
  mockStore.update((d) => {
    d.memories = [];
  });
}

export async function listNotes(): Promise<NoteItem[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .order('updated_at', { ascending: false });
    if (!error && data) return data as NoteItem[];
  }
  return [...mockStore.getSnapshot().notes];
}

export async function saveNote(
  content: string,
  title: string | null = null,
  kind: NoteKind = 'note',
  id?: string
): Promise<NoteItem> {
  const uid = (await getActiveUserId()) ?? DEMO_OWNER_ID;
  if (isSupabaseConfigured && supabase) {
    if (id) {
      const { data, error } = await supabase
        .from('notes')
        .update({ content, title, kind, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (!error && data) return data as NoteItem;
    } else {
      const { data, error } = await supabase
        .from('notes')
        .insert({ user_id: uid, content, title, kind })
        .select()
        .single();
      if (!error && data) return data as NoteItem;
    }
  }
  let saved!: NoteItem;
  mockStore.update((d) => {
    const now = mockStore.stamp();
    if (id) {
      const existing = d.notes.find((n) => n.id === id);
      if (existing) {
        existing.content = content;
        existing.title = title;
        existing.kind = kind;
        existing.updated_at = now;
        saved = existing;
        return;
      }
    }
    saved = {
      id: makeId('note'),
      user_id: uid,
      kind,
      title,
      content,
      created_at: now,
      updated_at: now,
    };
    d.notes.unshift(saved);
  });
  return saved;
}

export async function deleteNote(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('notes').delete().eq('id', id);
  }
  mockStore.update((d) => {
    d.notes = d.notes.filter((n) => n.id !== id);
  });
}

// ============================================================================
// BRIEFS & SEARCH
// ============================================================================
export async function listBriefTopics(): Promise<BriefTopic[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.from('brief_topics').select('*').eq('is_active', true).order('created_at', { ascending: true });
    if (!error && data) return data as BriefTopic[];
  }
  return [...mockStore.getSnapshot().briefTopics];
}
export async function addBriefTopic(topic: string): Promise<BriefTopic> {
  const uid = (await getActiveUserId()) ?? DEMO_OWNER_ID;
  const cleanTopic = topic.trim();
  if (isSupabaseConfigured && supabase && uid !== DEMO_OWNER_ID) {
    const { data, error } = await supabase.from('brief_topics').insert({ user_id: uid, topic: cleanTopic, is_active: true }).select().single();
    if (!error && data) return data as BriefTopic;
  }
  let item!: BriefTopic;
  mockStore.update((d) => {
    item = { id: makeId('topic'), user_id: uid, topic: cleanTopic, is_active: true, created_at: mockStore.stamp() };
    d.briefTopics.push(item);
  });
  return item;
}
export async function removeBriefTopic(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('brief_topics').delete().eq('id', id);
    if (!error) return;
  }
  mockStore.update((d) => { d.briefTopics = d.briefTopics.filter((t) => t.id !== id); });
}
export async function listBriefs(): Promise<BriefItem[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.from('briefs').select('*').order('brief_time', { ascending: false, nullsFirst: false }).limit(30);
    if (!error && data) return data as BriefItem[];
  }
  return [...mockStore.getSnapshot().briefs];
}
export async function addBriefItems(items: Array<Omit<BriefItem, 'id' | 'user_id' | 'created_at'>>): Promise<void> {
  const uid = (await getActiveUserId()) ?? DEMO_OWNER_ID;
  if (isSupabaseConfigured && supabase && uid !== DEMO_OWNER_ID) {
    const { error } = await supabase.from('briefs').insert(items.map((item) => ({ ...item, user_id: uid })));
    if (!error) return;
  }
  mockStore.update((d) => {
    const now = mockStore.stamp();
    const mapped = items.map((item) => ({ ...item, id: makeId('brief'), user_id: uid, created_at: now }));
    d.briefs = [...mapped, ...d.briefs];
  });
}
export async function listSearchHistory(): Promise<SearchHistoryItem[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.from('search_history').select('*').order('created_at', { ascending: false }).limit(30);
    if (!error && data) return data as SearchHistoryItem[];
  }
  return [...mockStore.getSnapshot().searchHistory];
}
export async function recordSearchHistory(query: string, answerSummary: string, sources: SearchSource[]): Promise<SearchHistoryItem> {
  const uid = (await getActiveUserId()) ?? DEMO_OWNER_ID;
  if (isSupabaseConfigured && supabase && uid !== DEMO_OWNER_ID) {
    const { data, error } = await supabase.from('search_history').insert({ user_id: uid, query, answer_summary: answerSummary, sources }).select().single();
    if (!error && data) return data as SearchHistoryItem;
  }
  let item!: SearchHistoryItem;
  mockStore.update((d) => {
    item = { id: makeId('search'), user_id: uid, query, answer_summary: answerSummary, sources, created_at: mockStore.stamp() };
    d.searchHistory.unshift(item);
  });
  return item;
}
// SKILLS, PROJECTS, FILES & DESIGN STUDIO
// ============================================================================
export async function listSkills(): Promise<{
  skills: SkillDefinition[];
  userSkills: UserSkill[];
  tasks: SkillTask[];
}> {
  const snap = mockStore.getSnapshot();
  return {
    skills: [...snap.skills],
    userSkills: [...snap.userSkills],
    tasks: [...snap.skillTasks],
  };
}

export async function createSkillTask(
  skillKey: SkillKey,
  title: string,
  commandText: string,
  projectId: string | null = null
): Promise<SkillTask> {
  const uid = (await getActiveUserId()) ?? DEMO_OWNER_ID;
  let task!: SkillTask;
  mockStore.update((d) => {
    task = {
      id: makeId('task'),
      user_id: uid,
      skill_key: skillKey,
      title,
      command_text: commandText,
      status: 'queued',
      progress: 10,
      project_id: projectId,
      result: null,
      error_message: null,
      created_at: mockStore.stamp(),
      finished_at: null,
    };
    d.skillTasks.unshift(task);
  });
  return task;
}

export async function updateSkillTask(
  id: string,
  patch: Partial<Pick<SkillTask, 'status' | 'progress' | 'result' | 'error_message' | 'finished_at'>>
): Promise<void> {
  mockStore.update((d) => {
    const t = d.skillTasks.find((x) => x.id === id);
    if (t) Object.assign(t, patch);
  });
}

export async function listProjects(): Promise<Project[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.from('projects').select('*').order('updated_at', { ascending: false });
    if (error) throw error;
    return (data || []) as Project[];
  }
  return [...mockStore.getSnapshot().projects];
}

export async function ensureFilesProject(): Promise<Project> {
  if (isSupabaseConfigured && supabase) {
    const uid = await getActiveUserId();
    if (!uid) throw new Error('Sign in before using cloud files.');
    const { data: existing, error: lookupError } = await supabase
      .from('projects').select('*').eq('user_id', uid).eq('kind', 'files').eq('name', 'My Files').maybeSingle();
    if (lookupError) throw lookupError;
    if (existing) return existing as Project;
    const { data, error } = await supabase
      .from('projects')
      .insert({ user_id: uid, name: 'My Files', kind: 'files', description: 'Private files uploaded by the account owner.' })
      .select('*').single();
    if (error) throw error;
    return data as Project;
  }
  let project = mockStore.getSnapshot().projects.find((item) => item.kind === 'files');
  if (!project) {
    const now = mockStore.stamp();
    project = { id: makeId('project'), user_id: DEMO_OWNER_ID, name: 'My Files', kind: 'files', description: 'Private files on this device.', created_at: now, updated_at: now };
    mockStore.update((d) => { d.projects.push(project!); });
  }
  return project;
}

export async function listProjectFiles(projectId?: string): Promise<ProjectFile[]> {
  if (isSupabaseConfigured && supabase) {
    let query = supabase.from('project_files').select('*').order('updated_at', { ascending: false });
    if (projectId) query = query.eq('project_id', projectId);
    const { data, error } = await query;
    if (error) throw error;
    return (data || []) as ProjectFile[];
  }
  const files = mockStore.getSnapshot().projectFiles;
  return projectId ? files.filter((f) => f.project_id === projectId) : [...files];
}

export async function saveProjectFile(
  projectId: string,
  path: string,
  content: string
): Promise<ProjectFile> {
  const uid = (await getActiveUserId()) ?? DEMO_OWNER_ID;
  const cleanPath = path.replace(/\\/g, '/').split('/').filter((segment) => segment && segment !== '.' && segment !== '..').join('/').trim();
  if (!cleanPath || cleanPath.length > 240) throw new Error('Enter a valid file path (max 240 characters).');
  const ext = cleanPath.split('.').pop() || 'txt';
  const size = new Blob([content]).size;
  if (size > 512 * 1024) throw new Error('Text files created here must be 512 KB or smaller. Import larger files from your device.');
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.from('project_files').upsert({
      project_id: projectId, user_id: uid, path: cleanPath, file_type: ext, size_bytes: size, content, storage_path: null, updated_at: new Date().toISOString(),
    }, { onConflict: 'project_id,path' }).select('*').single();
    if (error) throw error;
    return data as ProjectFile;
  }
  let saved!: ProjectFile;
  mockStore.update((d) => {
    const now = mockStore.stamp();
    const existing = d.projectFiles.find((f) => f.project_id === projectId && f.path === cleanPath);
    if (existing) {
      existing.content = content; existing.size_bytes = size; existing.file_type = ext; existing.updated_at = now; saved = existing; return;
    }
    saved = { id: makeId('file'), project_id: projectId, user_id: uid, path: cleanPath, file_type: ext, size_bytes: size, content, storage_path: null, created_at: now, updated_at: now };
    d.projectFiles.push(saved);
  });
  return saved;
}

export async function uploadProjectAsset(file: File, projectId: string): Promise<ProjectFile> {
  if (!isSupabaseConfigured || !supabase) throw new Error('Cloud file uploads require a connected Supabase account.');
  if (file.size === 0) throw new Error('The selected file is empty.');
  if (file.size > 25 * 1024 * 1024) throw new Error('Files must be 25 MB or smaller for this upload flow.');
  const uid = await getActiveUserId();
  if (!uid) throw new Error('Sign in before uploading files.');
  const safeName = file.name.replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').slice(0, 180) || 'upload.bin';
  const objectPath = `${uid}/${projectId}/${crypto.randomUUID()}-${safeName}`;
  const { error: uploadError } = await supabase.storage.from('awaaz-assets').upload(objectPath, file, {
    contentType: file.type || 'application/octet-stream', upsert: false,
  });
  if (uploadError) throw uploadError;
  const ext = safeName.includes('.') ? safeName.split('.').pop()!.toLowerCase() : 'bin';
  const textLike = file.type.startsWith('text/') || /\.(txt|md|json|js|jsx|ts|tsx|css|html|csv|xml|ya?ml|log)$/i.test(safeName);
  let content: string | null = null;
  if (textLike && file.size <= 512 * 1024) content = await file.text();
  const { data, error } = await supabase.from('project_files').insert({
    project_id: projectId, user_id: uid, path: safeName, file_type: ext, size_bytes: file.size, content, storage_path: objectPath,
  }).select('*').single();
  if (error) {
    await supabase.storage.from('awaaz-assets').remove([objectPath]);
    throw error;
  }
  return data as ProjectFile;
}

export async function downloadProjectFile(file: ProjectFile): Promise<Blob> {
  if (file.storage_path && supabase) {
    const { data, error } = await supabase.storage.from('awaaz-assets').download(file.storage_path);
    if (error) throw error;
    return data;
  }
  return new Blob([file.content ?? ''], { type: 'text/plain;charset=utf-8' });
}

export async function deleteProjectFile(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { data: file, error: lookupError } = await supabase.from('project_files').select('storage_path').eq('id', id).maybeSingle();
    if (lookupError) throw lookupError;
    if (file?.storage_path) {
      const { error } = await supabase.storage.from('awaaz-assets').remove([file.storage_path]);
      if (error) throw error;
    }
    const { error } = await supabase.from('project_files').delete().eq('id', id);
    if (error) throw error;
    return;
  }
  mockStore.update((d) => { d.projectFiles = d.projectFiles.filter((f) => f.id !== id); });
}

export async function listGeneratedImages(): Promise<GeneratedImage[]> {
  return [...mockStore.getSnapshot().generatedImages];
}

export async function saveGeneratedImages(
  items: Array<{
    prompt: string;
    style_preset: string;
    aspect_ratio: '1:1' | '16:9' | '9:16';
    preview_url: string;
    is_saved?: boolean;
  }>
): Promise<GeneratedImage[]> {
  const uid = (await getActiveUserId()) ?? DEMO_OWNER_ID;
  let created: GeneratedImage[] = [];
  mockStore.update((d) => {
    const now = mockStore.stamp();
    created = items.map((item) => ({
      id: makeId('img'),
      user_id: uid,
      task_id: null,
      prompt: item.prompt,
      style_preset: item.style_preset,
      aspect_ratio: item.aspect_ratio,
      storage_path: null,
      is_saved: Boolean(item.is_saved),
      created_at: now,
      preview_url: item.preview_url || createSvgDataUrl(item.prompt, '#22D3EE', item.style_preset),
    }));
    d.generatedImages = [...created, ...d.generatedImages];
  });
  return created;
}

export async function toggleSavedImage(id: string): Promise<void> {
  mockStore.update((d) => {
    const img = d.generatedImages.find((i) => i.id === id);
    if (img) img.is_saved = !img.is_saved;
  });
}

// ============================================================================
// GESTURES, MODELS & UPDATES
// ============================================================================
export async function listGestures(): Promise<GestureMapping[]> {
  return [...mockStore.getSnapshot().gestures];
}

export async function updateGesture(
  id: string,
  patch: Partial<Pick<GestureMapping, 'action' | 'is_enabled' | 'label'>>
): Promise<void> {
  mockStore.update((d) => {
    const g = d.gestures.find((x) => x.id === id);
    if (g) Object.assign(g, patch);
  });
}

export async function listUpdates(): Promise<{
  models: ModelConfig[];
  proposals: UpdateProposal[];
  history: UpdateHistoryItem[];
}> {
  const snap = mockStore.getSnapshot();
  return {
    models: [...snap.modelConfigs],
    proposals: [...snap.updateProposals],
    history: [...snap.updateHistory],
  };
}

export async function decideUpdateProposal(
  id: string,
  decision: 'approve' | 'reject' | 'rollback'
): Promise<void> {
  mockStore.update((d) => {
    const now = mockStore.stamp();
    const p = d.updateProposals.find((x) => x.id === id);
    if (!p) return;
    if (decision === 'reject') {
      p.status = 'rejected';
      p.decided_at = now;
      return;
    }
    if (decision === 'approve') {
      p.status = 'applied';
      p.decided_at = now;
      p.applied_at = now;
      if (p.kind === 'model' && typeof p.payload.model_name === 'string') {
        const mc = d.modelConfigs.find((m) => m.role === (p.payload.role ?? 'llm'));
        if (mc) {
          mc.model_name = String(p.payload.model_name);
          if (typeof p.payload.version === 'string') mc.version = p.payload.version;
        }
      }
      d.updateHistory.unshift({
        id: makeId('uh'),
        user_id: d.settings.user_id,
        proposal_id: p.id,
        version: typeof p.payload.version === 'string' ? p.payload.version : 'v2.4.2',
        title: p.title,
        description: p.changelog,
        created_at: now,
      });
      return;
    }
    if (decision === 'rollback') {
      p.status = 'rolled_back';
      if (p.kind === 'model' && p.previous_payload && typeof p.previous_payload.model_name === 'string') {
        const mc = d.modelConfigs.find((m) => m.role === (p.previous_payload?.role ?? 'llm'));
        if (mc) {
          mc.model_name = String(p.previous_payload.model_name);
          if (typeof p.previous_payload.version === 'string') mc.version = p.previous_payload.version;
        }
      }
      d.updateHistory.unshift({
        id: makeId('uh'),
        user_id: d.settings.user_id,
        proposal_id: p.id,
        version: 'rollback',
        title: `Rolled back: ${p.title}`,
        description: 'Restored previous verified configuration snapshot.',
        created_at: now,
      });
    }
  });
}

export async function exportAllOwnerData(): Promise<string> {
  if (!isSupabaseConfigured || !supabase) {
    return JSON.stringify(mockStore.getSnapshot(), null, 2);
  }
  const uid = await getActiveUserId();
  if (!uid) throw new Error('Sign in before exporting your cloud data.');
  const tables = [
    'profiles', 'user_settings', 'voices', 'characters', 'conversations',
    'conversation_characters', 'messages', 'memories', 'notes', 'brief_topics',
    'briefs', 'search_history', 'user_skills', 'skill_tasks', 'projects',
    'project_files', 'generated_images', 'gestures', 'model_configs',
    'update_proposals', 'update_history',
  ] as const;
  const entries = await Promise.all(tables.map(async (table) => {
    const { data, error } = await supabase!.from(table).select('*');
    if (error) throw new Error('Could not export ' + table + ': ' + error.message);
    return [table, data || []] as const;
  }));
  return JSON.stringify({
    format: 'awaaz-studio-owner-export',
    version: 1,
    exported_at: new Date().toISOString(),
    user_id: uid,
    data: Object.fromEntries(entries),
    note: 'Cloud file binary objects remain in the private awaaz-assets bucket; project_files includes their storage paths. Download those files individually from File Explorer for a complete binary backup.',
  }, null, 2);
}

export function resetAllOwnerData(): void {
  mockStore.resetAll();
}
