import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { HudShell } from '../components/hud/HudShell';
import { Modal } from '../components/ui/Modal';
import {
  deleteCharacters,
  duplicateCharacter,
  getCharacterById,
  listVoices,
  saveCharacter,
} from '../services/dataService';
import { HOLOGRAM_IMAGES } from '../services/mockStore';
import { useToastStore } from '../store/toastStore';
import { useVoiceSessionStore } from '../store/voiceSession';
import { EMOTION_TAGS, type Character, type EmotionTag, type VoicePreset } from '../types/db';
import { validateLanguageMix } from '../utils/hudLogic';

const DEFAULT_EMOTIONS: Record<EmotionTag, number> = {
  CALM: 75,
  HAPPY: 45,
  SAD: 10,
  ANGRY: 0,
  EXCITED: 35,
  WHISPER: 20,
  ROMANTIC: 15,
  SERIOUS: 30,
};

export default function CharacterEditor() {
  const { characterId } = useParams<{ characterId: string }>();
  const isNew = !characterId || characterId === 'new';
  const navigate = useNavigate();
  const pushToast = useToastStore((s) => s.push);
  const { speakText } = useVoiceSessionStore();

  const [voices, setVoices] = useState<VoicePreset[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [personalityPrompt, setPersonalityPrompt] = useState('');
  const [tone, setTone] = useState('Calm & attentive');
  const [pace, setPace] = useState('Measured');
  const [formality, setFormality] = useState('Warm casual');
  const [hindi, setHindi] = useState(30);
  const [urdu, setUrdu] = useState(40);
  const [english, setEnglish] = useState(30);
  const [voiceId, setVoiceId] = useState('voice-calm-narrator');
  const [defaultEmotion, setDefaultEmotion] = useState<EmotionTag>('CALM');
  const [greeting, setGreeting] = useState(
    'Assalam-o-Alaikum! Batao aaj kis kaam mein madad karun?'
  );
  const [hologramStyle, setHologramStyle] = useState('cyan-bust');
  const [existingChar, setExistingChar] = useState<Character | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    void listVoices().then((vs) => {
      setVoices(vs);
      if (vs[0] && isNew) setVoiceId(vs[0].id);
    });
    if (!isNew && characterId) {
      void getCharacterById(characterId).then((char) => {
        if (!char) return;
        setExistingChar(char);
        setName(char.name);
        setDescription(char.description ?? '');
        setPersonalityPrompt(char.personality_prompt ?? '');
        setTone(char.speaking_style.tone);
        setPace(char.speaking_style.pace);
        setFormality(char.speaking_style.formality);
        setHindi(char.language_mix.hindi);
        setUrdu(char.language_mix.urdu);
        setEnglish(char.language_mix.english);
        setVoiceId(char.voice_id ?? 'voice-calm-narrator');
        setDefaultEmotion(char.default_emotion);
        setGreeting(char.greeting ?? '');
        setHologramStyle(char.hologram_style);
      });
    }
  }, [characterId, isNew]);

  const mixCheck = validateLanguageMix({ hindi, urdu, english });

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Character name is required.');
      return;
    }
    if (!mixCheck.valid) {
      setErrorMsg(mixCheck.error);
      return;
    }
    setErrorMsg(null);

    const saved = await saveCharacter({
      id: isNew ? undefined : existingChar?.id,
      name: name.trim(),
      description: description.trim() || null,
      personality_prompt: personalityPrompt.trim() || null,
      speaking_style: { tone, pace, formality },
      language_mix: { hindi, urdu, english },
      voice_id: voiceId,
      voice_settings: existingChar?.voice_settings ?? {
        pitch: 1.0,
        speed: 1.0,
        stability: 0.72,
        emotions: { ...DEFAULT_EMOTIONS },
      },
      default_emotion: defaultEmotion,
      greeting: greeting.trim() || null,
      hologram_style: hologramStyle,
      avatar_path: HOLOGRAM_IMAGES[hologramStyle] ?? HOLOGRAM_IMAGES['cyan-bust'],
      is_favorite: existingChar?.is_favorite ?? false,
      is_default: existingChar?.is_default ?? false,
    });

    pushToast(`Character "${saved.name}" saved.`, 'success');
    navigate(`/characters/${saved.id}`, { replace: true });
  };

  const handleDuplicate = async () => {
    if (!existingChar) return;
    const copy = await duplicateCharacter(existingChar.id);
    if (copy) {
      pushToast(`Duplicated as "${copy.name}".`, 'success');
      navigate(`/characters/${copy.id}`);
    }
  };

  const handleDelete = async () => {
    if (!existingChar) return;
    await deleteCharacters([existingChar.id]);
    pushToast(`Deleted "${existingChar.name}".`, 'success');
    navigate('/characters');
  };

  const handleTestCharacter = () => {
    const line = greeting.trim() || `Salam! Main ${name || 'Awaaz'} hoon.`;
    speakText(line, existingChar, defaultEmotion);
    pushToast(`Testing ${name || 'character'} in ${defaultEmotion} tone.`, 'info');
  };

  return (
    <HudShell breadcrumb={`CHARACTER / ${isNew ? 'NEW' : name.toUpperCase()}`} backTo="/characters">
      <div className="max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <form
          onSubmit={handleSave}
          className="lg:col-span-8 hud-chamfer bg-surface-container/90 border border-outline p-gutter-lg flex flex-col gap-gutter-md"
        >
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
            <h1 className="font-headline text-headline-md text-character uppercase">
              {isNew ? 'CREATE CHARACTER' : `EDIT // ${name.toUpperCase()}`}
            </h1>
            {!isNew && existingChar && (
              <Link
                to={`/characters/${existingChar.id}/voice`}
                className="px-gutter-md py-gutter-xs bg-primary-container border border-primary text-primary font-label text-label-sm uppercase rounded-sm"
              >
                TUNE VOICE &amp; EMOTION
              </Link>
            )}
          </header>

          {errorMsg && (
            <div
              role="alert"
              className="p-gutter-sm bg-character-container border border-character text-on-character-container font-body text-body-md rounded-sm"
            >
              {errorMsg}
            </div>
          )}

          {/* Hologram style picker */}
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-variant uppercase">
              HOLOGRAM STYLE
            </span>
            <div className="grid grid-cols-3 gap-gutter-sm">
              {Object.entries(HOLOGRAM_IMAGES).map(([key, src]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setHologramStyle(key)}
                  aria-pressed={hologramStyle === key}
                  className={`p-gutter-xs border rounded-sm flex flex-col items-center gap-gutter-xs ${
                    hologramStyle === key
                      ? 'border-primary bg-primary-container/30'
                      : 'border-outline bg-surface-container-low'
                  }`}
                >
                  <img src={src} alt={key} className="w-16 h-20 object-cover" />
                  <span className="font-label text-label-sm uppercase text-on-surface">{key}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="char-name" className="font-label text-label-sm text-on-surface-variant uppercase">
                NAME *
              </label>
              <input
                id="char-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aiza"
                className="px-gutter-md py-gutter-sm bg-surface-container-low border border-outline focus:border-primary focus:outline-none rounded-sm font-body text-body-md text-on-surface"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="char-emotion" className="font-label text-label-sm text-on-surface-variant uppercase">
                DEFAULT EMOTION
              </label>
              <select
                id="char-emotion"
                value={defaultEmotion}
                onChange={(e) => setDefaultEmotion(e.target.value as EmotionTag)}
                className="px-gutter-md py-gutter-sm bg-surface-container-low border border-outline focus:border-primary focus:outline-none rounded-sm font-body text-body-md text-on-surface"
              >
                {EMOTION_TAGS.map((em) => (
                  <option key={em} value={em}>
                    {em}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="char-desc" className="font-label text-label-sm text-on-surface-variant uppercase">
              SHORT DESCRIPTION
            </label>
            <input
              id="char-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="One-line persona summary"
              className="px-gutter-md py-gutter-sm bg-surface-container-low border border-outline focus:border-primary focus:outline-none rounded-sm font-body text-body-md text-on-surface"
            />
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="char-personality" className="font-label text-label-sm text-on-surface-variant uppercase">
              PERSONALITY PROMPT
            </label>
            <textarea
              id="char-personality"
              rows={3}
              value={personalityPrompt}
              onChange={(e) => setPersonalityPrompt(e.target.value)}
              placeholder="Describe how this character thinks, speaks, and helps..."
              className="px-gutter-md py-gutter-sm bg-surface-container-low border border-outline focus:border-primary focus:outline-none rounded-sm font-body text-body-md text-on-surface"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="char-tone" className="font-label text-label-sm text-on-surface-variant uppercase">
                TONE
              </label>
              <input
                id="char-tone"
                type="text"
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="px-gutter-sm py-gutter-xs bg-surface-container-low border border-outline rounded-sm font-body text-body-md text-on-surface"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="char-pace" className="font-label text-label-sm text-on-surface-variant uppercase">
                PACE
              </label>
              <input
                id="char-pace"
                type="text"
                value={pace}
                onChange={(e) => setPace(e.target.value)}
                className="px-gutter-sm py-gutter-xs bg-surface-container-low border border-outline rounded-sm font-body text-body-md text-on-surface"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="char-formality" className="font-label text-label-sm text-on-surface-variant uppercase">
                FORMALITY
              </label>
              <input
                id="char-formality"
                type="text"
                value={formality}
                onChange={(e) => setFormality(e.target.value)}
                className="px-gutter-sm py-gutter-xs bg-surface-container-low border border-outline rounded-sm font-body text-body-md text-on-surface"
              />
            </div>
          </div>

          {/* Language Mix */}
          <div className="p-gutter-md bg-surface-container-low border border-outline rounded-sm flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-primary uppercase">
                LANGUAGE MIX (MUST SUM TO 100%)
              </span>
              <span
                className={`font-label text-label-sm tabular-nums ${
                  mixCheck.valid ? 'text-skills' : 'text-character'
                }`}
              >
                TOTAL: {mixCheck.total}%
              </span>
            </div>

            <div className="grid grid-cols-3 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs font-label text-label-sm text-on-surface-variant">
                HINDI %
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={hindi}
                  onChange={(e) => setHindi(Number(e.target.value))}
                  className="px-gutter-sm py-gutter-xs bg-surface-container border border-outline rounded-sm text-on-surface tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs font-label text-label-sm text-on-surface-variant">
                URDU %
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={urdu}
                  onChange={(e) => setUrdu(Number(e.target.value))}
                  className="px-gutter-sm py-gutter-xs bg-surface-container border border-outline rounded-sm text-on-surface tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs font-label text-label-sm text-on-surface-variant">
                ENGLISH %
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={english}
                  onChange={(e) => setEnglish(Number(e.target.value))}
                  className="px-gutter-sm py-gutter-xs bg-surface-container border border-outline rounded-sm text-on-surface tabular-nums"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="char-voice" className="font-label text-label-sm text-on-surface-variant uppercase">
                ORIGINAL VOICE PRESET
              </label>
              <select
                id="char-voice"
                value={voiceId}
                onChange={(e) => setVoiceId(e.target.value)}
                className="px-gutter-md py-gutter-sm bg-surface-container-low border border-outline rounded-sm font-body text-body-md text-on-surface"
              >
                {voices.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="char-greeting" className="font-label text-label-sm text-on-surface-variant uppercase">
                SAMPLE GREETING LINE
              </label>
              <input
                id="char-greeting"
                type="text"
                value={greeting}
                onChange={(e) => setGreeting(e.target.value)}
                className="px-gutter-md py-gutter-sm bg-surface-container-low border border-outline rounded-sm font-body text-body-md text-on-surface"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-md border-t border-outline-variant">
            <div className="flex items-center gap-gutter-sm">
              {!isNew && existingChar && (
                <>
                  <button
                    type="button"
                    onClick={() => void handleDuplicate()}
                    className="px-gutter-md py-gutter-sm border border-outline text-on-surface hover:border-primary rounded-sm font-label text-label-sm uppercase"
                  >
                    DUPLICATE
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteOpen(true)}
                    className="px-gutter-md py-gutter-sm border border-character text-character hover:bg-character-container rounded-sm font-label text-label-sm uppercase"
                  >
                    DELETE
                  </button>
                </>
              )}
            </div>

            <button
              type="submit"
              className="hud-chamfer px-gutter-xl py-gutter-sm bg-primary text-on-primary font-label text-label-lg uppercase tracking-wider"
            >
              SAVE
            </button>
          </div>
        </form>

        {/* TEST CHARACTER Mini Panel */}
        <aside className="lg:col-span-4 hud-chamfer bg-surface-container/90 border border-primary/70 p-gutter-lg flex flex-col items-center gap-gutter-md">
          <h2 className="font-headline text-headline-sm text-primary uppercase w-full border-b border-outline-variant pb-gutter-sm">
            TEST CHARACTER
          </h2>
          <div className="w-40 aspect-[3/4] border border-outline bg-surface-container-low overflow-hidden">
            <img
              src={HOLOGRAM_IMAGES[hologramStyle] ?? HOLOGRAM_IMAGES['cyan-bust']}
              alt="Character preview"
              className="w-full h-full object-cover"
            />
          </div>
          <p className="font-body text-body-md text-on-surface-variant text-center">
            {greeting || 'Enter a greeting line to preview voice delivery.'}
          </p>
          <button
            type="button"
            onClick={handleTestCharacter}
            className="hud-chamfer-sm w-full py-gutter-sm bg-primary-container border border-primary text-primary hover:bg-primary hover:text-on-primary font-label text-label-md uppercase"
          >
            PLAY VOICE SAMPLE
          </button>
        </aside>
      </div>

      <Modal
        open={deleteOpen}
        title="Delete Character"
        accent="character"
        onClose={() => setDeleteOpen(false)}
      >
        <div className="flex flex-col gap-gutter-md">
          <p className="font-body text-body-md text-on-surface">
            Permanently remove {name}? Past messages keep the character name snapshot.
          </p>
          <div className="flex justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={() => setDeleteOpen(false)}
              className="px-gutter-md py-gutter-xs border border-outline text-on-surface rounded-sm font-label text-label-sm uppercase"
            >
              CANCEL
            </button>
            <button
              type="button"
              onClick={() => void handleDelete()}
              className="px-gutter-md py-gutter-xs bg-character text-on-character rounded-sm font-label text-label-sm uppercase"
            >
              DELETE
            </button>
          </div>
        </div>
      </Modal>
    </HudShell>
  );
}
