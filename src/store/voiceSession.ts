import { create } from 'zustand';
import { getAiProvider } from '../services/ai';
import {
  appendMessage,
  getCharacterById,
  getUserSettings,
  listCharacters,
  listMessages,
  startConversation,
  updateUserSettings,
} from '../services/dataService';
import type { VoiceState } from '../types/ai';
import type { Character, EmotionTag, Message } from '../types/db';
import { transitionVoiceState } from '../utils/hudLogic';
import { useToastStore } from './toastStore';
import { useUiModeStore } from './uiMode';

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

export const useVoiceSessionStore = create<VoiceSessionStore>((set, get) => ({
  voiceState: 'IDLE',
  activeCharacter: null,
  activeEmotion: 'CALM',
  conversationId: 'conv-initial',
  messages: [],
  liveCaption: '',
  audioLevel: 0,
  isMuted: false,
  micPermissionError: null,
  lastThinkingSummary: null,

  hydrate: async () => {
    const [settings, chars] = await Promise.all([getUserSettings(), listCharacters()]);
    const selected =
      chars.find((c) => c.id === settings.active_character_id) ?? chars[0] ?? null;
    const convId = get().conversationId ?? 'conv-initial';
    const msgs = await listMessages(convId);
    set({
      activeCharacter: selected,
      activeEmotion: selected?.default_emotion ?? 'CALM',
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
      const utter = new SpeechSynthesisUtterance(text);
      const target = character ?? get().activeCharacter;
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
    const cur = get().voiceState;
    if (cur === 'SPEAKING' || cur === 'THINKING') {
      get().interrupt();
    }
    set({
      voiceState: transitionVoiceState(get().voiceState, { type: 'START_LISTENING' }),
      micPermissionError: null,
      liveCaption: 'Listening… speak in Hinglish, Urdu, Hindi, or English',
    });

    // Try Web Speech API if available in browser
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void;
        onerror: (e: { error: string }) => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void;
        onerror: (e: { error: string }) => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };

    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        rec.lang = 'en-IN';
        rec.interimResults = true;
        activeRecognition = rec;

        let finalTranscript = '';
        rec.onresult = (event) => {
          let interim = '';
          for (let i = 0; i < event.results.length; i++) {
            const res = event.results[i];
            if (res.isFinal) {
              finalTranscript += res[0].transcript + ' ';
            } else {
              interim += res[0].transcript;
            }
          }
          set({ liveCaption: (finalTranscript + interim).trim() });
        };

        rec.onerror = (e) => {
          if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
            set({
              micPermissionError:
                'Microphone permission denied. Enable mic access in browser settings or use keyboard input below.',
              voiceState: 'IDLE',
            });
          }
        };

        rec.onend = () => {
          const text = finalTranscript.trim();
          if (text && get().voiceState === 'LISTENING') {
            void get().sendUtterance(text);
          }
        };
        rec.start();
      } catch {
        // Fallback: stays in LISTENING so user can type or click mic again
      }
    }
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

    set((s) => ({
      messages: [...s.messages, userMsg],
      voiceState: 'THINKING',
      liveCaption: text,
    }));

    try {
      const { thinkingMode, liveGeminiMode } = useUiModeStore.getState();
      const provider = getAiProvider(liveGeminiMode);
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
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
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
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    set({
      voiceState: 'IDLE',
      audioLevel: 0,
      liveCaption: 'Session terminated.',
    });
    useToastStore.getState().push('Voice session terminated', 'info');
  },
}));
