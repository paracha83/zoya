import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import CodeMirror from '@uiw/react-codemirror';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { javascript } from '@codemirror/lang-javascript';
import { json } from '@codemirror/lang-json';
import JSZip from 'jszip';
import { HudShell } from '../components/hud/HudShell';
import { listProjectFiles, listProjects, saveProjectFile } from '../services/dataService';
import { useToastStore } from '../store/toastStore';
import type { Project, ProjectFile } from '../types/db';

const STEPS = ['INTENT', 'SCAFFOLD', 'STYLE', 'READY'];

export default function WebsiteBuilder() {
  const { projectId } = useParams<{ projectId: string }>();
  const pushToast = useToastStore((s) => s.push);

  const [project, setProject] = useState<Project | null>(null);
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [activeFileId, setActiveFileId] = useState<string>('');
  const [editorContent, setEditorContent] = useState('');
  const [previewWidth, setPreviewWidth] = useState<'mobile' | 'tablet' | 'desktop'>('desktop');
  const [mobileTab, setMobileTab] = useState<'chat' | 'code' | 'preview'>('preview');
  const [chatInput, setChatInput] = useState('');
  const [chatLog, setChatLog] = useState<Array<{ who: string; text: string }>>([
    { who: 'AIZA', text: 'Orbital Portfolio project loaded. Voice ya text se koi change batayein!' },
  ]);
  const [stepIdx, setStepIdx] = useState(3);
  const [previewNonce, setPreviewNonce] = useState(0);

  useEffect(() => {
    void listProjects().then(async (projs) => {
      const target = projs.find((p) => p.id === projectId) ?? projs[0] ?? null;
      setProject(target);
      if (target) {
        const pf = await listProjectFiles(target.id);
        setFiles(pf);
        const first = pf.find((f) => f.path === 'index.html') ?? pf[0];
        if (first) {
          setActiveFileId(first.id);
          setEditorContent(first.content ?? '');
        }
      }
    });
  }, [projectId]);

  const activeFile = files.find((f) => f.id === activeFileId) ?? null;

  const cmExtensions = useMemo(() => {
    if (!activeFile) return [html()];
    if (activeFile.file_type === 'css') return [css()];
    if (activeFile.file_type === 'js') return [javascript()];
    if (activeFile.file_type === 'json') return [json()];
    return [html()];
  }, [activeFile]);

  // Combine HTML + CSS + JS into a self-contained sandboxed srcDoc
  const srcDoc = useMemo(() => {
    const htmlFile = files.find((f) => f.path === 'index.html');
    const cssFile = files.find((f) => f.path.endsWith('.css'));
    const jsFile = files.find((f) => f.path.endsWith('.js'));

    const rawHtml =
      activeFile?.path === 'index.html'
        ? editorContent
        : htmlFile?.content || '<h1>No index.html found</h1>';
    const rawCss =
      activeFile?.path.endsWith('.css') ? editorContent : cssFile?.content || '';
    const rawJs =
      activeFile?.path.endsWith('.js') ? editorContent : jsFile?.content || '';

    return rawHtml
      .replace('</head>', `<style>${rawCss}</style></head>`)
      .replace('</body>', `<script>${rawJs}<\/script></body>`);
  }, [files, activeFile, editorContent, previewNonce]);

  const handleSelectFile = (f: ProjectFile) => {
    setActiveFileId(f.id);
    setEditorContent(f.content ?? '');
  };

  const handleSaveFile = async () => {
    if (!project || !activeFile) return;
    const saved = await saveProjectFile(project.id, activeFile.path, editorContent);
    setFiles((prev) => prev.map((f) => (f.id === saved.id ? saved : f)));
    setPreviewNonce((n) => n + 1);
    pushToast(`Saved ${saved.path}`, 'success');
  };

  const handleDownloadZip = async () => {
    const zip = new JSZip();
    for (const f of files) {
      zip.file(f.path, f.id === activeFileId ? editorContent : f.content ?? '');
    }
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(project?.name || 'awaaz-site').toLowerCase().replace(/\s+/g, '-')}.zip`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Downloaded project Zip archive.', 'success');
  };

  const handleInstruction = async (e: FormEvent) => {
    e.preventDefault();
    const cmd = chatInput.trim();
    if (!cmd || !project) return;
    setChatInput('');
    setChatLog((prev) => [...prev, { who: 'YOU', text: cmd }]);
    setStepIdx(1);

    const targetHtml = files.find((f) => f.path === 'index.html');
    if (targetHtml) {
      const updated = (targetHtml.content ?? '').replace(
        'Orbital Creative Studio',
        cmd.slice(0, 42)
      );
      const saved = await saveProjectFile(project.id, 'index.html', updated);
      setFiles((prev) => prev.map((f) => (f.id === saved.id ? saved : f)));
      if (activeFileId === saved.id) setEditorContent(updated);
    }

    setTimeout(() => setStepIdx(3), 400);
    setChatLog((prev) => [
      ...prev,
      { who: 'AIZA', text: `Updated index.html with "${cmd.slice(0, 42)}". Preview refreshed!` },
    ]);
    setPreviewNonce((n) => n + 1);
  };

  const previewFrameWidth =
    previewWidth === 'mobile' ? 'w-[360px]' : previewWidth === 'tablet' ? 'w-[680px]' : 'w-full';

  return (
    <HudShell breadcrumb="SKILLS / WEBSITE BUILDER" backTo="/skills" showVisualHubFooter={false}>
      <div className="flex-1 flex flex-col gap-gutter-md">
        {/* Top Builder Bar */}
        <div className="hud-chamfer-sm bg-surface-container/90 border border-outline p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <h1 className="font-headline text-headline-sm text-skills uppercase">
              {project?.name || 'WEBSITE BUILDER'}
            </h1>
            <div className="hidden md:flex items-center gap-gutter-xs">
              {STEPS.map((s, idx) => (
                <span
                  key={s}
                  className={`px-gutter-sm py-0.5 rounded-xs font-label text-label-sm uppercase ${
                    idx <= stepIdx
                      ? 'bg-skills-container border border-skills text-on-skills-container'
                      : 'bg-surface-container-low border border-outline text-on-surface-variant'
                  }`}
                >
                  {s}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => setPreviewNonce((n) => n + 1)}
              className="px-gutter-md py-gutter-xs bg-skills text-on-skills rounded-sm font-label text-label-sm uppercase"
            >
              RUN
            </button>
            <button
              type="button"
              onClick={() => void handleSaveFile()}
              className="px-gutter-md py-gutter-xs bg-primary-container border border-primary text-primary rounded-sm font-label text-label-sm uppercase"
            >
              SAVE
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadZip()}
              className="px-gutter-md py-gutter-xs bg-surface-container-high border border-outline text-on-surface hover:border-primary rounded-sm font-label text-label-sm uppercase"
            >
              DOWNLOAD ZIP
            </button>
            <Link
              to="/skills/files"
              className="px-gutter-md py-gutter-xs border border-outline text-on-surface-variant hover:text-primary rounded-sm font-label text-label-sm uppercase"
            >
              OPEN FILES
            </Link>
          </div>
        </div>

        {/* Mobile Tabs */}
        <div className="flex lg:hidden border-b border-outline gap-gutter-xs">
          {(['chat', 'code', 'preview'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setMobileTab(t)}
              className={`flex-1 py-gutter-xs border-b-2 font-label text-label-md uppercase ${
                mobileTab === t ? 'border-skills text-skills' : 'border-transparent text-on-surface-variant'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* 3-Pane Split Workspace */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-stretch min-h-[520px]">
          {/* Left: Voice/Chat Instructions */}
          <section
            aria-label="Builder chat"
            className={`${
              mobileTab === 'chat' ? 'flex' : 'hidden'
            } lg:flex lg:col-span-3 hud-chamfer bg-surface-container/90 border border-outline p-gutter-md flex-col justify-between gap-gutter-sm`}
          >
            <h2 className="font-headline text-headline-sm text-primary uppercase border-b border-outline-variant pb-gutter-xs">
              INSTRUCTIONS
            </h2>
            <div className="flex-1 overflow-y-auto flex flex-col gap-gutter-sm max-h-[380px]">
              {chatLog.map((item, idx) => (
                <div
                  key={idx}
                  className="p-gutter-sm bg-surface-container-low border border-outline-variant rounded-sm"
                >
                  <span className="font-label text-label-sm text-primary uppercase">{item.who}</span>
                  <p className="font-body text-body-md text-on-surface">{item.text}</p>
                </div>
              ))}
            </div>
            <form onSubmit={handleInstruction} className="flex gap-gutter-xs pt-gutter-xs border-t border-outline-variant">
              <input
                type="text"
                aria-label="Builder instruction"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Update heading or style…"
                className="flex-1 px-gutter-sm py-gutter-xs bg-surface-container-low border border-outline rounded-sm font-body text-body-md text-on-surface"
              />
              <button
                type="submit"
                className="px-gutter-sm py-gutter-xs bg-skills text-on-skills font-label text-label-sm uppercase rounded-sm"
              >
                APPLY
              </button>
            </form>
          </section>

          {/* Middle: File Tree + CodeMirror */}
          <section
            aria-label="Code editor"
            className={`${
              mobileTab === 'code' ? 'flex' : 'hidden'
            } lg:flex lg:col-span-5 hud-chamfer bg-surface-container/90 border border-outline p-gutter-md flex-col gap-gutter-sm`}
          >
            <div className="flex flex-wrap items-center gap-gutter-xs border-b border-outline-variant pb-gutter-xs">
              {files.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => handleSelectFile(f)}
                  className={`px-gutter-sm py-0.5 rounded-xs border font-label text-label-sm ${
                    f.id === activeFileId
                      ? 'bg-primary-container border-primary text-primary'
                      : 'bg-surface-container-low border-outline text-on-surface-variant'
                  }`}
                >
                  {f.path}
                </button>
              ))}
            </div>
            <div className="flex-1 min-h-[380px] border border-outline rounded-sm overflow-hidden">
              <CodeMirror
                value={editorContent}
                height="400px"
                theme="dark"
                extensions={cmExtensions}
                onChange={(val) => setEditorContent(val)}
              />
            </div>
          </section>

          {/* Right: Sandboxed Live Preview */}
          <section
            aria-label="Live preview"
            className={`${
              mobileTab === 'preview' ? 'flex' : 'hidden'
            } lg:flex lg:col-span-4 hud-chamfer bg-surface-container/90 border border-outline p-gutter-md flex-col gap-gutter-sm`}
          >
            <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-xs">
              <h2 className="font-headline text-headline-sm text-primary uppercase">PREVIEW</h2>
              <div className="flex items-center gap-gutter-xs">
                {(['mobile', 'tablet', 'desktop'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setPreviewWidth(sz)}
                    aria-pressed={previewWidth === sz}
                    className={`px-gutter-sm py-0.5 rounded-xs border font-label text-label-sm uppercase ${
                      previewWidth === sz
                        ? 'border-primary text-primary bg-primary-container/40'
                        : 'border-outline text-on-surface-variant'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 bg-surface-container-low border border-outline rounded-sm overflow-auto flex justify-center p-gutter-xs">
              <iframe
                key={previewNonce}
                title="Website Builder Live Preview"
                sandbox="allow-scripts"
                srcDoc={srcDoc}
                className={`${previewFrameWidth} max-w-full min-h-[380px] bg-surface border border-outline-variant`}
              />
            </div>
          </section>
        </div>
      </div>
    </HudShell>
  );
}
