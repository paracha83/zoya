import { create } from 'zustand';
import { getAiProvider } from '../services/ai';
import {
  appendMessage,
  getCharacterById,
  getUserSettings,
  listCharacters,
  listMessages,
  listConversations,
  listMemories,
  addMemory,
  startConversation,
  updateUserSettings,
} from '../services/dataService';
import type { VoiceState } from '../types/ai';
import type { Character, EmotionTag, Message } from '../types/db';
import { transitionVoiceState } from '../utils/hudLogic';
import { useToastStore } from './toastStore';
import { useUiModeStore } from './uiMode';
import { getVoicePreferences, resolveSpeechVoice } from '../services/voicePreferences';

interface VoiceSessionStore {
  voiceState: VoiceState;
  activeCharacter: Character | null;
  activeEmotion: EmotionTag;
  conversationId: string | null;
  messages: Message[];
  liveCaption: string;
  audioLevel: number;
  isMuted: boolean;
  micPermissionError: string | null;
  lastThinkingSummary: string | null;

  hydrate: () => Promise<void>;
  selectCharacter: (characterId: string) => Promise<void>;
  cycleCharacter: (direction: 1 | -1) => Promise<void>;
  toggleMute: () => void;
  startListening: () => void;
  stopListening: () => void;
  sendUtterance: (text: string) => Promise<void>;
  speakText: (text: string, character?: Character | null, emotion?: EmotionTag) => void;
  interrupt: () => void;
  terminate: () => void;
  setAudioLevel: (level: number) => void;
  setLiveCaption: (caption: string) => void;
  setMicPermissionError: (err: string | null) => void;
  loadConversation: (conversationId: string) => Promise<void>;
}

let activeRecognition: { stop: () => void } | null = null;
let activeAbort = false;
let submitRecognizedSpeech = false;
let activeSpeechAudio: HTMLAudioElement | null = null;
let activeSpeechUrl: string | null = null;

function speakWithSystemVoice(text: string, target: Character | null | undefined, emotion?: EmotionTag) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const utter = new SpeechSynthesisUtterance(text);
    const voicePrefs = getVoicePreferences();
    const availableVoices = window.speechSynthesis.getVoices();
    const selectedVoice = resolveSpeechVoice(availableVoices, voicePrefs);
    if (selectedVoice) utter.voice = selectedVoice;
    utter.lang = voicePrefs.language;
    utter.pitch = target?.voice_settings.pitch ?? (voicePrefs.gender === 'female' ? 1.08 : 0.92);
    utter.rate = target?.voice_settings.speed ?? 1.0;
    if (emotion === 'EXCITED' || emotion === 'HAPPY') utter.rate = Math.min(1.3, utter.rate * 1.08);
    else if (emotion === 'CALM' || emotion === 'WHISPER') utter.rate = Math.max(0.75, utter.rate * 0.94);
    utter.onend = () => {
      if (get().voiceState === 'SPEAKING') set({ voiceState: 'IDLE', audioLevel: 0 });
    };
    utter.onerror = () => {
      if (get().voiceState === 'SPEAKING') set({ voiceState: 'IDLE', audioLevel: 0 });
    };
    window.speechSynthesis.speak(utter);
  } catch {
    // Keep the HUD responsive when no local speech engine is available.
  }
}

export const useVoiceSessionStore = create<VoiceSessionStore>((set, get) => ({
  voiceState: 'IDLE',
  activeCharacter: null,
  activeEmotion: 'CALM',
  conversationId: null,
  messages: [],
  liveCaption: '',
  audioLevel: 0,
  isMuted: false,
  micPermissionError: null,
  lastThinkingSummary: null,

  hydrate: async () => {
    const [settings, chars, conversations] = await Promise.all([
      getUserSettings(),
      listCharacters(),
      listConversations(),
    ]);
    const selected =
      chars.find((c) => c.id === settings.active_character_id) ?? chars[0] ?? null;
    const convId = get().conversationId ?? conversations[0]?.id ?? null;
    const msgs = await listMessages(convId ?? undefined);
    set({
      activeCharacter: selected,
      activeEmotion: selected?.default_emotion ?? 'CALM',
      conversationId: convId,
      messages: msgs,
    });
  },

  selectCharacter: async (characterId: string) => {
    const char = await getCharacterById(characterId);
    if (!char) return;
    set({
      activeCharacter: char,
      activeEmotion: char.default_emotion,
    });
    await updateUserSettings({ active_character_id: char.id });
    useToastStore.getState().push(`Active character switched to ${char.name}`, 'info');
  },

  cycleCharacter: async (direction: 1 | -1) => {
    const chars = await listCharacters();
    if (chars.length === 0) return;
    const cur = get().activeCharacter;
    const idx = cur ? chars.findIndex((c) => c.id === cur.id) : 0;
    const nextIdx = (idx + direction + chars.length) % chars.length;
    await get().selectCharacter(chars[nextIdx].id);
  },

  toggleMute: () => {
    const next = !get().isMuted;
    if (next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    set({ isMuted: next });
  },

  setAudioLevel: (audioLevel) => set({ audioLevel }),
  setLiveCaption: (liveCaption) => set({ liveCaption }),
  setMicPermissionError: (micPermissionError) => set({ micPermissionError }),

  loadConversation: async (conversationId: string) => {
    const msgs = await listMessages(conversationId);
    set({ conversationId, messages: msgs });
  },

  speakText: (text, character, emotion) => {
    if (get().isMuted) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      if (activeSpeechAudio) {
        activeSpeechAudio.pause();
        activeSpeechAudio = null;
      }
      if (activeSpeechUrl) {
        URL.revokeObjectURL(activeSpeechUrl);
        activeSpeechUrl = null;
      }
      const target = character ?? get().activeCharacter;
      const voicePrefs = getVoicePreferences();
      // Prefer natural neural Urdu speech when the cloud provider is configured.
      if (voicePrefs.language.startsWith('ur') && navigator.onLine) {
        void (async () => {
          try {
            const { data } = await (await import('../lib/supabase')).supabase?.auth.getSession() ?? { data: { session: null } };
            const response = await fetch('/api/tts', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(data.session?.access_token ? { Authorization: `Bearer ${data.session.access_token}` } : {}),
              },
              body: JSON.stringify({ text, gender: voicePrefs.gender, language: 'ur-IN' }),
            });
            if (response.ok) {
              const blob = await response.blob();
              activeSpeechUrl = URL.createObjectURL(blob);
              const audio = new Audio(activeSpeechUrl);
              activeSpeechAudio = audio;
              audio.onended = () => {
                if (activeSpeechUrl) URL.revokeObjectURL(activeSpeechUrl);
                activeSpeechAudio = null;
                activeSpeechUrl = null;
                if (get().voiceState === 'SPEAKING') set({ voiceState: 'IDLE', audioLevel: 0 });
              };
              audio.onerror = () => {
                activeSpeechAudio = null;
                if (activeSpeechUrl) URL.revokeObjectURL(activeSpeechUrl);
                activeSpeechUrl = null;
                speakWithSystemVoice(text, target, emotion);
              };
              await audio.play();
              return;
            }
          } catch (error) {
            console.info('Cloud Urdu voice unavailable; using installed system voice.', error);
          }
          speakWithSystemVoice(text, target, emotion);
        })();
        return;
      }
      speakWithSystemVoice(text, target, emotion);
    } catch {
      // Speech synthesis unsupported in headless environment; keep UI state clean
    }
  },
      const target = character ?? get().activeCharacter;
      const voicePrefs = getVoicePreferences();
      const availableVoices = window.speechSynthesis.getVoices();
      const selectedVoice = resolveSpeechVoice(availableVoices, voicePrefs);
      if (selectedVoice) utter.voice = selectedVoice;
      utter.lang = voicePrefs.language;
      // Pitch is a gentle fallback when the OS does not expose separate gendered Urdu voices.
      if (!voicePrefs.voiceName && selectedVoice && !/female|woman|girl|male|man|boy|zira|david|zira|hazel|susan|asad|hamza/i.test(selectedVoice.name)) {
        utter.pitch = voicePrefs.gender === 'female' ? 1.12 : 0.9;
      }
      utter.pitch = target?.voice_settings.pitch ?? 1.0;
      utter.rate = target?.voice_settings.speed ?? 1.0;
      if (emotion === 'EXCITED' || emotion === 'HAPPY') {
        utter.rate = Math.min(1.3, utter.rate * 1.08);
      } else if (emotion === 'CALM' || emotion === 'WHISPER') {
        utter.rate = Math.max(0.75, utter.rate * 0.94);
      }
      utter.onend = () => {
        if (get().voiceState === 'SPEAKING') {
          set((s) => ({
            voiceState: transitionVoiceState(s.voiceState, { type: 'FINISH_SPEAKING' }),
            audioLevel: 0,
          }));
        }
      };
      utter.onerror = () => {
        if (get().voiceState === 'SPEAKING') {
          set((s) => ({
            voiceState: transitionVoiceState(s.voiceState, { type: 'FINISH_SPEAKING' }),
            audioLevel: 0,
          }));
        }
      };
      window.speechSynthesis.speak(utter);
    } catch {
      // Speech synthesis unsupported in headless environment; keep UI state clean
    }
  },

  startListening: () => {
    if (activeRecognition) {
      const oldRecognition = activeRecognition;
      activeRecognition = null;
      try { oldRecognition.stop(); } catch {}
    }
    if (get().voiceState === 'SPEAKING' || get().voiceState === 'THINKING') get().interrupt();
    submitRecognizedSpeech = false;
    set({ voiceState: 'LISTENING', micPermissionError: null, liveCaption: 'Listening… tap the mic again to finish.' });

    const win = window as unknown as {
      SpeechRecognition?: new () => any;
      webkitSpeechRecognition?: new () => any;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      set({ micPermissionError: 'Speech recognition is not supported in this browser. Use keyboard input instead.', voiceState: 'IDLE' });
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = getVoicePreferences().language;
      rec.interimResults = true;
      rec.continuous = true;
      activeRecognition = rec;
      let finalTranscript = '';
      let interimTranscript = '';
      rec.onresult = (event: any) => {
        interimTranscript = '';
        for (let i = event.resultIndex ?? 0; i < event.results.length; i++) {
          const item = event.results[i]?.[0];
          const text = String(item?.transcript || '').trim();
          if (!text) continue;
          const confidence = Number(item?.confidence);
          if (event.results[i].isFinal) {
            if (!Number.isFinite(confidence) || confidence === 0 || confidence >= 0.72) finalTranscript += text + ' ';
          } else {
            interimTranscript += text + ' ';
          }
        }
        set({ liveCaption: (finalTranscript + interimTranscript).trim() || 'Listening…' });
      };
      rec.onerror = (e: any) => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          set({ micPermissionError: 'Microphone permission denied. Enable mic access in browser settings.', voiceState: 'IDLE' });
        } else if (e.error === 'no-speech' || e.error === 'aborted') {
          set({ voiceState: 'IDLE', liveCaption: 'No speech detected. Tap the mic to try again.' });
        } else {
          set({ micPermissionError: `Voice recognition error: ${e.error}`, voiceState: 'IDLE' });
        }
      };
      rec.onend = () => {
        const isCurrent = activeRecognition === rec;
        if (isCurrent) activeRecognition = null;
        if (!isCurrent) return;
        const text = finalTranscript.trim();
        const shouldSubmit = submitRecognizedSpeech;
        submitRecognizedSpeech = false;
        if (shouldSubmit && text.length >= 4 && get().voiceState === 'LISTENING') void get().sendUtterance(text);
        else if (get().voiceState === 'LISTENING') set({ voiceState: 'IDLE', liveCaption: text || 'Listening stopped. Tap the mic to try again.' });
      };
      rec.start();
    } catch (err) {
      activeRecognition = null;
      set({ micPermissionError: err instanceof Error ? err.message : 'Could not start microphone.', voiceState: 'IDLE' });
    }
  },

  stopListening: () => {
    if (activeRecognition) {
      submitRecognizedSpeech = true;
      try { activeRecognition.stop(); } catch {}
      return;
    }
    if (get().voiceState === 'LISTENING') set({ voiceState: 'IDLE', liveCaption: 'Listening stopped.' });
  },

  sendUtterance: async (rawText: string) => {
    const text = rawText.trim();
    if (!text) return;
    activeAbort = false;

    if (activeRecognition) {
      try {
        activeRecognition.stop();
      } catch {
        // ignore
      }
      activeRecognition = null;
    }

    let char = get().activeCharacter;
    if (!char) {
      const chars = await listCharacters();
      char = chars[0] ?? null;
      set({ activeCharacter: char });
    }
    if (!char) {
      useToastStore.getState().push('Create a character first to start talking.', 'error');
      set({ voiceState: 'IDLE' });
      return;
    }

    let convId = get().conversationId;
    if (!convId) {
      const conv = await startConversation(text.slice(0, 42), 'single');
      convId = conv.id;
      set({ conversationId: convId });
    }

    const userMsg = await appendMessage({
      conversation_id: convId,
      sender_type: 'user',
      character_name: 'YOU',
      content: text,
    });

    // Only save memory when the user explicitly asks Zoya to remember a non-sensitive preference or fact.
    const explicitMemory = /(?:remember this|please remember|remember that|yaad rakhna|یاد رکھنا|याद रखना|save this preference|میری پسند|meri pasand)/i.test(text);
    const sensitiveMemory = /password|passcode|otp|credit card|bank account|medical|diagnos|medicine|sexual|religion|political|cnic|passport/i.test(text);
    if (explicitMemory && !sensitiveMemory && text.length <= 240) {
      try { await addMemory('fact', text, 'auto'); } catch (error) { console.warn('Could not save explicit memory:', error); }
    }

    set((s) => ({
      messages: [...s.messages, userMsg],
      voiceState: 'THINKING',
      liveCaption: text,
    }));

    try {
      const { thinkingMode, liveGeminiMode } = useUiModeStore.getState();
      const provider = getAiProvider(liveGeminiMode);
      const settings = await getUserSettings();
      const memoryItems = settings.learn_automatically ? await listMemories() : [];
      const memories = memoryItems.slice(0, 12).map((item) => item.content);
      const history = get().messages.slice(-8).map((m) => ({
        role: m.sender_type === 'user' ? ('user' as const) : ('assistant' as const),
        content: m.content,
        characterName: m.character_name ?? undefined,
      }));

      let streamed = '';
      const result = await provider.chat({
        messages: history,
        character: char,
        thinkingMode,
        memories,
        onToken: (chunk) => {
          if (activeAbort) return;
          streamed += chunk;
          set({
            voiceState: 'SPEAKING',
            liveCaption: streamed,
          });
        },
      });

      if (activeAbort) return;

      const replyMsg = await appendMessage({
        conversation_id: convId,
        sender_type: 'character',
        character_id: char.id,
        character_name: char.name,
        content: result.text,
        emotion: result.emotion,
      });

      set((s) => ({
        messages: [...s.messages, replyMsg],
        activeEmotion: result.emotion,
        voiceState: 'SPEAKING',
        liveCaption: result.text,
        lastThinkingSummary: result.thinkingSummary ?? null,
        audioLevel: 0.72,
      }));

      get().speakText(result.text, char, result.emotion);

      // Ensure SPEAKING resolves to IDLE even in environments without SpeechSynthesis onend
      setTimeout(() => {
        if (get().voiceState === 'SPEAKING' && !window.speechSynthesis?.speaking) {
          set({ voiceState: 'IDLE', audioLevel: 0 });
        }
      }, 2400);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Voice service unavailable';
      useToastStore.getState().push(msg, 'error');
      set({ voiceState: 'IDLE', audioLevel: 0 });
    }
  },

  interrupt: () => {
    activeAbort = true;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    activeSpeechAudio?.pause();
    set((s) => ({
      voiceState: transitionVoiceState(s.voiceState, { type: 'BARGE_IN' }),
      audioLevel: 0,
    }));
  },

  terminate: () => {
    activeAbort = true;
    if (activeRecognition) {
      try {
        activeRecognition.stop();
      } catch {
        // ignore
      }
      activeRecognition = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    activeSpeechAudio?.pause();
    activeSpeechAudio = null;
    if (activeSpeechUrl) URL.revokeObjectURL(activeSpeechUrl);
    activeSpeechUrl = null;
    set({
      voiceState: 'IDLE',
      audioLevel: 0,
      liveCaption: 'Session terminated.',
    });
    useToastStore.getState().push('Voice session terminated', 'info');
  },
}));
