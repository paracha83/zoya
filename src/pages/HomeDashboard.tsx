import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GlobeWidget } from '../components/hud/GlobeWidget';
import { HologramPanel } from '../components/hud/HologramPanel';
import { HudShell } from '../components/hud/HudShell';
import {
  listBriefs,
  listCharacters,
  listNotes,
  saveNote,
} from '../services/dataService';
import { useToastStore } from '../store/toastStore';
import { useUiModeStore } from '../store/uiMode';
import { useVoiceSessionStore } from '../store/voiceSession';
import type { BriefItem, Character, NoteItem } from '../types/db';

export default function HomeDashboard() {
  const navigate = useNavigate();
  const pushToast = useToastStore((s) => s.push);
  const { mode } = useUiModeStore();
  const {
    activeCharacter,
    messages,
    hydrate,
    selectCharacter,
  } = useVoiceSessionStore();

  const [characters, setCharacters] = useState<Character[]>([]);
  const [briefs, setBriefs] = useState<BriefItem[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [rightTab, setRightTab] = useState<'voice' | 'notes'>('voice');
  const [mobileTab, setMobileTab] = useState<'voice' | 'notes' | 'briefs'>('voice');
  const [hubTab, setHubTab] = useState<'visual' | 'gesture'>('visual');
  const [newNoteText, setNewNoteText] = useState('');

  useEffect(() => {
    void hydrate();
    void Promise.all([listCharacters(), listBriefs(), listNotes()]).then(
      ([chars, brfs, nts]) => {
        setCharacters(chars);
        setBriefs(brfs);
        setNotes(nts);
      }
    );
  }, [hydrate]);

  const handleAddNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!newNoteText.trim()) return;
    const saved = await saveNote(newNoteText.trim(), 'Quick Note', 'note');
    setNotes((prev) => [saved, ...prev]);
    setNewNoteText('');
    pushToast('Note saved to telemetry log.', 'success');
  };

  if (mode === 'classic') {
    return (
      <HudShell showVisualHubFooter={false}>
        <div className="max-w-4xl w-full mx-auto flex flex-col gap-gutter-lg py-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-outline pb-gutter-md">
            <div>
              <h1 className="font-headline text-headline-lg text-on-surface uppercase">
                CLASSIC VOICE CONSOLE
              </h1>
              <p className="font-body text-body-md text-on-surface-variant">
                Simplified conversational layout — switch back to HUD anytime.
              </p>
            </div>
            <div className="flex flex-wrap gap-gutter-sm">
              <Link
                to="/memory"
                className="px-gutter-md py-gutter-xs border border-primary text-primary font-label text-label-sm uppercase rounded-sm"
              >
                MEMORY
              </Link>
              <Link
                to="/skills"
                className="px-gutter-md py-gutter-xs border border-skills text-skills font-label text-label-sm uppercase rounded-sm"
              >
                SKILLS
              </Link>
              <Link
                to="/characters"
                className="px-gutter-md py-gutter-xs border border-character text-character font-label text-label-sm uppercase rounded-sm"
              >
                CHARACTER
              </Link>
              <Link
                to="/settings"
                className="px-gutter-md py-gutter-xs border border-setting text-setting font-label text-label-sm uppercase rounded-sm"
              >
                SETTING
              </Link>
            </div>
          </div>

          <HologramPanel
            character={activeCharacter}
            characters={characters}
            onSwitchCharacter={(id) => void selectCharacter(id)}
          />

          <section
            aria-label="Conversation transcript"
            className="bg-surface-container border border-outline rounded-md p-gutter-lg flex flex-col gap-gutter-sm"
          >
            <h2 className="font-headline text-headline-sm text-primary uppercase">TRANSCRIPT</h2>
            {messages.slice(-6).map((m) => (
              <div
                key={m.id}
                className="p-gutter-md bg-surface-container-low border border-outline-variant rounded-sm"
              >
                <span className="font-label text-label-sm text-primary uppercase">
                  {m.character_name || 'YOU'}
                </span>
                <p dir="auto" className="font-body text-body-md text-on-surface mt-1">
                  {m.content}
                </p>
              </div>
            ))}
          </section>
        </div>
      </HudShell>
    );
  }

  return (
    <HudShell
      visualHubTab={hubTab}
      onVisualHubTabChange={(t) => {
        setHubTab(t);
        if (t === 'gesture') navigate('/visual-hub?tab=gesture');
      }}
    >
      {/* DESKTOP 3-COLUMN + NODE RAIL COCKPIT */}
      <div className="hidden lg:grid flex-1 grid-cols-12 gap-gutter-lg items-stretch">
        {/* Left Column: Wireframe Globe + YOUR BRIEFS */}
        <section aria-label="Your Briefs" className="col-span-3 flex flex-col gap-gutter-lg">
          <article className="hud-chamfer flex-1 bg-surface-container/85 border border-outline p-gutter-lg flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
              <Link
                to="/briefs"
                className="font-headline text-headline-sm text-primary uppercase hover:underline"
              >
                YOUR BRIEFS
              </Link>
              <span
                role="status"
                className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-xs bg-primary-container border border-outline text-on-primary-container font-label text-label-sm uppercase"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-primary" aria-hidden="true" />
                <span>LIVE</span>
              </span>
            </header>

            <div className="flex flex-col items-center justify-center py-gutter-md border-b border-outline-variant">
              <div className="relative w-36 h-36 flex items-center justify-center">
                <GlobeWidget size="md" />
              </div>
              <span className="font-label text-label-sm text-on-surface-variant uppercase tabular-nums">
                GLOBAL SYNC // TELEMETRY
              </span>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              {briefs.slice(0, 3).map((brief, idx) => (
                <Link
                  key={brief.id}
                  to="/briefs"
                  className="hud-chamfer-sm block bg-surface-container-low border border-outline hover:border-primary p-gutter-md transition-colors duration-state-change"
                >
                  <header className="flex items-center justify-between gap-gutter-sm mb-gutter-xs">
                    <h3 className="font-title text-title-md text-on-surface">{brief.title}</h3>
                    <span
                      className={`font-label text-label-sm tabular-nums ${
                        idx === 0
                          ? 'text-primary'
                          : idx === 1
                            ? 'text-skills'
                            : 'text-on-surface-variant'
                      }`}
                    >
                      {brief.brief_time
                        ? new Date(brief.brief_time).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'TODAY'}
                    </span>
                  </header>
                  <p className="font-body text-body-md text-on-surface-variant line-clamp-2">
                    {brief.summary}
                  </p>
                </Link>
              ))}
            </div>
          </article>
        </section>

        {/* Four System Nodes + Glowing Connector Lines */}
        <nav aria-label="System nodes" className="col-span-2 flex flex-col justify-center gap-gutter-xl relative">
          <div className="flex items-center gap-gutter-xs">
            <Link
              to="/memory"
              className="hud-chamfer-sm flex-1 flex items-center justify-between px-gutter-md py-gutter-md bg-surface-container border border-primary text-primary hover:bg-primary-container/50 transition-colors duration-state-change"
            >
              <span className="font-label text-label-lg uppercase">MEMORY</span>
              <span className="w-2 h-2 rounded-full bg-primary" aria-hidden="true" />
            </Link>
            <div className="-mr-gutter-lg w-12 h-px bg-primary/80" />
          </div>

          <div className="flex items-center gap-gutter-xs">
            <Link
              to="/skills"
              className="hud-chamfer-sm flex-1 flex items-center justify-between px-gutter-md py-gutter-md bg-surface-container border border-skills text-skills hover:bg-skills-container/50 transition-colors duration-state-change"
            >
              <span className="font-label text-label-lg uppercase">SKILLS</span>
              <span className="w-2 h-2 rounded-full bg-skills" aria-hidden="true" />
            </Link>
            <div className="-mr-gutter-lg w-12 h-px bg-skills/80" />
          </div>

          <div className="flex items-center gap-gutter-xs">
            <Link
              to="/characters"
              className="hud-chamfer-sm flex-1 flex items-center justify-between px-gutter-md py-gutter-md bg-surface-container border border-character text-character hover:bg-character-container/50 transition-colors duration-state-change"
            >
              <span className="font-label text-label-lg uppercase">CHARACTER</span>
              <span className="w-2 h-2 rounded-full bg-character" aria-hidden="true" />
            </Link>
            <div className="-mr-gutter-lg w-12 h-px bg-character/80" />
          </div>

          <div className="flex items-center gap-gutter-xs">
            <Link
              to="/settings"
              className="hud-chamfer-sm flex-1 flex items-center justify-between px-gutter-md py-gutter-md bg-surface-container border border-setting text-setting hover:bg-surface-container-highest transition-colors duration-state-change"
            >
              <span className="font-label text-label-lg uppercase">SETTING</span>
              <span className="w-2 h-2 rounded-full bg-setting" aria-hidden="true" />
            </Link>
            <div className="-mr-gutter-lg w-12 h-px bg-setting/80" />
          </div>

          <Link
            to="/group"
            className="hud-chamfer-sm flex items-center justify-between px-gutter-md py-gutter-sm bg-surface-container-low border border-outline text-on-surface-variant hover:border-primary hover:text-primary font-label text-label-sm uppercase"
          >
            <span>APPLY TO ALL</span>
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              groups
            </span>
          </Link>
        </nav>

        {/* Center Column: Framed Holographic Character Bust & Primary Controls */}
        <section aria-label="Active character core" className="col-span-4 flex flex-col justify-between gap-gutter-md">
          <HologramPanel
            character={activeCharacter}
            characters={characters}
            onSwitchCharacter={(id) => void selectCharacter(id)}
          />
        </section>

        {/* Right Column: VOICE & NOTES Transcript Panel */}
        <section aria-label="Voice and Notes" className="col-span-3 flex flex-col">
          <article className="hud-chamfer flex-1 bg-surface-container/85 border border-outline p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex-1 flex flex-col">
              <div role="tablist" aria-label="Right HUD panel" className="flex items-center border-b border-outline gap-gutter-xs">
                <button
                  role="tab"
                  type="button"
                  aria-selected={rightTab === 'voice'}
                  onClick={() => setRightTab('voice')}
                  className={`flex-1 px-gutter-md py-gutter-sm border-b-2 font-label text-label-lg uppercase tracking-wider ${
                    rightTab === 'voice'
                      ? 'border-primary text-primary bg-primary-container/40'
                      : 'border-transparent text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  VOICE
                </button>
                <button
                  role="tab"
                  type="button"
                  aria-selected={rightTab === 'notes'}
                  onClick={() => setRightTab('notes')}
                  className={`flex-1 px-gutter-md py-gutter-sm border-b-2 font-label text-label-lg uppercase tracking-wider ${
                    rightTab === 'notes'
                      ? 'border-primary text-primary bg-primary-container/40'
                      : 'border-transparent text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  NOTES
                </button>
              </div>

              {rightTab === 'voice' ? (
                <div role="tabpanel" className="flex-1 flex flex-col gap-gutter-md pt-gutter-md overflow-y-auto max-h-[540px]">
                  {messages.slice(-6).map((msg) => (
                    <div
                      key={msg.id}
                      className={`p-gutter-md rounded-sm flex flex-col gap-gutter-xs border ${
                        msg.sender_type === 'user'
                          ? 'bg-surface-container-high border-outline'
                          : 'bg-surface-container-low border-outline-variant'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`font-label text-label-sm uppercase ${
                            msg.sender_type === 'user' ? 'text-skills' : 'text-primary'
                          }`}
                        >
                          {msg.character_name || (msg.sender_type === 'user' ? 'YOU' : 'AIZA')}
                        </span>
                        <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                          {new Date(msg.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p dir="auto" className="font-body text-body-md text-on-surface text-pretty">
                        {msg.content}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div role="tabpanel" className="flex-1 flex flex-col gap-gutter-sm pt-gutter-md">
                  <form onSubmit={handleAddNote} className="flex gap-gutter-xs">
                    <label htmlFor="quick-note-input" className="sr-only">
                      Add quick note
                    </label>
                    <input
                      id="quick-note-input"
                      type="text"
                      value={newNoteText}
                      onChange={(e) => setNewNoteText(e.target.value)}
                      placeholder="Add note..."
                      className="flex-1 px-gutter-sm py-gutter-xs bg-surface-container-low border border-outline rounded-sm font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="px-gutter-sm py-gutter-xs bg-primary text-on-primary font-label text-label-sm uppercase rounded-sm"
                    >
                      ADD
                    </button>
                  </form>

                  {notes.slice(0, 4).map((note, idx) => (
                    <div
                      key={note.id}
                      className="p-gutter-md bg-surface-container-low border border-outline-variant rounded-sm flex flex-col gap-gutter-xs"
                    >
                      <span className="font-label text-label-sm text-primary uppercase">
                        NOTE // 0{idx + 1}
                      </span>
                      <p dir="auto" className="font-body text-body-md text-on-surface">
                        {note.content}
                      </p>
                    </div>
                  ))}

                  <Link
                    to="/memory?tab=notes"
                    className="mt-auto font-label text-label-sm text-primary hover:underline uppercase text-right"
                  >
                    OPEN ALL NOTES →
                  </Link>
                </div>
              )}
            </div>
          </article>
        </section>
      </div>

      {/* MOBILE STACKED HUD LAYOUT */}
      <div className="flex lg:hidden flex-1 flex-col gap-gutter-md">
        <HologramPanel
          character={activeCharacter}
          characters={characters}
          onSwitchCharacter={(id) => void selectCharacter(id)}
        />

        {/* System Nodes as Responsive 3+2 Mobile Grid */}
        <nav aria-label="System nodes mobile" className="grid grid-cols-3 gap-gutter-xs">
          <Link
            to="/memory"
            className="hud-chamfer-sm py-gutter-sm px-gutter-xs bg-surface-container border border-primary text-primary font-label text-label-sm uppercase text-center"
          >
            MEMORY
          </Link>
          <Link
            to="/skills"
            className="hud-chamfer-sm py-gutter-sm px-gutter-xs bg-surface-container border border-skills text-skills font-label text-label-sm uppercase text-center"
          >
            SKILLS
          </Link>
          <Link
            to="/characters"
            className="hud-chamfer-sm py-gutter-sm px-gutter-xs bg-surface-container border border-character text-character font-label text-label-sm uppercase text-center"
          >
            CHARACTER
          </Link>
          <Link
            to="/settings"
            className="hud-chamfer-sm py-gutter-sm px-gutter-xs bg-surface-container border border-setting text-setting font-label text-label-sm uppercase text-center"
          >
            SETTING
          </Link>
          <Link
            to="/group"
            className="col-span-2 hud-chamfer-sm py-gutter-sm px-gutter-xs bg-surface-container-low border border-outline text-on-surface-variant hover:text-primary font-label text-label-sm uppercase text-center"
          >
            APPLY TO ALL
          </Link>
        </nav>

        {/* Tabbed VOICE / NOTES / BRIEFS Panel */}
        <section
          aria-label="Voice, Notes, and Briefs"
          className="flex-1 hud-chamfer bg-surface-container/85 border border-outline p-gutter-md flex flex-col gap-gutter-sm"
        >
          <div role="tablist" aria-label="Mobile HUD panels" className="flex items-center border-b border-outline gap-gutter-xs">
            <button
              role="tab"
              type="button"
              aria-selected={mobileTab === 'voice'}
              onClick={() => setMobileTab('voice')}
              className={`flex-1 py-gutter-xs border-b-2 font-label text-label-md uppercase ${
                mobileTab === 'voice'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-on-surface-variant'
              }`}
            >
              VOICE
            </button>
            <button
              role="tab"
              type="button"
              aria-selected={mobileTab === 'notes'}
              onClick={() => setMobileTab('notes')}
              className={`flex-1 py-gutter-xs border-b-2 font-label text-label-md uppercase ${
                mobileTab === 'notes'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-on-surface-variant'
              }`}
            >
              NOTES
            </button>
            <button
              role="tab"
              type="button"
              aria-selected={mobileTab === 'briefs'}
              onClick={() => setMobileTab('briefs')}
              className={`flex-1 py-gutter-xs border-b-2 font-label text-label-md uppercase ${
                mobileTab === 'briefs'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-on-surface-variant'
              }`}
            >
              BRIEFS
            </button>
          </div>

          {mobileTab === 'voice' && (
            <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
              {messages.slice(-4).map((msg) => (
                <div
                  key={msg.id}
                  className={`p-gutter-sm rounded-sm border ${
                    msg.sender_type === 'user'
                      ? 'bg-surface-container-high border-outline'
                      : 'bg-surface-container-low border-outline-variant'
                  }`}
                >
                  <div className="flex items-center justify-between mb-gutter-xs">
                    <span
                      className={`font-label text-label-sm uppercase ${
                        msg.sender_type === 'user' ? 'text-skills' : 'text-primary'
                      }`}
                    >
                      {msg.character_name || 'YOU'}
                    </span>
                    <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                      {new Date(msg.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p dir="auto" className="font-body text-body-md text-on-surface">
                    {msg.content}
                  </p>
                </div>
              ))}
            </div>
          )}

          {mobileTab === 'notes' && (
            <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
              {notes.slice(0, 3).map((note, idx) => (
                <div
                  key={note.id}
                  className="p-gutter-sm bg-surface-container-low border border-outline-variant rounded-sm"
                >
                  <span className="font-label text-label-sm text-primary uppercase">
                    NOTE // 0{idx + 1}
                  </span>
                  <p dir="auto" className="font-body text-body-md text-on-surface">
                    {note.content}
                  </p>
                </div>
              ))}
            </div>
          )}

          {mobileTab === 'briefs' && (
            <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
              {briefs.slice(0, 2).map((b) => (
                <Link
                  key={b.id}
                  to="/briefs"
                  className="flex items-center gap-gutter-md p-gutter-sm bg-surface-container-low border border-outline-variant rounded-sm"
                >
                  <GlobeWidget size="sm" />
                  <div>
                    <h3 className="font-title text-title-md text-on-surface">{b.title}</h3>
                    <p className="font-body text-body-md text-on-surface-variant">{b.summary}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </HudShell>
  );
}
