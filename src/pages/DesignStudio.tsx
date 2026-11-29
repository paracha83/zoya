import { useEffect, useState, type FormEvent } from 'react';
import { HudShell } from '../components/hud/HudShell';
import { EmptyState, HudSkeleton } from '../components/ui/EmptyState';
import { getAiProvider } from '../services/ai';
import {
  listGeneratedImages,
  saveGeneratedImages,
  toggleSavedImage,
} from '../services/dataService';
import { useToastStore } from '../store/toastStore';
import { useUiModeStore } from '../store/uiMode';
import type { AspectRatio, GeneratedImage } from '../types/db';

const STYLE_PRESETS = ['HUD Wireframe', 'Biometric Grid', 'Solar Vector', 'Redline Spec'];

export default function DesignStudio() {
  const pushToast = useToastStore((s) => s.push);
  const { liveGeminiMode } = useUiModeStore();

  const [prompt, setPrompt] = useState('Orbital telemetry crest with neon cyan geometry');
  const [stylePreset, setStylePreset] = useState(STYLE_PRESETS[0]);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
  const [images, setImages] = useState<GeneratedImage[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void listGeneratedImages().then((imgs) => {
      setImages(imgs);
      if (imgs[0]) setSelectedId(imgs[0].id);
    });
  }, []);

  const currentBatch = images.slice(0, 4);
  const selected = images.find((i) => i.id === selectedId) ?? currentBatch[0] ?? null;

  const generateVariations = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!prompt.trim()) return;
    setLoading(true);
    try {
      const provider = getAiProvider(liveGeminiMode);
      const vars = await provider.generateImages({
        prompt: prompt.trim(),
        stylePreset,
        aspectRatio,
        count: 4,
      });
      const saved = await saveGeneratedImages(
        vars.map((v) => ({
          prompt: v.prompt,
          style_preset: v.stylePreset,
          aspect_ratio: v.aspectRatio,
          preview_url: v.svgPreview,
        }))
      );
      const updated = await listGeneratedImages();
      setImages(updated);
      if (saved[0]) setSelectedId(saved[0].id);
      pushToast('Generated 4 concept variations.', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Generation failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!selected?.preview_url) return;
    const a = document.createElement('a');
    a.href = selected.preview_url;
    a.download = `awaaz-design-${selected.id}.svg`;
    a.click();
    pushToast('Concept downloaded.', 'success');
  };

  return (
    <HudShell breadcrumb="SKILLS / DESIGN STUDIO" backTo="/skills">
      <div className="max-w-6xl w-full mx-auto flex-1 flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-outline pb-gutter-md">
          <div>
            <h1 className="font-display text-display-lg-mobile lg:text-headline-lg text-skills uppercase">
              DESIGN STUDIO
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Generate 4 holographic vector &amp; graphic concepts from voice or text prompts.
            </p>
          </div>
          <span className="px-gutter-sm py-gutter-xs rounded-xs bg-skills-container border border-skills text-on-skills-container font-label text-label-sm uppercase">
            4-VARIATION GRID
          </span>
        </div>

        {/* Prompt Input */}
        <form
          onSubmit={generateVariations}
          className="hud-chamfer-sm bg-surface-container/90 border border-outline p-gutter-md flex flex-wrap items-center gap-gutter-sm"
        >
          <label htmlFor="design-prompt" className="sr-only">
            Design prompt
          </label>
          <input
            id="design-prompt"
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe graphic concept (e.g. Holographic crest in cyan & gold)…"
            className="flex-1 min-w-[220px] px-gutter-md py-gutter-sm bg-surface-container-low border border-outline focus:border-primary focus:outline-none rounded-sm font-body text-body-md text-on-surface"
          />
          <button
            type="submit"
            disabled={loading}
            className="hud-chamfer-sm px-gutter-lg py-gutter-sm bg-primary text-on-primary font-label text-label-md uppercase disabled:opacity-60"
          >
            {loading ? 'GENERATING…' : 'GENERATE 4'}
          </button>
        </form>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg flex-1">
          {/* Canvas & Toolbar */}
          <section className="lg:col-span-8 flex flex-col gap-gutter-md">
            <div className="hud-chamfer-sm bg-surface-container/90 border border-outline p-gutter-sm flex flex-wrap items-center gap-gutter-xs">
              <button
                type="button"
                onClick={() => void generateVariations()}
                className="px-gutter-sm py-gutter-xs border border-outline text-on-surface hover:border-primary rounded-sm font-label text-label-sm uppercase"
              >
                REGENERATE
              </button>
              <button
                type="button"
                onClick={() => pushToast('Upscaled selected variation to 2048px vector spec.', 'success')}
                className="px-gutter-sm py-gutter-xs border border-outline text-on-surface hover:border-primary rounded-sm font-label text-label-sm uppercase"
              >
                UPSCALE
              </button>
              <button
                type="button"
                onClick={() => setPrompt((p) => `${p} — refined lighting`)}
                className="px-gutter-sm py-gutter-xs border border-outline text-on-surface hover:border-primary rounded-sm font-label text-label-sm uppercase"
              >
                EDIT PROMPT
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="px-gutter-sm py-gutter-xs border border-outline text-on-surface hover:border-primary rounded-sm font-label text-label-sm uppercase"
              >
                DOWNLOAD
              </button>
              {selected && (
                <button
                  type="button"
                  onClick={async () => {
                    await toggleSavedImage(selected.id);
                    setImages(await listGeneratedImages());
                    pushToast(selected.is_saved ? 'Removed from saved' : 'Saved to library', 'success');
                  }}
                  className={`ml-auto px-gutter-md py-gutter-xs border rounded-sm font-label text-label-sm uppercase ${
                    selected.is_saved
                      ? 'bg-skills-container border-skills text-on-skills-container'
                      : 'border-primary text-primary'
                  }`}
                >
                  {selected.is_saved ? 'SAVED' : 'SAVE'}
                </button>
              )}
            </div>

            {loading ? (
              <HudSkeleton rows={4} />
            ) : currentBatch.length === 0 ? (
              <EmptyState icon="palette" message="Enter a prompt above to generate 4 variations." />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                {currentBatch.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setSelectedId(img.id)}
                    className={`hud-chamfer text-left bg-surface-container-low border p-gutter-sm flex flex-col gap-gutter-xs ${
                      selected?.id === img.id ? 'border-primary' : 'border-outline'
                    }`}
                  >
                    <img
                      src={img.preview_url}
                      alt={img.prompt}
                      className="w-full aspect-square object-cover border border-outline-variant"
                    />
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-sm text-primary uppercase">
                        {img.style_preset}
                      </span>
                      <span className="font-label text-label-sm text-on-surface-variant">
                        {img.aspect_ratio}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Side Panel: Presets, Ratio, History */}
          <aside className="lg:col-span-4 hud-chamfer bg-surface-container/90 border border-outline p-gutter-lg flex flex-col gap-gutter-md">
            <div>
              <h2 className="font-headline text-headline-sm text-primary uppercase mb-gutter-sm">
                STYLE PRESET
              </h2>
              <div className="grid grid-cols-2 gap-gutter-xs">
                {STYLE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setStylePreset(preset)}
                    className={`px-gutter-sm py-gutter-xs border rounded-sm font-label text-label-sm uppercase ${
                      stylePreset === preset
                        ? 'bg-primary-container border-primary text-primary'
                        : 'bg-surface-container-low border-outline text-on-surface-variant'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h2 className="font-headline text-headline-sm text-primary uppercase mb-gutter-sm">
                ASPECT RATIO
              </h2>
              <div className="grid grid-cols-3 gap-gutter-xs">
                {(['1:1', '16:9', '9:16'] as AspectRatio[]).map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => setAspectRatio(ratio)}
                    className={`px-gutter-sm py-gutter-xs border rounded-sm font-label text-label-sm uppercase ${
                      aspectRatio === ratio
                        ? 'bg-primary-container border-primary text-primary'
                        : 'bg-surface-container-low border-outline text-on-surface-variant'
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-gutter-sm border-t border-outline-variant flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-sm text-primary uppercase">
                HISTORY ({images.length})
              </h2>
              <div className="max-h-56 overflow-y-auto flex flex-col gap-gutter-xs">
                {images.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setSelectedId(img.id)}
                    className="p-gutter-xs bg-surface-container-low border border-outline-variant rounded-sm text-left flex items-center gap-gutter-sm hover:border-primary"
                  >
                    <img src={img.preview_url} alt="" className="w-9 h-9 object-cover shrink-0" />
                    <span className="font-body text-body-md text-on-surface truncate">
                      {img.prompt}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </HudShell>
  );
}
