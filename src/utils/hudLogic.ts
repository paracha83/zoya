import {
  EMOTION_TAGS,
  type Character,
  type EmotionTag,
  type LanguageMix,
  type ProjectFile,
  type UserSettings,
} from '../types/db';
import type { VoiceState } from '../types/ai';

export type GroupOrderMode = 'round-robin' | 'random' | 'custom';

/**
 * Validate that a character's Hindi / Urdu / English language mix sums to 100.
 */
export function validateLanguageMix(mix: LanguageMix): {
  valid: boolean;
  total: number;
  error: string | null;
} {
  const hindi = Number(mix.hindi) || 0;
  const urdu = Number(mix.urdu) || 0;
  const english = Number(mix.english) || 0;
  if (hindi < 0 || urdu < 0 || english < 0) {
    return { valid: false, total: hindi + urdu + english, error: 'Percentages cannot be negative.' };
  }
  const total = Math.round(hindi + urdu + english);
  if (total !== 100) {
    return {
      valid: false,
      total,
      error: `Language mix must sum to 100% (currently ${total}%).`,
    };
  }
  return { valid: true, total: 100, error: null };
}

/**
 * Parse an optional `[EMOTION:TAG]` prefix from an AI reply and return clean text + EmotionTag.
 */
export function parseEmotionTaggedReply(
  rawText: string,
  fallback: EmotionTag = 'CALM'
): { text: string; emotion: EmotionTag } {
  const match = rawText.match(/^\s*\[EMOTION:([A-Z]+)\]\s*/i);
  if (!match) {
    return { text: rawText.trim(), emotion: fallback };
  }
  const candidate = match[1].toUpperCase() as EmotionTag;
  const emotion = EMOTION_TAGS.includes(candidate) ? candidate : fallback;
  const text = rawText.slice(match[0].length).trim();
  return { text, emotion };
}

/**
 * Pure voice session state machine reducer.
 */
export type VoiceEvent =
  | { type: 'START_LISTENING' }
  | { type: 'FINISH_LISTENING' }
  | { type: 'START_SPEAKING' }
  | { type: 'FINISH_SPEAKING' }
  | { type: 'BARGE_IN' }
  | { type: 'TERMINATE' }
  | { type: 'ERROR' };

export function transitionVoiceState(current: VoiceState, event: VoiceEvent): VoiceState {
  switch (event.type) {
    case 'TERMINATE':
    case 'ERROR':
      return 'IDLE';
    case 'BARGE_IN':
      return current === 'SPEAKING' || current === 'THINKING' ? 'LISTENING' : current;
    case 'START_LISTENING':
      return 'LISTENING';
    case 'FINISH_LISTENING':
      return current === 'LISTENING' ? 'THINKING' : current;
    case 'START_SPEAKING':
      return current === 'THINKING' || current === 'IDLE' ? 'SPEAKING' : current;
    case 'FINISH_SPEAKING':
      return current === 'SPEAKING' ? 'IDLE' : current;
    default:
      return current;
  }
}

/**
 * Order characters for Group Conversation (Apply to All), filtering muted speakers if requested.
 */
export function orderGroupCharacters(
  characters: Character[],
  mode: GroupOrderMode,
  mutedIds: string[] = [],
  roundIndex = 0,
  rng: () => number = Math.random
): Character[] {
  const active = characters.filter((c) => !mutedIds.includes(c.id));
  if (active.length <= 1) return active;

  if (mode === 'custom') {
    return [...active];
  }

  if (mode === 'round-robin') {
    const shift = ((roundIndex % active.length) + active.length) % active.length;
    return [...active.slice(shift), ...active.slice(0, shift)];
  }

  // deterministic-friendly Fisher-Yates using injected rng
  const copy = [...active];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Check whether current HH:MM time falls within Quiet Hours (supports overnight windows like 23:00 -> 07:00).
 */
export function isWithinQuietHours(
  nowHHMM: string,
  startHHMM: string,
  endHHMM: string
): boolean {
  const toMins = (t: string) => {
    const [h, m] = t.split(':').map((n) => parseInt(n, 10) || 0);
    return h * 60 + m;
  };
  const now = toMins(nowHHMM);
  const start = toMins(startHHMM);
  const end = toMins(endHHMM);

  if (start === end) return false;
  if (start < end) {
    return now >= start && now < end;
  }
  // Overnight wrap (e.g. 23:00 to 07:00)
  return now >= start || now < end;
}

export function shouldPlayNotificationChime(
  settings: Pick<
    UserSettings,
    'quiet_hours_start' | 'quiet_hours_end' | 'quiet_mute_live_focus' | 'alert_volume'
  >,
  inLiveFocus: boolean,
  nowHHMM: string
): boolean {
  if (settings.alert_volume <= 0) return false;
  if (inLiveFocus && settings.quiet_mute_live_focus) return false;
  if (isWithinQuietHours(nowHHMM, settings.quiet_hours_start, settings.quiet_hours_end)) {
    return false;
  }
  return true;
}

/**
 * Extract unique directory paths from project files (for File Explorer & Website Builder).
 */
export function extractDirectories(files: Pick<ProjectFile, 'path'>[]): string[] {
  const dirs = new Set<string>(['/']);
  for (const file of files) {
    const normalized = file.path.replace(/^\/+/, '');
    const parts = normalized.split('/');
    let acc = '';
    for (let i = 0; i < parts.length - 1; i++) {
      acc = acc ? `${acc}/${parts[i]}` : parts[i];
      dirs.add(`/${acc}`);
    }
  }
  return Array.from(dirs).sort((a, b) => a.localeCompare(b));
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
