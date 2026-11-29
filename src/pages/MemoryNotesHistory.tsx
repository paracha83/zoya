import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { HudShell } from '../components/hud/HudShell';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import {
  addMemory,
  clearAllMemories,
  deleteConversation,
  deleteMemory,
  deleteNote,
  getUserSettings,
  listConversations,
  listMemories,
  listMessages,
  listNotes,
  saveNote,
  updateMemory,
  updateUserSettings,
} from '../services/dataService';
import { useToastStore } from '../store/toastStore';
import { useVoiceSessionStore } from '../store/voiceSession';
import type {
  Conversation,
  MemoryCategory,
  MemoryItem,
  Message,
  NoteItem,
  NoteKind,
} from '../types/db';

const MEMORY_CATEGORIES: MemoryCategory[] = ['like', 'dislike', 'habit', 'fact', 'other'];

export default function MemoryNotesHistory() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const pushToast = useToastStore((s) => s.push);
  const { loadConversation, speakText, activeCharacter } = useVoiceSessionStore();

  const initialTab =
    params.get('tab') === 'notes'
      ? 'notes'
      : params.get('tab') === 'history'
        ? 'history'
        : 'memories';

  const [tab, setTab] = useState<'memories' | 'notes' | 'history'>(initialTab);
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [learnAuto, setLearnAuto] = useState(true);

  const [newMemCat, setNewMemCat] = useState<MemoryCategory>('fact');
  const [newMemText, setNewMemText] = useState('');
  const [editingMem, setEditingMem] = useState<MemoryItem | null>(null);
  const [clearModalOpen, setClearModalOpen] = useState(false);

  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [newNoteContent, setNewNoteContent] = useState('');
  const [newNoteKind, setNewNoteKind] = useState<NoteKind>('note');

  const [historySearch, setHistorySearch] = useState('');
  const [selectedConv, setSelectedConv] = useState<Conversation | null>(null);
  const [selectedMessages, setSelectedMessages] = useState<Message[]>([]);

  const loadAll = async () => {
    const [mems, nts, convs, settings] = await Promise.all([
      listMemories(),
      listNotes(),
      listConversations(),
      getUserSettings(),
    ]);
    setMemories(mems);
    setNotes(nts);
    setConversations(convs);
    setLearnAuto(settings.learn_automatically);
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleToggleLearn = async () => {
    const next = !learnAuto;
    setLearnAuto(next);
    await updateUserSettings({ learn_automatically: next });
    pushToast(`Auto-learn memory ${next ? 'enabled' : 'paused'}.`, 'info');
  };

  const handleAddMemory = async (e: FormEvent) => {
    e.preventDefault();
    if (!newMemText.trim()) return;
    await addMemory(newMemCat, newMemText.trim(), 'manual');
    setNewMemText('');
    await loadAll();
    pushToast('Memory added.', 'success');
  };

  const handleSaveEditMemory = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingMem) return;
    await updateMemory(editingMem.id, editingMem.content, editingMem.category);
    setEditingMem(null);
    await loadAll();
    pushToast('Memory updated.', 'success');
  };

  const handleClearAll = async () => {
    await clearAllMemories();
    setClearModalOpen(false);
    await loadAll();
    pushToast('All memories cleared.', 'info');
  };

  const handleAddNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!newNoteContent.trim()) return;
    await saveNote(newNoteContent.trim(), newNoteTitle.trim() || null, newNoteKind);
    setNewNoteTitle('');
    setNewNoteContent('');
    await loadAll();
    pushToast('Note saved.', 'success');
  };

  const openConversation = async (c: Conversation) => {
    setSelectedConv(c);
    setSelectedMessages(await listMessages(c.id));
  };

  const handleExportConv = (conv: Conversation, msgs: Message[]) => {
    const text = msgs
      .map((m) => `[${m.character_name || m.sender_type}] ${m.content}`)
      .join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(conv.title || conv.id).toLowerCase().replace(/\s+/g, '-')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredConversations = conversations.filter((c) => {
    if (!historySearch.trim()) return true;
    const q = historySearch.toLowerCase();
    return (
      (c.title ?? '').toLowerCase().includes(q) ||
      (c.summary ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <HudShell breadcrumb="MEMORY / NOTES & HISTORY" backTo="/">
      <div className="max-w-6xl w-full mx-auto flex-1 flex flex-col gap-gutter-lg">
        {/* Header & Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-outline pb-gutter-md">
          <div>
            <h1 className="font-display text-display-lg-mobile lg:text-headline-lg text-primary uppercase">
              MEMORY, NOTES &amp; HISTORY
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Personal facts learned by the assistant, pinned notes, and searchable past transcripts.
            </p>
          </div>

          <div role="tablist" className="flex items-center gap-gutter-xs">
            {(['memories', 'notes', 'history'] as const).map((t) => (
              <button
                key={t}
                role="tab"
                type="button"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`hud-chamfer-sm px-gutter-md py-gutter-xs border font-label text-label-md uppercase ${
                  tab === t
                    ? 'bg-primary-container border-primary text-primary'
                    : 'bg-surface-container border-outline text-on-surface-variant'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* MEMORIES TAB */}
        {tab === 'memories' && (
          <div className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <label className="inline-flex items-center gap-gutter-sm cursor-pointer font-label text-label-md text-primary uppercase">
                <input
                  type="checkbox"
                  checked={learnAuto}
                  onChange={() => void handleToggleLearn()}
                  className="rounded-xs border-outline bg-surface-container-low text-primary"
                />
                <span>Learn automatically from conversations</span>
              </label>

              <button
                type="button"
                onClick={() => setClearModalOpen(true)}
                className="px-gutter-md py-gutter-xs border border-character text-character hover:bg-character-container rounded-sm font-label text-label-sm uppercase"
              >
                CLEAR ALL MEMORY
              </button>
            </div>

            <form
              onSubmit={handleAddMemory}
              className="hud-chamfer-sm bg-surface-container/90 border border-outline p-gutter-md flex flex-wrap gap-gutter-sm"
            >
              <select
                aria-label="Memory category"
                value={newMemCat}
                onChange={(e) => setNewMemCat(e.target.value as MemoryCategory)}
                className="px-gutter-sm py-gutter-xs bg-surface-container-low border border-outline rounded-sm font-label text-label-sm text-primary uppercase"
              >
                {MEMORY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="text"
                aria-label="New memory fact"
                value={newMemText}
                onChange={(e) => setNewMemText(e.target.value)}
                placeholder="Add a personal preference, habit, or important fact…"
                className="flex-1 min-w-[200px] px-gutter-md py-gutter-xs bg-surface-container-low border border-outline rounded-sm font-body text-body-md text-on-surface"
              />
              <button
                type="submit"
                className="px-gutter-lg py-gutter-xs bg-primary text-on-primary font-label text-label-sm uppercase rounded-sm"
              >
                ADD MEMORY
              </button>
            </form>

            {memories.length === 0 ? (
              <EmptyState icon="psychology" message="No stored memories yet." />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                {memories.map((m) => (
                  <article
                    key={m.id}
                    className="hud-chamfer-sm bg-surface-container/90 border border-outline p-gutter-md flex flex-col justify-between gap-gutter-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-sm text-primary uppercase">
                        {m.category} · {m.source}
                      </span>
                      <div className="flex items-center gap-gutter-xs">
                        <button
                          type="button"
                          onClick={() => setEditingMem(m)}
                          className="font-label text-label-sm text-primary hover:underline uppercase"
                        >
                          EDIT
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteMemory(m.id).then(loadAll)}
                          className="font-label text-label-sm text-character hover:underline uppercase"
                        >
                          DELETE
                        </button>
                      </div>
                    </div>
                    <p dir="auto" className="font-body text-body-md text-on-surface">
                      {m.content}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* NOTES TAB */}
        {tab === 'notes' && (
          <div className="flex flex-col gap-gutter-md">
            <form
              onSubmit={handleAddNote}
              className="hud-chamfer-sm bg-surface-container/90 border border-outline p-gutter-md flex flex-col gap-gutter-sm"
            >
              <div className="flex flex-wrap gap-gutter-sm">
                <input
                  type="text"
                  aria-label="Note title"
                  value={newNoteTitle}
                  onChange={(e) => setNewNoteTitle(e.target.value)}
                  placeholder="Title (optional)"
                  className="flex-1 min-w-[180px] px-gutter-sm py-gutter-xs bg-surface-container-low border border-outline rounded-sm font-body text-body-md text-on-surface"
                />
                <select
                  aria-label="Note kind"
                  value={newNoteKind}
                  onChange={(e) => setNewNoteKind(e.target.value as NoteKind)}
                  className="px-gutter-sm py-gutter-xs bg-surface-container-low border border-outline rounded-sm font-label text-label-sm text-primary uppercase"
                >
                  <option value="note">NOTE</option>
                  <option value="pinned">PINNED</option>
                  <option value="idea">IDEA</option>
                </select>
              </div>
              <div className="flex gap-gutter-sm">
                <input
                  type="text"
                  aria-label="Note content"
                  value={newNoteContent}
                  onChange={(e) => setNewNoteContent(e.target.value)}
                  placeholder="Write a note or idea…"
                  className="flex-1 px-gutter-sm py-gutter-xs bg-surface-container-low border border-outline rounded-sm font-body text-body-md text-on-surface"
                />
                <button
                  type="submit"
                  className="px-gutter-lg py-gutter-xs bg-primary text-on-primary font-label text-label-sm uppercase rounded-sm"
                >
                  SAVE NOTE
                </button>
              </div>
            </form>

            {notes.length === 0 ? (
              <EmptyState icon="note" message="No notes saved yet." />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                {notes.map((n) => (
                  <article
                    key={n.id}
                    className="hud-chamfer-sm bg-surface-container/90 border border-outline p-gutter-md flex flex-col gap-gutter-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-sm text-primary uppercase">
                        {n.kind} {n.title ? `· ${n.title}` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => void deleteNote(n.id).then(loadAll)}
                        className="font-label text-label-sm text-character hover:underline uppercase"
                      >
                        DELETE
                      </button>
                    </div>
                    <p dir="auto" className="font-body text-body-md text-on-surface">
                      {n.content}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* HISTORY TAB */}
        {tab === 'history' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
            <div className="lg:col-span-5 flex flex-col gap-gutter-sm">
              <input
                type="search"
                aria-label="Search conversation history"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search past conversations…"
                className="px-gutter-md py-gutter-sm bg-surface-container border border-outline rounded-sm font-body text-body-md text-on-surface"
              />
              {filteredConversations.length === 0 ? (
                <EmptyState icon="history" message="No matching conversations found." />
              ) : (
                filteredConversations.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => void openConversation(c)}
                    className={`hud-chamfer-sm text-left p-gutter-md border flex flex-col gap-gutter-xs ${
                      selectedConv?.id === c.id
                        ? 'bg-primary-container/30 border-primary'
                        : 'bg-surface-container/90 border-outline hover:border-primary'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-title text-title-md text-on-surface">
                        {c.title || 'Voice Session'}
                      </span>
                      <span className="font-label text-label-sm text-primary uppercase">
                        {c.mode}
                      </span>
                    </div>
                    <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                      {new Date(c.started_at).toLocaleDateString()}
                    </span>
                  </button>
                ))
              )}
            </div>

            <section className="lg:col-span-7 hud-chamfer bg-surface-container/90 border border-outline p-gutter-lg flex flex-col gap-gutter-md">
              {selectedConv ? (
                <>
                  <header className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
                    <h2 className="font-headline text-headline-sm text-primary uppercase">
                      {selectedConv.title || 'TRANSCRIPT'}
                    </h2>
                    <div className="flex flex-wrap items-center gap-gutter-xs">
                      <button
                        type="button"
                        onClick={() => {
                          const allText = selectedMessages.map((m) => m.content).join('. ');
                          speakText(allText, activeCharacter, activeCharacter?.default_emotion);
                          pushToast('Replaying transcript audio.', 'info');
                        }}
                        className="px-gutter-sm py-gutter-xs border border-primary text-primary rounded-sm font-label text-label-sm uppercase"
                      >
                        REPLAY
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportConv(selectedConv, selectedMessages)}
                        className="px-gutter-sm py-gutter-xs border border-outline text-on-surface rounded-sm font-label text-label-sm uppercase"
                      >
                        EXPORT
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await loadConversation(selectedConv.id);
                          navigate(selectedConv.mode === 'group' ? '/group' : '/live');
                        }}
                        className="px-gutter-sm py-gutter-xs bg-primary text-on-primary rounded-sm font-label text-label-sm uppercase"
                      >
                        CONTINUE
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteConversation(selectedConv.id);
                          setSelectedConv(null);
                          setSelectedMessages([]);
                          await loadAll();
                          pushToast('Conversation deleted.', 'info');
                        }}
                        className="px-gutter-sm py-gutter-xs border border-character text-character rounded-sm font-label text-label-sm uppercase"
                      >
                        DELETE
                      </button>
                    </div>
                  </header>
                  <div className="flex flex-col gap-gutter-sm max-h-96 overflow-y-auto">
                    {selectedMessages.map((m) => (
                      <div
                        key={m.id}
                        className="p-gutter-sm bg-surface-container-low border border-outline-variant rounded-sm"
                      >
                        <span className="font-label text-label-sm text-primary uppercase">
                          {m.character_name || m.sender_type}
                        </span>
                        <p dir="auto" className="font-body text-body-md text-on-surface">
                          {m.content}
                        </p>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="font-body text-body-md text-on-surface-variant">
                  Select a conversation on the left to read transcript, replay, export, or continue.
                </p>
              )}
            </section>
          </div>
        )}
      </div>

      {/* Edit Memory Modal */}
      <Modal
        open={Boolean(editingMem)}
        title="Edit Memory"
        onClose={() => setEditingMem(null)}
      >
        {editingMem && (
          <form onSubmit={handleSaveEditMemory} className="flex flex-col gap-gutter-md">
            <select
              value={editingMem.category}
              onChange={(e) =>
                setEditingMem({ ...editingMem, category: e.target.value as MemoryCategory })
              }
              className="px-gutter-sm py-gutter-xs bg-surface-container-low border border-outline rounded-sm font-label text-label-sm text-primary uppercase"
            >
              {MEMORY_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <textarea
              rows={3}
              value={editingMem.content}
              onChange={(e) => setEditingMem({ ...editingMem, content: e.target.value })}
              className="p-gutter-sm bg-surface-container-low border border-outline rounded-sm font-body text-body-md text-on-surface"
            />
            <div className="flex justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setEditingMem(null)}
                className="px-gutter-md py-gutter-xs border border-outline text-on-surface rounded-sm font-label text-label-sm uppercase"
              >
                CANCEL
              </button>
              <button
                type="submit"
                className="px-gutter-md py-gutter-xs bg-primary text-on-primary rounded-sm font-label text-label-sm uppercase"
              >
                SAVE
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Clear All Confirm */}
      <Modal
        open={clearModalOpen}
        title="Clear All Memory"
        accent="character"
        onClose={() => setClearModalOpen(false)}
      >
        <div className="flex flex-col gap-gutter-md">
          <p className="font-body text-body-md text-on-surface">
            This will permanently delete every stored memory item. Are you sure?
          </p>
          <div className="flex justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={() => setClearModalOpen(false)}
              className="px-gutter-md py-gutter-xs border border-outline text-on-surface rounded-sm font-label text-label-sm uppercase"
            >
              CANCEL
            </button>
            <button
              type="button"
              onClick={() => void handleClearAll()}
              className="px-gutter-md py-gutter-xs bg-character text-on-character rounded-sm font-label text-label-sm uppercase"
            >
              CLEAR ALL
            </button>
          </div>
        </div>
      </Modal>
    </HudShell>
  );
}
