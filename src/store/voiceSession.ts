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
let activeSpeechRequestId = 0;
let activeSpeechPending = false;
let activeMediaRecorder: MediaRecorder | null = null;
let activeMediaStream: MediaStream | null = null;
let activeMediaChunks: Blob[] = [];

function discardCloudRecording() {
  const recorder = activeMediaRecorder;
  activeMediaRecorder = null;
  if (recorder) {
    recorder.onstop = null;
    recorder.ondataavailable = null;
    try { if (recorder.state !== 'inactive') recorder.stop(); } catch {}
  }
  activeMediaStream?.getTracks().forEach((track) => track.stop());
  activeMediaStream = null;
  activeMediaChunks = [];
}

function speakWithSystemVoice(text: string, target: Character | null | undefined, emotion?: EmotionTag, requestId?: number) {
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
      if ((requestId === undefined || requestId === activeSpeechRequestId) && get().voiceState === 'SPEAKING') set({ voiceState: 'IDLE', audioLevel: 0 });
    };
    utter.onerror = () => {
      if ((requestId === undefined || requestId === activeSpeechRequestId) && get().voiceState === 'SPEAKING') set({ voiceState: 'IDLE', audioLevel: 0 });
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
    if (next) {
      activeSpeechRequestId += 1;
      activeSpeechPending = false;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
      activeSpeechAudio?.pause();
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
    if (typeof window === 'undefined') return;
    const requestId = ++activeSpeechRequestId;
    activeSpeechPending = false;
    try {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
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
      // Prefer neural cloud speech for Urdu, Hindi, and English when online; system speech remains the offline fallback.
      if (typeof navigator !== 'undefined' && navigator.onLine) {
        activeSpeechPending = true;
        void (async () => {
          try {
            const { data } = await (await import('../lib/supabase')).supabase?.auth.getSession() ?? { data: { session: null } };
            if (requestId !== activeSpeechRequestId) return;
            const response = await fetch('/api/tts', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(data.session?.access_token ? { Authorization: `Bearer ${data.session.access_token}` } : {}),
              },
              body: JSON.stringify({ text, gender: voicePrefs.gender, voiceName: voicePrefs.voiceName || undefined, emotion: emotion || 'CALM' }),
            });
            if (requestId !== activeSpeechRequestId) return;
            if (!response.ok) throw new Error('Neural speech service unavailable (' + response.status + ').');
            if (response.ok) {
              const payload = await response.json() as { audioBase64?: string; mimeType?: string };
              if (!payload.audioBase64) throw new Error('TTS response did not contain audio.');
              const binary = Uint8Array.from(atob(payload.audioBase64), (char) => char.charCodeAt(0));
              const mime = payload.mimeType || 'audio/L16;rate=24000';
              let blob: Blob;
              if (mime.toLowerCase().startsWith('audio/l16') || mime.toLowerCase().startsWith('audio/pcm')) {
                const sampleRate = Number(mime.match(/rate=(\d+)/i)?.[1] || 24000);
                const wav = new ArrayBuffer(44 + binary.length);
                const view = new DataView(wav);
                const write = (offset: number, value: string) => { for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i)); };
                write(0, 'RIFF'); view.setUint32(4, 36 + binary.length, true); write(8, 'WAVE'); write(12, 'fmt ');
                view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
                view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true);
                view.setUint16(32, 2, true); view.setUint16(34, 16, true); write(36, 'data'); view.setUint32(40, binary.length, true);
                new Uint8Array(wav, 44).set(binary);
                blob = new Blob([wav], { type: 'audio/wav' });
              } else {
                blob = new Blob([binary], { type: mime });
              }
              activeSpeechUrl = URL.createObjectURL(blob);
              const audio = new Audio(activeSpeechUrl);
              activeSpeechAudio = audio;
              audio.onended = () => {
                if (requestId !== activeSpeechRequestId) return;
                activeSpeechPending = false;
                if (activeSpeechUrl) URL.revokeObjectURL(activeSpeechUrl);
                activeSpeechAudio = null;
                activeSpeechUrl = null;
                if (get().voiceState === 'SPEAKING') set({ voiceState: 'IDLE', audioLevel: 0 });
              };
              audio.onerror = () => {
                if (requestId !== activeSpeechRequestId) return;
                activeSpeechPending = false;
                activeSpeechAudio = null;
                if (activeSpeechUrl) URL.revokeObjectURL(activeSpeechUrl);
                activeSpeechUrl = null;
                speakWithSystemVoice(text, target, emotion, requestId);
              };
              await audio.play();
              if (requestId !== activeSpeechRequestId) { audio.pause(); return; }
              activeSpeechPending = false;
              return;
            }
          } catch (error) {
            if (requestId !== activeSpeechRequestId) return;
            activeSpeechPending = false;
            console.info('Cloud neural voice unavailable; using installed system voice.', error);
          }
          if (requestId === activeSpeechRequestId) speakWithSystemVoice(text, target, emotion, requestId);
        })();
        return;
      }
      speakWithSystemVoice(text, target, emotion, requestId);
    } catch {
      // Speech synthesis unsupported in headless environment; keep UI state clean
    }
  },

  startListening: () => {
    if (activeMediaRecorder) discardCloudRecording();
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
      if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        set({ micPermissionError: 'This browser does not support speech recognition or audio recording. Use keyboard input instead.', voiceState: 'IDLE' });
        return;
      }
      void (async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          if (get().voiceState !== 'LISTENING') {
            stream.getTracks().forEach((track) => track.stop());
            return;
          }
          const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
            ? 'audio/webm;codecs=opus'
            : MediaRecorder.isTypeSupported('audio/webm')
              ? 'audio/webm'
              : undefined;
          const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
          activeMediaRecorder = recorder;
          activeMediaStream = stream;
          activeMediaChunks = [];
          recorder.ondataavailable = (event) => {
            if (event.data.size > 0) activeMediaChunks.push(event.data);
          };
          recorder.onerror = () => {
            discardCloudRecording();
            set({ micPermissionError: 'Microphone recording failed. Please try again.', voiceState: 'IDLE' });
          };
          recorder.onstop = async () => {
            const audio = new Blob(activeMediaChunks, { type: recorder.mimeType || 'audio/webm' });
            activeMediaRecorder = null;
            activeMediaStream?.getTracks().forEach((track) => track.stop());
            activeMediaStream = null;
            activeMediaChunks = [];
            if (get().voiceState !== 'LISTENING') return;
            if (!audio.size) {
              set({ voiceState: 'IDLE', liveCaption: 'No audio captured. Tap the mic to try again.' });
              return;
            }
            set({ voiceState: 'THINKING', liveCaption: 'Transcribing your voice…' });
            try {
              const result = await getAiProvider(true).transcribe(audio);
              const transcript = String(result.transcript || '').trim();
              if (transcript) await get().sendUtterance(transcript);
              else set({ voiceState: 'IDLE', liveCaption: 'I could not hear clear words. Please try again.' });
            } catch (error) {
              const message = error instanceof Error ? error.message : 'Cloud speech transcription failed.';
              useToastStore.getState().push(message, 'error');
              set({ voiceState: 'IDLE', audioLevel: 0, micPermissionError: message });
            }
          };
          recorder.start();
          set({ liveCaption: 'Recording… tap the mic again to finish and transcribe.' });
        } catch (error) {
          set({ micPermissionError: error instanceof Error ? error.message : 'Could not access the microphone.', voiceState: 'IDLE' });
        }
      })();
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
            if (!Number.isFinite(confidence) || confidence === 0 || confidence >= 0.38) finalTranscript += text + ' ';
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
    if (activeMediaRecorder && activeMediaRecorder.state !== 'inactive') {
      try { activeMediaRecorder.stop(); } catch {}
      return;
    }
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

    if (activeMediaRecorder) discardCloudRecording();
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

    const settings = await getUserSettings();
    // Only save memory when the user explicitly asks Zoya to remember a non-sensitive preference or fact.
    const explicitMemory = /(?:remember this|please remember|remember that|yaad rakhna|یاد رکھنا|याद रखना|save this preference|میری پسند|meri pasand)/i.test(text);
    const sensitiveMemory = /password|passcode|otp|credit card|bank account|medical|diagnos|medicine|sexual|religion|political|cnic|passport/i.test(text);
    if (settings.learn_automatically && explicitMemory && !sensitiveMemory && text.length <= 240) {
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
        if (activeSpeechPending) return;
        if (get().voiceState === 'SPEAKING' && !activeSpeechAudio?.paused && !activeSpeechAudio?.ended && window.speechSynthesis?.speaking) return;
        if (get().voiceState === 'SPEAKING' && (!activeSpeechAudio || activeSpeechAudio.paused || activeSpeechAudio.ended) && !window.speechSynthesis?.speaking) {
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
    if (activeMediaRecorder) discardCloudRecording();
    activeSpeechRequestId += 1;
    activeSpeechPending = false;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    activeSpeechAudio?.pause();
    set((s) => ({
      voiceState: transitionVoiceState(s.voiceState, { type: 'BARGE_IN' }),
      audioLevel: 0,
    }));
  },

  terminate: () => {
    activeAbort = true;
    if (activeMediaRecorder) discardCloudRecording();
    activeSpeechRequestId += 1;
    activeSpeechPending = false;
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
