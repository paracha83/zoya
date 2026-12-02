export type VoiceGender = 'female' | 'male';
export type VoiceLanguage = 'ur-PK' | 'ur-IN' | 'hi-IN' | 'en-IN';

export interface VoicePreferences {
  gender: VoiceGender;
  voiceName: string;
  language: VoiceLanguage;
}

const KEY = 'zoya_voice_preferences';
const DEFAULTS: VoicePreferences = { gender: 'female', voiceName: '', language: 'ur-PK' };

export function getVoicePreferences(): VoicePreferences {
  if (typeof window === 'undefined') return DEFAULTS;
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) || 'null') as Partial<VoicePreferences> | null;
    return {
      gender: saved?.gender === 'male' ? 'male' : 'female',
      voiceName: typeof saved?.voiceName === 'string' ? saved.voiceName : '',
      language: ['ur-PK', 'ur-IN', 'hi-IN', 'en-IN'].includes(saved?.language || '')
        ? saved!.language as VoiceLanguage
        : 'ur-PK',
    };
  } catch {
    return DEFAULTS;
  }
}

export function saveVoicePreferences(patch: Partial<VoicePreferences>): VoicePreferences {
  const next = { ...getVoicePreferences(), ...patch };
  if (typeof window !== 'undefined') window.localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

export function resolveSpeechVoice(voices: SpeechSynthesisVoice[], prefs = getVoicePreferences()): SpeechSynthesisVoice | null {
  if (prefs.voiceName) {
    const exact = voices.find((voice) => voice.name === prefs.voiceName);
    if (exact) return exact;
  }
  const languageVoices = voices.filter((voice) => voice.lang.toLowerCase().startsWith(prefs.language.toLowerCase().slice(0, 2)));
  const urduVoices = voices.filter((voice) => voice.lang.toLowerCase().startsWith('ur'));
  // Many browsers do not ship an Urdu voice. Prefer an installed Hindi voice for Urdu text,
  // then an Indian English voice, rather than silently ending with no selected voice.
  const fallbackVoices = prefs.language.startsWith('ur')
    ? voices.filter((voice) => voice.lang.toLowerCase().startsWith('hi'))
    : voices.filter((voice) => voice.lang.toLowerCase().startsWith('en-in'));
  const candidates = languageVoices.length ? languageVoices : urduVoices.length ? urduVoices : fallbackVoices.length ? fallbackVoices : voices;
  const genderTerms = prefs.gender === 'female'
    ? /female|woman|girl|zira|hazel|susan|heera|uzma|salma|sara|sana|ayesha|sadia/i
    : /male|man|boy|david|mark|guy|james|ryan|asad|hamza|rizwan|ahmed|daniel/i;
  return candidates.find((voice) => genderTerms.test(voice.name)) ?? candidates[0] ?? null;
}
