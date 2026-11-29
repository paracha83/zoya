import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HudShell } from '../components/hud/HudShell';
import { EmptyState, HudSkeleton } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import {
  deleteCharacters,
  listCharacters,
  listVoices,
  saveCharacter,
} from '../services/dataService';
import { HOLOGRAM_IMAGES } from '../services/mockStore';
import { useToastStore } from '../store/toastStore';
import { useVoiceSessionStore } from '../store/voiceSession';
import type { Character, VoicePreset } from '../types/db';

type FilterChip = 'ALL' | 'FAVORITES' | 'CUSTOM' | 'DEFAULT';

export default function CharactersLibrary() {
  const navigate = useNavigate();
  const pushToast = useToastStore((s) => s.push);
  const { speakText, selectCharacter } = useVoiceSessionStore();

  const [characters, setCharacters] = useState<Character[]>([]);
  const [voices, setVoices] = useState<VoicePreset[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterChip>('ALL');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    const [chars, vs] = await Promise.all([listCharacters(), listVoices()]);
    setCharacters(chars);
    setVoices(vs);
    setLoading(false);
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const voiceMap = new Map(voices.map((v) => [v.id, v.name]));

  const filtered = characters.filter((c) => {
    if (filter === 'FAVORITES' && !c.is_favorite) return false;
    if (filter === 'CUSTOM' && c.is_default) return false;
    if (filter === 'DEFAULT' && !c.is_default) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        (c.description ?? '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleFavorite = async (char: Character) => {
    await saveCharacter({ ...char, is_favorite: !char.is_favorite });
    await loadAll();
  };

  const handleBulkDelete = async () => {
    await deleteCharacters(selectedIds);
    setSelectedIds([]);
    setConfirmDeleteOpen(false);
    await loadAll();
    pushToast('Selected characters deleted.', 'success');
  };

  const handleApplyToAll = () => {
    const ids = selectedIds.length > 0 ? selectedIds : characters.map((c) => c.id);
    navigate(`/group?ids=${encodeURIComponent(ids.join(','))}`);
  };

  return (
    <HudShell breadcrumb="CHARACTER / LIBRARY" backTo="/">
      <div className="max-w-6xl w-full mx-auto flex-1 flex flex-col gap-gutter-lg">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-outline pb-gutter-md">
          <div>
            <h1 className="font-display text-display-lg-mobile lg:text-headline-lg text-character uppercase">
              CHARACTERS LIBRARY
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Manage original Hinglish &amp; Urdu voice personas, favorites, and group turn rosters.
            </p>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={handleApplyToAll}
              className="hud-chamfer-sm px-gutter-md py-gutter-sm bg-surface-container-high border border-primary text-primary hover:bg-primary-container font-label text-label-md uppercase whitespace-nowrap shrink-0"
            >
              GROUP MODE
            </button>
            <Link
              to="/characters/new"
              className="hud-chamfer-sm inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm bg-character text-on-character font-label text-label-md uppercase whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                add
              </span>
              <span>CREATE CHARACTER</span>
            </Link>
          </div>
        </div>

        {/* Search & Filter Chips */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <label htmlFor="char-search" className="sr-only">
              Search characters
            </label>
            <input
              id="char-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search characters by name or trait…"
              className="w-full px-gutter-md py-gutter-sm bg-surface-container border border-outline focus:border-character focus:outline-none rounded-sm font-body text-body-md text-on-surface"
            />
          </div>

          <div className="flex flex-wrap items-center gap-gutter-xs" role="group" aria-label="Filter characters">
            {(['ALL', 'FAVORITES', 'CUSTOM', 'DEFAULT'] as FilterChip[]).map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setFilter(chip)}
                aria-pressed={filter === chip}
                className={`px-gutter-md py-gutter-xs rounded-sm border font-label text-label-sm uppercase whitespace-nowrap shrink-0 ${
                  filter === chip
                    ? 'bg-character-container border-character text-on-character-container'
                    : 'bg-surface-container border-outline text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {chip}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <HudSkeleton rows={3} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="face"
            message="No characters match your filter yet."
            action={
              <Link
                to="/characters/new"
                className="hud-chamfer-sm px-gutter-lg py-gutter-sm bg-character text-on-character font-label text-label-md uppercase"
              >
                CREATE CHARACTER
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-lg pb-16">
            {filtered.map((char) => {
              const isSelected = selectedIds.includes(char.id);
              const imgSrc =
                char.avatar_path || HOLOGRAM_IMAGES[char.hologram_style] || HOLOGRAM_IMAGES['cyan-bust'];

              return (
                <article
                  key={char.id}
                  className={`hud-chamfer bg-surface-container/90 border p-gutter-md flex flex-col gap-gutter-md transition-colors duration-state-change ${
                    isSelected ? 'border-primary bg-primary-container/20' : 'border-outline hover:border-character/70'
                  }`}
                >
                  <div className="flex items-start gap-gutter-md">
                    <Link
                      to={`/characters/${char.id}`}
                      className="w-20 h-24 shrink-0 border border-outline bg-surface-container-low overflow-hidden"
                    >
                      <img
                        src={imgSrc}
                        alt={char.name}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </Link>

                    <div className="flex-1 min-w-0 flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between gap-gutter-xs">
                        <Link
                          to={`/characters/${char.id}`}
                          className="font-headline text-headline-sm text-on-surface hover:text-primary truncate"
                        >
                          {char.name}
                        </Link>
                        <div className="flex items-center gap-gutter-xs shrink-0">
                          <button
                            type="button"
                            onClick={() => void toggleFavorite(char)}
                            aria-label={`Favorite ${char.name}`}
                            aria-pressed={char.is_favorite}
                            className={`w-7 h-7 inline-flex items-center justify-center rounded-sm border ${
                              char.is_favorite
                                ? 'border-warning text-warning bg-warning/10'
                                : 'border-outline text-on-surface-variant'
                            }`}
                          >
                            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                              star
                            </span>
                          </button>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelect(char.id)}
                            aria-label={`Select ${char.name} for batch action`}
                            className="w-4 h-4 rounded-xs border-outline bg-surface-container-low text-primary"
                          />
                        </div>
                      </div>

                      <p className="font-body text-body-md text-on-surface-variant line-clamp-2">
                        {char.description || 'Custom personal assistant persona.'}
                      </p>

                      <span className="font-label text-label-sm text-primary uppercase">
                        {voiceMap.get(char.voice_id ?? '') || 'Calm Narrator'} · {char.default_emotion}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
                    <button
                      type="button"
                      onClick={() => {
                        speakText(
                          char.greeting || `Assalam-o-Alaikum, main ${char.name} hoon.`,
                          char,
                          char.default_emotion
                        );
                        pushToast(`Playing sample for ${char.name}`, 'info');
                      }}
                      className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-low border border-outline text-on-surface hover:border-primary font-label text-label-sm uppercase"
                    >
                      <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                        play_arrow
                      </span>
                      <span>SAMPLE</span>
                    </button>

                    <div className="flex items-center gap-gutter-xs">
                      <button
                        type="button"
                        onClick={async () => {
                          await selectCharacter(char.id);
                          navigate('/');
                        }}
                        className="px-gutter-sm py-gutter-xs rounded-sm bg-primary-container border border-primary text-primary font-label text-label-sm uppercase"
                      >
                        ACTIVATE
                      </button>
                      <Link
                        to={`/characters/${char.id}`}
                        className="px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-high border border-outline text-on-surface hover:border-primary font-label text-label-sm uppercase"
                      >
                        EDIT
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Multi-select Bottom Action Bar */}
        {selectedIds.length > 0 && (
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 hud-chamfer bg-surface-container-high border border-primary px-gutter-lg py-gutter-sm flex items-center gap-gutter-md">
            <span className="font-label text-label-md text-primary uppercase tabular-nums">
              {selectedIds.length} SELECTED
            </span>
            <button
              type="button"
              onClick={handleApplyToAll}
              className="px-gutter-md py-gutter-xs bg-primary text-on-primary font-label text-label-sm uppercase rounded-sm whitespace-nowrap shrink-0"
            >
              APPLY TO ALL
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="px-gutter-md py-gutter-xs bg-character text-on-character font-label text-label-sm uppercase rounded-sm whitespace-nowrap shrink-0"
            >
              DELETE
            </button>
          </div>
        )}
      </div>

      <Modal
        open={confirmDeleteOpen}
        title="Delete Characters"
        accent="character"
        onClose={() => setConfirmDeleteOpen(false)}
      >
        <div className="flex flex-col gap-gutter-md">
          <p className="font-body text-body-md text-on-surface">
            Delete {selectedIds.length} selected character(s)? Past conversation transcripts will keep their character name snapshot.
          </p>
          <div className="flex justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(false)}
              className="px-gutter-md py-gutter-xs border border-outline text-on-surface rounded-sm font-label text-label-sm uppercase"
            >
              CANCEL
            </button>
            <button
              type="button"
              onClick={() => void handleBulkDelete()}
              className="px-gutter-md py-gutter-xs bg-character text-on-character rounded-sm font-label text-label-sm uppercase"
            >
              CONFIRM DELETE
            </button>
          </div>
        </div>
      </Modal>
    </HudShell>
  );
}
