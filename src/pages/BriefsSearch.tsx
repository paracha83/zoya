import { useEffect, useState, type FormEvent } from 'react';
import { GlobeWidget } from '../components/hud/GlobeWidget';
import { HudShell } from '../components/hud/HudShell';
import { EmptyState, HudSkeleton } from '../components/ui/EmptyState';
import { getAiProvider } from '../services/ai';
import {
  addBriefTopic,
  addMemory,
  listBriefTopics,
  listBriefs,
  listSearchHistory,
  recordSearchHistory,
  removeBriefTopic,
} from '../services/dataService';
import { useToastStore } from '../store/toastStore';
import { useUiModeStore } from '../store/uiMode';
import { useVoiceSessionStore } from '../store/voiceSession';
import type { BriefItem, BriefTopic, SearchHistoryItem, SearchSource } from '../types/db';
import { supabase } from '../lib/supabase';
import { env } from '../lib/env';

export default function BriefsSearch() {
  const pushToast = useToastStore((s) => s.push);
  const { thinkingMode, toggleThinkingMode, liveGeminiMode } = useUiModeStore();
  const { activeCharacter, speakText } = useVoiceSessionStore();

  const [topics, setTopics] = useState<BriefTopic[]>([]);
  const [briefs, setBriefs] = useState<BriefItem[]>([]);
  const [history, setHistory] = useState<SearchHistoryItem[]>([]);
  const [newTopic, setNewTopic] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [answer, setAnswer] = useState<{
    query: string;
    summary: string;
    sources: SearchSource[];
  } | null>(null);

  const loadAll = async () => {
    const [tps, brfs, hist] = await Promise.all([
      listBriefTopics(),
      listBriefs(),
      listSearchHistory(),
    ]);
    setTopics(tps);
    setBriefs(brfs);
    setHistory(hist);
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleAddTopic = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTopic.trim()) return;
    await addBriefTopic(newTopic.trim());
    setNewTopic('');
    await loadAll();
    pushToast('Topic added to Daily Briefs.', 'success');
  };

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const provider = getAiProvider(liveGeminiMode);
      const res = await provider.search(q, thinkingMode);
      setAnswer({ query: q, summary: res.summary, sources: res.sources });
      await recordSearchHistory(q, res.summary, res.sources);
      setHistory(await listSearchHistory());
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateBriefs = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const session = supabase ? (await supabase.auth.getSession()).data.session : null;
      if (!session?.access_token) throw new Error('Sign in to generate daily briefs.');
      const res = await fetch(`${env.VITE_API_BASE_URL}/briefs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ topics: topics.map((t) => t.topic) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || `Brief generation failed (${res.status})`);
      const generated = Array.isArray(data.briefs) ? data.briefs : [];
      if (!generated.length) throw new Error('No briefs were returned.');
      await addBriefItems(generated.map((b: any) => ({
        topic: String(b.topic || ''),
        title: String(b.title || 'Daily brief'),
        summary: String(b.summary || ''),
        source_name: b.source_name ? String(b.source_name) : null,
        source_url: b.source_url ? String(b.source_url) : null,
        category: b.category ? String(b.category) : null,
        brief_time: new Date().toISOString(),
      })));
      await loadAll();
      pushToast(`Generated ${generated.length} daily briefs.`, 'success');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Brief generation failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToMemory = async () => {
    if (!answer) return;
    await addMemory('fact', `${answer.query}: ${answer.summary}`, 'search');
    pushToast('Saved search insight to Memory.', 'success');
  };

  return (
    <HudShell breadcrumb="EXPLORE / BRIEFS & SEARCH" backTo="/">
      <div className="max-w-6xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left: Globe + Topics + Briefs */}
        <aside className="lg:col-span-4 hud-chamfer bg-surface-container/90 border border-outline p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-center gap-gutter-md border-b border-outline-variant pb-gutter-md">
            <GlobeWidget size="sm" />
            <div>
              <h1 className="font-headline text-headline-sm text-primary uppercase">YOUR BRIEFS</h1>
              <p className="font-body text-body-md text-on-surface-variant">
                Tracked personal topics &amp; updates.
              </p>
            </div>
          </div>

          <form onSubmit={handleAddTopic} className="flex gap-gutter-xs">
            <input
              type="text"
              aria-label="Add brief topic"
              value={newTopic}
              onChange={(e) => setNewTopic(e.target.value)}
              placeholder="Add topic…"
              className="flex-1 px-gutter-sm py-gutter-xs bg-surface-container-low border border-outline rounded-sm font-body text-body-md text-on-surface"
            />
            <button
              type="submit"
              className="px-gutter-md py-gutter-xs bg-primary text-on-primary font-label text-label-sm uppercase rounded-sm"
            >
              ADD
            </button>
          </form>

          <div className="flex flex-wrap gap-gutter-xs">
            {topics.map((t) => (
              <span
                key={t.id}
                className="inline-flex items-center gap-gutter-xs px-gutter-sm py-0.5 bg-primary-container/50 border border-primary/40 rounded-xs font-label text-label-sm text-on-primary-container"
              >
                <span>{t.topic}</span>
                <button
                  type="button"
                  aria-label={`Remove topic ${t.topic}`}
                  onClick={() => void removeBriefTopic(t.id).then(loadAll)}
                  className="hover:text-character"
                >
                  ×
                </button>
              </span>
            ))}
          </div>

          <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
            <button type="button" onClick={() => void handleGenerateBriefs()} disabled={loading || topics.length === 0} className="w-full px-gutter-md py-gutter-sm bg-primary text-on-primary font-label text-label-sm uppercase disabled:opacity-50">
              {loading ? 'GENERATING…' : 'GENERATE DAILY BRIEFS'}
            </button>
            {briefs.map((b) => (
              <div
                key={b.id}
                className="p-gutter-md bg-surface-container-low border border-outline-variant rounded-sm flex flex-col gap-gutter-xs"
              >
                <div className="flex items-center justify-between gap-gutter-sm">
                  <h2 className="font-title text-title-md text-on-surface">{b.title}</h2>
                  <span className="font-label text-label-sm text-primary uppercase">
                    {b.source_name || b.category}
                  </span>
                </div>
                <p className="font-body text-body-md text-on-surface-variant">{b.summary}</p>
              </div>
            ))}
          </div>
        </aside>

        {/* Right: Web Search + AI Summary + Citations */}
        <section className="lg:col-span-8 flex flex-col gap-gutter-lg">
          <form
            onSubmit={handleSearch}
            className="hud-chamfer-sm bg-surface-container/90 border border-outline p-gutter-md flex flex-wrap items-center gap-gutter-sm"
          >
            <label htmlFor="briefs-search-input" className="sr-only">
              Search query
            </label>
            <input
              id="briefs-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search anything in Hinglish or English…"
              className="flex-1 min-w-[220px] px-gutter-md py-gutter-sm bg-surface-container-low border border-outline focus:border-primary focus:outline-none rounded-sm font-body text-body-md text-on-surface"
            />
            <button
              type="button"
              onClick={toggleThinkingMode}
              aria-pressed={thinkingMode}
              className={`px-gutter-sm py-gutter-sm border rounded-sm font-label text-label-sm uppercase ${
                thinkingMode
                  ? 'bg-primary-container border-primary text-primary'
                  : 'border-outline text-on-surface-variant'
              }`}
            >
              DEEP THINK
            </button>
            <button
              type="submit"
              disabled={loading}
              className="hud-chamfer-sm px-gutter-lg py-gutter-sm bg-primary text-on-primary font-label text-label-md uppercase"
            >
              {loading ? 'SEARCHING…' : 'SEARCH'}
            </button>
          </form>

          {loading ? (
            <HudSkeleton rows={3} />
          ) : errorMsg ? (
            <EmptyState
              icon="error"
              message={errorMsg}
              action={
                <button
                  type="button"
                  onClick={() => void handleSearch({ preventDefault: () => {} } as FormEvent)}
                  className="px-gutter-md py-gutter-xs border border-primary text-primary font-label text-label-sm uppercase rounded-sm"
                >
                  RETRY
                </button>
              }
            />
          ) : answer ? (
            <article className="hud-chamfer bg-surface-container/90 border border-primary p-gutter-lg flex flex-col gap-gutter-md">
              <header className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
                <h2 className="font-headline text-headline-sm text-primary uppercase">
                  AI ANSWER SUMMARY
                </h2>
                <div className="flex items-center gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => {
                      speakText(answer.summary, activeCharacter, activeCharacter?.default_emotion);
                      pushToast(`Reading aloud as ${activeCharacter?.name || 'Aiza'}`, 'info');
                    }}
                    className="px-gutter-md py-gutter-xs bg-primary-container border border-primary text-primary font-label text-label-sm uppercase rounded-sm"
                  >
                    READ ALOUD
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSaveToMemory()}
                    className="px-gutter-md py-gutter-xs bg-skills-container border border-skills text-on-skills-container font-label text-label-sm uppercase rounded-sm"
                  >
                    SAVE TO MEMORY
                  </button>
                </div>
              </header>

              <p dir="auto" className="font-body text-body-lg text-on-surface">
                {answer.summary}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
                {answer.sources.map((src, i) => (
                  <div
                    key={i}
                    className="p-gutter-md bg-surface-container-low border border-outline rounded-sm flex flex-col gap-gutter-xs"
                  >
                    <span className="font-label text-label-sm text-primary uppercase">{src.site}</span>
                    <h3 className="font-title text-title-md text-on-surface">{src.title}</h3>
                    {src.url && (
                      <a href={src.url} target="_blank" rel="noopener noreferrer" className="font-label text-label-sm text-primary uppercase underline underline-offset-2">
                        OPEN SOURCE
                      </a>
                    )}
                    <p className="font-body text-body-md text-on-surface-variant">{src.snippet}</p>
                  </div>
                ))}
              </div>
            </article>
          ) : (
            <EmptyState
              icon="travel_explore"
              message="Search a topic above to generate a cited summary and read it aloud in your character's voice."
            />
          )}

          {history.length > 0 && (
            <section className="hud-chamfer-sm bg-surface-container/80 border border-outline p-gutter-md flex flex-col gap-gutter-sm">
              <h2 className="font-label text-label-sm text-on-surface-variant uppercase">
                RECENT SEARCHES
              </h2>
              {history.slice(0, 4).map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => {
                    setQuery(h.query);
                    setAnswer({
                      query: h.query,
                      summary: h.answer_summary || '',
                      sources: h.sources || [],
                    });
                  }}
                  className="text-left p-gutter-sm bg-surface-container-low border border-outline-variant hover:border-primary rounded-sm"
                >
                  <p className="font-title text-title-md text-on-surface">{h.query}</p>
                  <p className="font-body text-body-md text-on-surface-variant line-clamp-1">
                    {h.answer_summary}
                  </p>
                </button>
              ))}
            </section>
          )}
        </section>
      </div>
    </HudShell>
  );
}
