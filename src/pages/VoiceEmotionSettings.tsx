import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { HudShell } from '../components/hud/HudShell';
import { getCharacterById, listVoices, saveCharacter } from '../services/dataService';
import { useToastStore } from '../store/toastStore';
import { useVoiceSessionStore } from '../store/voiceSession';
import { EMOTION_TAGS, type Character, type EmotionTag, type VoicePreset } from '../types/db';

export default function VoiceEmotionSettings() {
  const { characterId } = useParams<{ characterId: string }>();
  const navigate = useNavigate();
  const pushToast = useToastStore((s) => s.push);
  const { speakText } = useVoiceSessionStore();

  const [character, setCharacter] = useState<Character | null>(null);
  const [voices, setVoices] = useState<VoicePreset[]>([]);
  const [voiceId, setVoiceId] = useState('voice-calm-narrator');
  const [pitch, setPitch] = useState(1.0);
  const [speed, setSpeed] = useState(1.0);
  const [stability, setStability] = useState(0.72);
  const [defaultEmotion, setDefaultEmotion] = useState<EmotionTag>('CALM');
  const [emotions, setEmotions] = useState<Record<EmotionTag, number>>({
    CALM: 75,
    HAPPY: 45,
    SAD: 10,
    ANGRY: 0,
    EXCITED: 35,
    WHISPER: 20,
    ROMANTIC: 15,
    SERIOUS: 30,
  });
  const [previewText, setPreviewText] = useState(
    'Assalam-o-Alaikum! Yeh original stylized voice preset ka live preview hai.'
  );

  useEffect(() => {
    void listVoices().then(setVoices);
    if (characterId) {
      void getCharacterById(characterId).then((char) => {
        if (!char) return;
        setCharacter(char);
        setVoiceId(char.voice_id ?? 'voice-calm-narrator');
        setPitch(char.voice_settings.pitch);
        setSpeed(char.voice_settings.speed);
        setStability(char.voice_settings.stability);
        setDefaultEmotion(char.default_emotion);
        setEmotions(char.voice_settings.emotions);
      });
    }
  }, [characterId]);

  const handleSave = async () => {
    if (!character) return;
    await saveCharacter({
      ...character,
      voice_id: voiceId,
      default_emotion: defaultEmotion,
      voice_settings: { pitch, speed, stability, emotions },
    });
    pushToast(`Voice settings updated for ${character.name}.`, 'success');
    navigate(`/characters/${character.id}`);
  };

  return (
    <HudShell
      breadcrumb={`CHARACTER / ${character?.name.toUpperCase() || 'VOICE'} / VOICE`}
      backTo={characterId ? `/characters/${characterId}` : '/characters'}
    >
      <div className="max-w-5xl w-full mx-auto flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-outline pb-gutter-md">
          <div>
            <h1 className="font-display text-display-lg-mobile lg:text-headline-lg text-primary uppercase">
              VOICE &amp; EMOTION SETTINGS
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Original voices only, no cloning of real people.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleSave()}
            className="hud-chamfer px-gutter-xl py-gutter-sm bg-primary text-on-primary font-label text-label-lg uppercase"
          >
            SAVE VOICE
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
          {/* Original Voice Presets */}
          <section className="lg:col-span-6 hud-chamfer bg-surface-container/90 border border-outline p-gutter-lg flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-primary uppercase">
              ORIGINAL VOICE PRESETS
            </h2>
            <div className="flex flex-col gap-gutter-sm">
              {voices.map((v) => (
                <div
                  key={v.id}
                  className={`p-gutter-md border rounded-sm flex items-center justify-between gap-gutter-md ${
                    voiceId === v.id
                      ? 'border-primary bg-primary-container/30'
                      : 'border-outline bg-surface-container-low'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setVoiceId(v.id)}
                    className="flex-1 text-left"
                  >
                    <p className="font-title text-title-md text-on-surface">{v.name}</p>
                    <p className="font-body text-body-md text-on-surface-variant">
                      {v.description}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      speakText(`${v.name}: ${previewText}`, character, defaultEmotion);
                      pushToast(`Previewing ${v.name}`, 'info');
                    }}
                    aria-label={`Preview ${v.name}`}
                    className="w-9 h-9 inline-flex items-center justify-center rounded-sm border border-primary text-primary bg-primary-container/40 shrink-0"
                  >
                    <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                      play_arrow
                    </span>
                  </button>
                </div>
              ))}
            </div>

            {/* Pitch / Speed / Stability */}
            <div className="pt-gutter-md border-t border-outline-variant flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs font-label text-label-sm text-on-surface-variant uppercase">
                <span className="flex justify-between">
                  <span>PITCH</span>
                  <span className="text-primary tabular-nums">{pitch.toFixed(2)}</span>
                </span>
                <input
                  type="range"
                  min={0.7}
                  max={1.4}
                  step={0.02}
                  value={pitch}
                  onChange={(e) => setPitch(Number(e.target.value))}
                  className="accent-primary"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs font-label text-label-sm text-on-surface-variant uppercase">
                <span className="flex justify-between">
                  <span>SPEED</span>
                  <span className="text-primary tabular-nums">{speed.toFixed(2)}x</span>
                </span>
                <input
                  type="range"
                  min={0.75}
                  max={1.35}
                  step={0.02}
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="accent-primary"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs font-label text-label-sm text-on-surface-variant uppercase">
                <span className="flex justify-between">
                  <span>STABILITY</span>
                  <span className="text-primary tabular-nums">{stability.toFixed(2)}</span>
                </span>
                <input
                  type="range"
                  min={0.2}
                  max={1.0}
                  step={0.02}
                  value={stability}
                  onChange={(e) => setStability(Number(e.target.value))}
                  className="accent-primary"
                />
              </label>
            </div>
          </section>

          {/* Emotion Mixer & Live Preview */}
          <section className="lg:col-span-6 hud-chamfer bg-surface-container/90 border border-outline p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-primary uppercase">
                EMOTION MIXER
              </h2>
              <select
                aria-label="Default emotion"
                value={defaultEmotion}
                onChange={(e) => setDefaultEmotion(e.target.value as EmotionTag)}
                className="px-gutter-sm py-gutter-xs bg-surface-container-low border border-outline rounded-sm font-label text-label-sm text-on-surface"
              >
                {EMOTION_TAGS.map((em) => (
                  <option key={em} value={em}>
                    DEFAULT: {em}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              {EMOTION_TAGS.map((tag) => (
                <div
                  key={tag}
                  className="p-gutter-sm bg-surface-container-low border border-outline-variant rounded-sm flex flex-col gap-gutter-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-sm text-primary uppercase">{tag}</span>
                    <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                      {emotions[tag] ?? 0}%
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label={`${tag} intensity`}
                    min={0}
                    max={100}
                    value={emotions[tag] ?? 0}
                    onChange={(e) =>
                      setEmotions({ ...emotions, [tag]: Number(e.target.value) })
                    }
                    className="w-full accent-primary"
                  />
                </div>
              ))}
            </div>

            <div className="pt-gutter-md border-t border-outline-variant flex flex-col gap-gutter-sm">
              <label htmlFor="voice-preview-box" className="font-label text-label-sm text-on-surface-variant uppercase">
                LIVE PREVIEW TEXT
              </label>
              <textarea
                id="voice-preview-box"
                rows={2}
                value={previewText}
                onChange={(e) => setPreviewText(e.target.value)}
                className="p-gutter-sm bg-surface-container-low border border-outline rounded-sm font-body text-body-md text-on-surface"
              />
              <button
                type="button"
                onClick={() => {
                  speakText(previewText, character, defaultEmotion);
                  pushToast('Playing live voice preview.', 'info');
                }}
                className="hud-chamfer-sm py-gutter-sm bg-primary-container border border-primary text-primary font-label text-label-md uppercase"
              >
                PLAY PREVIEW
              </button>
            </div>
          </section>
        </div>
      </div>
    </HudShell>
  );
}
