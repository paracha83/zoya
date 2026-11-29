import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { HudShell } from '../components/hud/HudShell';
import { getAiProvider } from '../services/ai';
import { appendMessage, listCharacters, startConversation } from '../services/dataService';
import { HOLOGRAM_IMAGES } from '../services/mockStore';
import { useToastStore } from '../store/toastStore';
import { useUiModeStore } from '../store/uiMode';
import { useVoiceSessionStore } from '../store/voiceSession';
import type { Character, EmotionTag } from '../types/db';
import { orderGroupCharacters, type GroupOrderMode } from '../utils/hudLogic';

interface GroupFeedItem {
  id: string;
  senderName: string;
  isUser: boolean;
  colorClass: string;
  content: string;
  emotion?: EmotionTag;
}

const CHAR_COLORS = ['text-primary', 'text-skills', 'text-warning', 'text-character'];

export default function GroupConversation() {
  const [params] = useSearchParams();
  const pushToast = useToastStore((s) => s.push);
  const { thinkingMode, liveGeminiMode } = useUiModeStore();
  const { speakText } = useVoiceSessionStore();

  const [allCharacters, setAllCharacters] = useState<Character[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [mutedIds, setMutedIds] = useState<string[]>([]);
  const [applyToAll, setApplyToAll] = useState(true);
  const [orderMode, setOrderMode] = useState<GroupOrderMode>('round-robin');
  const [speakingCharId, setSpeakingCharId] = useState<string | null>(null);
  const [promptInput, setPromptInput] = useState('');
  const [feed, setFeed] = useState<GroupFeedItem[]>([]);
  const [running, setRunning] = useState(false);
  const stopFlag = useRef(false);
  const roundCounter = useRef(0);

  useEffect(() => {
    void listCharacters().then((chars) => {
      setAllCharacters(chars);
      const urlIds = params.get('ids')?.split(',').filter(Boolean);
      setSelectedIds(urlIds && urlIds.length > 0 ? urlIds : chars.map((c) => c.id));
    });
  }, [params]);

  const roster = allCharacters.filter((c) => selectedIds.includes(c.id));

  const toggleRoster = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleMute = (id: string) => {
    setMutedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const moveOrder = (id: string, dir: -1 | 1) => {
    setSelectedIds((prev) => {
      const idx = prev.indexOf(id);
      if (idx < 0) return prev;
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy;
    });
  };

  const handleStopAll = () => {
    stopFlag.current = true;
    setRunning(false);
    setSpeakingCharId(null);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    pushToast('All character audio stopped.', 'info');
  };

  const handleSendGroupPrompt = async (e: FormEvent) => {
    e.preventDefault();
    const text = promptInput.trim();
    if (!text || running) return;
    if (roster.length === 0) {
      pushToast('Select at least one character.', 'error');
      return;
    }

    stopFlag.current = false;
    setRunning(true);
    setPromptInput('');

    setFeed((prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        senderName: 'YOU',
        isUser: true,
        colorClass: 'text-skills',
        content: text,
      },
    ]);

    const conv = await startConversation(`Group: ${text.slice(0, 32)}`, 'group');
    await appendMessage({
      conversation_id: conv.id,
      sender_type: 'user',
      character_name: 'YOU',
      content: text,
    });

    const ordered = applyToAll
      ? orderGroupCharacters(roster, orderMode, mutedIds, roundCounter.current++)
      : roster.filter((c) => !mutedIds.includes(c.id)).slice(0, 1);

    const provider = getAiProvider(liveGeminiMode);

    for (let i = 0; i < ordered.length; i++) {
      if (stopFlag.current) break;
      const char = ordered[i];
      setSpeakingCharId(char.id);

      try {
        const res = await provider.chat({
          messages: [{ role: 'user', content: text }],
          character: char,
          thinkingMode,
        });
        if (stopFlag.current) break;

        await appendMessage({
          conversation_id: conv.id,
          sender_type: 'character',
          character_id: char.id,
          character_name: char.name,
          content: res.text,
          emotion: res.emotion,
        });

        setFeed((prev) => [
          ...prev,
          {
            id: `c-${char.id}-${Date.now()}`,
            senderName: char.name,
            isUser: false,
            colorClass: CHAR_COLORS[i % CHAR_COLORS.length],
            content: res.text,
            emotion: res.emotion,
          },
        ]);

        speakText(res.text, char, res.emotion);
        await new Promise((r) => setTimeout(r, 420));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Reply error';
        pushToast(`${char.name}: ${msg}`, 'error');
      }
    }

    setSpeakingCharId(null);
    setRunning(false);
  };

  return (
    <HudShell breadcrumb="CHARACTER / APPLY TO ALL" backTo="/characters">
      <div className="max-w-6xl w-full mx-auto flex-1 flex flex-col gap-gutter-lg">
        {/* Top Row: Holographic Busts */}
        <section
          aria-label="Active group characters"
          className="hud-chamfer bg-surface-container/90 border border-outline p-gutter-md flex flex-wrap items-center justify-center gap-gutter-lg"
        >
          {roster.map((char) => {
            const isSpeaking = speakingCharId === char.id;
            const isMuted = mutedIds.includes(char.id);
            const imgSrc =
              char.avatar_path || HOLOGRAM_IMAGES[char.hologram_style] || HOLOGRAM_IMAGES['cyan-bust'];
            return (
              <div
                key={char.id}
                className={`flex flex-col items-center gap-gutter-xs p-gutter-sm border rounded-sm transition-colors duration-state-change ${
                  isSpeaking
                    ? 'border-primary bg-primary-container/30 shadow-[0_0_20px_rgba(34,211,238,0.25)]'
                    : 'border-outline bg-surface-container-low'
                }`}
              >
                <div className="relative w-20 h-24 overflow-hidden border border-outline">
                  <img src={imgSrc} alt={char.name} className="w-full h-full object-cover" />
                  {isSpeaking && (
                    <span className="hud-waveform-ring absolute inset-0 border-2 border-primary pointer-events-none" />
                  )}
                </div>
                <span className="font-label text-label-sm text-on-surface uppercase">
                  {char.name}
                </span>
                <button
                  type="button"
                  onClick={() => toggleMute(char.id)}
                  className={`px-gutter-sm py-0.5 rounded-xs border font-label text-label-sm uppercase ${
                    isMuted
                      ? 'border-character text-character'
                      : 'border-outline text-on-surface-variant'
                  }`}
                >
                  {isMuted ? 'MUTED' : 'LIVE'}
                </button>
              </div>
            );
          })}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg flex-1">
          {/* Feed + Controls */}
          <section className="lg:col-span-8 hud-chamfer bg-surface-container/90 border border-outline p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
              <div className="flex items-center gap-gutter-md">
                <label className="inline-flex items-center gap-gutter-sm cursor-pointer font-label text-label-sm text-primary uppercase">
                  <input
                    type="checkbox"
                    checked={applyToAll}
                    onChange={(e) => setApplyToAll(e.target.checked)}
                    className="rounded-xs border-outline bg-surface-container-low text-primary"
                  />
                  <span>APPLY TO ALL</span>
                </label>

                <select
                  aria-label="Turn order"
                  value={orderMode}
                  onChange={(e) => setOrderMode(e.target.value as GroupOrderMode)}
                  className="px-gutter-sm py-gutter-xs bg-surface-container-low border border-outline rounded-sm font-label text-label-sm text-on-surface uppercase"
                >
                  <option value="round-robin">ROUND-ROBIN</option>
                  <option value="random">RANDOM</option>
                  <option value="custom">CUSTOM ORDER</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleStopAll}
                className="hud-hex px-gutter-lg py-gutter-xs bg-character text-on-character font-label text-label-sm uppercase"
              >
                STOP ALL
              </button>
            </div>

            <div className="flex-1 min-h-[260px] max-h-[400px] overflow-y-auto flex flex-col gap-gutter-sm">
              {feed.length === 0 ? (
                <p className="font-body text-body-md text-on-surface-variant py-gutter-xl text-center">
                  Send one prompt below — every selected character will respond sequentially in their own voice.
                </p>
              ) : (
                feed.map((item) => (
                  <div
                    key={item.id}
                    className={`p-gutter-md rounded-sm border ${
                      item.isUser
                        ? 'bg-surface-container-high border-outline'
                        : 'bg-surface-container-low border-outline-variant'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-gutter-xs">
                      <span className={`font-label text-label-sm uppercase ${item.colorClass}`}>
                        {item.senderName}
                      </span>
                      {item.emotion && (
                        <span className="font-label text-label-sm text-on-surface-variant uppercase">
                          {item.emotion}
                        </span>
                      )}
                    </div>
                    <p dir="auto" className="font-body text-body-md text-on-surface">
                      {item.content}
                    </p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSendGroupPrompt} className="flex items-center gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
              <label htmlFor="group-prompt" className="sr-only">
                Group conversation prompt
              </label>
              <input
                id="group-prompt"
                type="text"
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder="Ask all selected characters (e.g. Ek startup idea par apni rai do)…"
                className="flex-1 px-gutter-md py-gutter-sm bg-surface-container-low border border-outline focus:border-primary focus:outline-none rounded-sm font-body text-body-md text-on-surface"
              />
              <button
                type="submit"
                disabled={running}
                className="hud-chamfer-sm px-gutter-lg py-gutter-sm bg-primary text-on-primary font-label text-label-md uppercase disabled:opacity-60"
              >
                {running ? 'SPEAKING…' : 'SEND TO ALL'}
              </button>
            </form>
          </section>

          {/* Character Selection Panel */}
          <aside className="lg:col-span-4 hud-chamfer bg-surface-container/90 border border-outline p-gutter-lg flex flex-col gap-gutter-sm">
            <h2 className="font-headline text-headline-sm text-primary uppercase border-b border-outline-variant pb-gutter-sm">
              ROSTER &amp; ORDER
            </h2>
            {allCharacters.map((c) => {
              const active = selectedIds.includes(c.id);
              return (
                <div
                  key={c.id}
                  className="p-gutter-sm bg-surface-container-low border border-outline-variant rounded-sm flex items-center justify-between gap-gutter-sm"
                >
                  <label className="flex items-center gap-gutter-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() => toggleRoster(c.id)}
                      className="rounded-xs border-outline bg-surface-container text-primary"
                    />
                    <span className="font-body text-body-md text-on-surface">{c.name}</span>
                  </label>
                  {active && orderMode === 'custom' && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveOrder(c.id, -1)}
                        aria-label={`Move ${c.name} up`}
                        className="px-1.5 border border-outline text-xs text-primary"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => moveOrder(c.id, 1)}
                        aria-label={`Move ${c.name} down`}
                        className="px-1.5 border border-outline text-xs text-primary"
                      >
                        ↓
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </aside>
        </div>
      </div>
    </HudShell>
  );
}
