export type EmotionTag =
  | 'CALM'
  | 'HAPPY'
  | 'SAD'
  | 'ANGRY'
  | 'EXCITED'
  | 'WHISPER'
  | 'ROMANTIC'
  | 'SERIOUS';

export const EMOTION_TAGS: EmotionTag[] = [
  'CALM',
  'HAPPY',
  'SAD',
  'ANGRY',
  'EXCITED',
  'WHISPER',
  'ROMANTIC',
  'SERIOUS',
];

export type AppLanguage = 'hindi' | 'urdu' | 'english' | 'hinglish';
export type InterfaceMode = 'hud' | 'classic';
export type ConversationMode = 'single' | 'group';
export type SkillKey =
  | 'web_development'
  | 'graphic_design'
  | 'web_search'
  | 'writing'
  | 'files';
export type SkillTaskStatus = 'queued' | 'running' | 'done' | 'failed';
export type MemoryCategory = 'like' | 'dislike' | 'habit' | 'fact' | 'other';
export type MemorySource = 'manual' | 'auto' | 'search';
export type NoteKind = 'pinned' | 'idea' | 'note';
export type ProjectKind = 'website' | 'design' | 'writing' | 'files';
export type AspectRatio = '1:1' | '16:9' | '9:16';
export type ModelRole = 'llm' | 'stt' | 'tts' | 'image' | 'search';
export type ProposalKind = 'model' | 'prompt' | 'config' | 'skill';
export type ProposalStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'applied'
  | 'rolled_back';

export interface Profile {
  id: string;
  display_name: string | null;
  role: 'owner';
  created_at: string;
  updated_at: string;
}

export interface UserSettings {
  user_id: string;
  language: AppLanguage;
  mic_device_id: string | null;
  speaker_device_id: string | null;
  wake_word_enabled: boolean;
  wake_word: string | null;
  interruption_sensitivity: number;
  interface_mode: InterfaceMode;
  active_character_id: string | null;
  learn_automatically: boolean;
  auto_update_models: boolean;
  notif_daily_brief: boolean;
  notif_daily_brief_time: string;
  notif_task_complete: boolean;
  notif_wake_chime: boolean;
  quiet_hours_start: string;
  quiet_hours_end: string;
  quiet_mute_live_focus: boolean;
  alert_volume: number;
  character_voice_summary: boolean;
  created_at: string;
  updated_at: string;
}

export interface VoicePreset {
  id: string;
  user_id: string | null;
  name: string;
  description: string | null;
  provider: string | null;
  provider_voice_id: string | null;
  sample_path: string | null;
  is_original: true;
  created_at: string;
}

export interface SpeakingStyle {
  tone: string;
  pace: string;
  formality: string;
}

export interface LanguageMix {
  hindi: number;
  urdu: number;
  english: number;
}

export interface VoiceSettings {
  pitch: number;
  speed: number;
  stability: number;
  emotions: Record<EmotionTag, number>;
}

export interface Character {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  personality_prompt: string | null;
  speaking_style: SpeakingStyle;
  language_mix: LanguageMix;
  voice_id: string | null;
  voice_settings: VoiceSettings;
  default_emotion: EmotionTag;
  greeting: string | null;
  hologram_style: string;
  avatar_path: string | null;
  is_favorite: boolean;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface Conversation {
  id: string;
  user_id: string;
  title: string | null;
  mode: ConversationMode;
  task_type: SkillKey | null;
  summary: string | null;
  started_at: string;
  ended_at: string | null;
  duration_seconds: number | null;
}

export interface ConversationCharacter {
  conversation_id: string;
  character_id: string | null;
  position: number;
  is_muted: boolean;
}

export interface Message {
  id: string;
  conversation_id: string;
  user_id: string;
  sender_type: 'user' | 'character' | 'system';
  character_id: string | null;
  character_name: string | null;
  content: string;
  emotion: EmotionTag | null;
  audio_path: string | null;
  created_at: string;
}

export interface MemoryItem {
  id: string;
  user_id: string;
  category: MemoryCategory;
  content: string;
  source: MemorySource;
  created_at: string;
  updated_at: string;
}

export interface NoteItem {
  id: string;
  user_id: string;
  kind: NoteKind;
  title: string | null;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface BriefTopic {
  id: string;
  user_id: string;
  topic: string;
  is_active: boolean;
  created_at: string;
}

export interface BriefItem {
  id: string;
  user_id: string;
  topic: string | null;
  title: string;
  summary: string | null;
  source_name: string | null;
  source_url: string | null;
  category: string | null;
  brief_time: string | null;
  created_at: string;
}

export interface SearchSource {
  title: string;
  site: string;
  url: string;
  snippet: string;
}

export interface SearchHistoryItem {
  id: string;
  user_id: string;
  query: string;
  answer_summary: string | null;
  sources: SearchSource[];
  created_at: string;
}

export interface SkillDefinition {
  id: string;
  key: SkillKey;
  name: string;
  description: string | null;
  icon: string | null;
}

export interface UserSkill {
  user_id: string;
  skill_id: string;
  is_active: boolean;
}

export interface SkillTask {
  id: string;
  user_id: string;
  skill_key: SkillKey;
  title: string;
  command_text: string | null;
  status: SkillTaskStatus;
  progress: number;
  project_id: string | null;
  result: Record<string, unknown> | null;
  error_message: string | null;
  created_at: string;
  finished_at: string | null;
}

export interface Project {
  id: string;
  user_id: string;
  name: string;
  kind: ProjectKind;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectFile {
  id: string;
  project_id: string;
  user_id: string;
  path: string;
  file_type: string | null;
  size_bytes: number;
  content: string | null;
  storage_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface GeneratedImage {
  id: string;
  user_id: string;
  task_id: string | null;
  prompt: string;
  style_preset: string | null;
  aspect_ratio: AspectRatio;
  storage_path: string | null;
  is_saved: boolean;
  created_at: string;
  // Client preview helper (data URL or SVG pattern for local mock studio)
  preview_url?: string;
}

export interface GestureMapping {
  id: string;
  user_id: string;
  gesture_key: string;
  label: string | null;
  action: string;
  is_enabled: boolean;
}

export interface ModelConfig {
  id: string;
  user_id: string;
  role: ModelRole;
  provider: string;
  model_name: string;
  version: string | null;
  is_active: boolean;
  created_at: string;
}

export interface UpdateProposal {
  id: string;
  user_id: string;
  kind: ProposalKind;
  title: string;
  changelog: string | null;
  payload: Record<string, unknown>;
  previous_payload: Record<string, unknown> | null;
  status: ProposalStatus;
  created_at: string;
  decided_at: string | null;
  applied_at: string | null;
}

export interface UpdateHistoryItem {
  id: string;
  user_id: string;
  proposal_id: string | null;
  version: string | null;
  title: string;
  description: string | null;
  created_at: string;
}
