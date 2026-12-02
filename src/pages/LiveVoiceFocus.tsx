import { useEffect, useState } from 'react';
import { HologramPanel } from '../components/hud/HologramPanel';
import { HudShell } from '../components/hud/HudShell';
import { listCharacters } from '../services/dataService';
import { useVoiceSessionStore } from '../store/voiceSession';
import type { Character } from '../types/db';

export default function LiveVoiceFocus() {
  const { activeCharacter, hydrate, selectCharacter, messages } = useVoiceSessionStore();
  const [characters, setCharacters] = useState<Character[]>([]);

  useEffect(() => {
    void hydrate();
    void listCharacters().then(setCharacters);
  }, [hydrate]);

  return (
    <HudShell breadcrumb="/ LIVE FOCUS" backTo="/">
      <div className="max-w-5xl w-full mx-auto flex-1 flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-outline pb-gutter-sm">
          <h1 className="font-headline text-headline-md text-primary uppercase">
            LIVE VOICE FOCUS
          </h1>
          {/* Quick-switch character strip */}
          <div className="flex items-center gap-gutter-sm overflow-x-auto pb-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-variant uppercase shrink-0">
              QUICK SWITCH:
            </span>
          {characters.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => void selectCharacter(c.id)}
              className={`hud-chamfer-sm px-gutter-md py-gutter-xs border font-label text-label-sm uppercase whitespace-nowrap shrink-0 transition-colors duration-state-change ${
                activeCharacter?.id === c.id
                  ? 'bg-primary-container border-primary text-primary'
                  : 'bg-surface-container border-outline text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {c.name}
            </button>
          ))}
          </div>
        </div>

        <section className="flex flex-col gap-gutter-sm" aria-label="Choose a live teacher">
          <div className="flex items-end justify-between gap-gutter-sm">
            <div>
              <h2 className="font-label text-label-md text-primary uppercase">LIVE TEACHERS</h2>
              <p className="font-body text-body-sm text-on-surface-variant">Choose a subject teacher, then hold the mic to ask your question.</p>
            </div>
            <span className="font-label text-label-xs text-on-surface-variant uppercase">5 SUBJECTS</span>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-gutter-sm">
            {characters.filter((c) => c.id.includes('char-teacher-')).map((teacher) => {
              const subject = ({
                'char-teacher-english': 'ENGLISH',
                'char-teacher-math': 'MATHS',
                'char-teacher-science': 'SCIENCE',
                'char-teacher-urdu': 'URDU',
                'char-teacher-general': 'GENERAL KNOWLEDGE',
              } as Record<string, string>)[teacher.id.replace(/^.*(char-teacher-[a-z]+).*$/, '$1')] || 'TEACHER';
              const selected = activeCharacter?.id === teacher.id;
              return (
                <button
                  key={teacher.id}
                  type="button"
                  onClick={() => void selectCharacter(teacher.id)}
                  aria-pressed={selected}
                  className={`hud-chamfer-sm min-w-0 p-gutter-sm border text-left transition-colors ${selected ? 'bg-primary-container border-primary text-primary' : 'bg-surface-container border-outline text-on-surface hover:border-primary'}`}
                >
                  <span className="block font-label text-label-xs uppercase text-on-surface-variant">{subject}</span>
                  <span className="block font-label text-label-md uppercase mt-1 truncate">{teacher.name}</span>
                  <span className="block font-body text-body-xs text-on-surface-variant mt-1 line-clamp-2">{teacher.description}</span>
                  <span className="block font-label text-label-xs uppercase mt-2">{selected ? '● SELECTED' : 'SELECT TEACHER'}</span>
                </button>
              );
            })}
          </div>
        </section>

        <HologramPanel
          character={activeCharacter}
          characters={characters}
          onSwitchCharacter={(id) => void selectCharacter(id)}
          focusMode
        />

        {/* Recent live lines */}
        <section
          aria-label="Live captions history"
          className="hud-chamfer-sm bg-surface-container/80 border border-outline p-gutter-md flex flex-col gap-gutter-sm"
        >
          <h2 className="font-label text-label-sm text-primary uppercase">RECENT CAPTIONS</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm">
            {messages.slice(-4).map((m) => (
              <div
                key={m.id}
                className="p-gutter-sm bg-surface-container-low border border-outline-variant rounded-sm"
              >
                <span
                  className={`font-label text-label-sm uppercase ${
                    m.sender_type === 'user' ? 'text-skills' : 'text-primary'
                  }`}
                >
                  {m.character_name || 'YOU'}
                </span>
                <p dir="auto" className="font-body text-body-md text-on-surface mt-0.5">
                  {m.content}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </HudShell>
  );
}
