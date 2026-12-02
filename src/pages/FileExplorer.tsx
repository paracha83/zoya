import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { HudShell } from '../components/hud/HudShell';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import {
  deleteProjectFile,
  downloadProjectFile,
  ensureFilesProject,
  listProjectFiles,
  saveProjectFile,
  uploadProjectAsset,
} from '../services/dataService';
import { useToastStore } from '../store/toastStore';
import type { ProjectFile } from '../types/db';
import { extractDirectories, formatBytes } from '../utils/hudLogic';

export default function FileExplorer() {
  const pushToast = useToastStore((s) => s.push);

  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [activeDir, setActiveDir] = useState('/');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [newPath, setNewPath] = useState('src/notes.txt');
  const [newContent, setNewContent] = useState('Created inside Awaaz Studio Files.');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const refresh = async () => {
    const all = await listProjectFiles();
    setFiles(all);
    if (!selectedId && all[0]) setSelectedId(all[0].id);
  };

  useEffect(() => {
    void refresh();
  }, []);

  const directories = extractDirectories(files);
  const totalBytes = files.reduce((sum, f) => sum + (f.size_bytes || 0), 0);

  const filteredFiles = files.filter((f) => {
    if (activeDir !== '/') {
      const prefix = activeDir.replace(/^\//, '') + '/';
      if (!f.path.startsWith(prefix)) return false;
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      if (!f.path.toLowerCase().includes(q) && !(f.file_type ?? '').toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });

  const selectedFile = files.find((f) => f.id === selectedId) ?? null;

  const handleCreateFile = async (e: FormEvent) => {
    e.preventDefault();
    if (!newPath.trim()) return;
    try {
      const project = await ensureFilesProject();
      const saved = await saveProjectFile(project.id, newPath.trim(), newContent);
      setNewModalOpen(false);
      await refresh();
      setSelectedId(saved.id);
      pushToast(`Created ${saved.path}`, 'success');
    } catch (error) {
      pushToast(error instanceof Error ? error.message : 'Could not create file.', 'error');
    }
  };

  const handleImportFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files || []);
    event.target.value = '';
    if (!selected.length) return;
    setUploading(true);
    try {
      const project = await ensureFilesProject();
      let lastUploaded: ProjectFile | null = null;
      for (const file of selected) lastUploaded = await uploadProjectAsset(file, project.id);
      await refresh();
      if (lastUploaded) setSelectedId(lastUploaded.id);
      pushToast(`Uploaded ${selected.length} file${selected.length === 1 ? '' : 's'} to your private cloud files.`, 'success');
    } catch (error) {
      pushToast(error instanceof Error ? error.message : 'File upload failed.', 'error');
      await refresh().catch(() => undefined);
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (file: ProjectFile) => {
    try {
      const blob = await downloadProjectFile(file);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = file.path.split('/').pop() || 'download';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      pushToast(`Downloaded ${file.path}.`, 'success');
    } catch (error) {
      pushToast(error instanceof Error ? error.message : 'Could not download file.', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteProjectFile(id);
      if (selectedId === id) setSelectedId(null);
      await refresh();
      pushToast('File deleted.', 'info');
    } catch (error) {
      pushToast(error instanceof Error ? error.message : 'Could not delete file.', 'error');
    }
  };

  return (
    <HudShell breadcrumb="SKILLS / FILES" backTo="/skills">
      <div className="max-w-6xl w-full mx-auto flex-1 flex flex-col gap-gutter-lg">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-outline pb-gutter-md">
          <div>
            <h1 className="font-display text-display-lg-mobile lg:text-headline-lg text-skills uppercase">
              FILE EXPLORER
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Directory view for website builder projects, scripts, and saved assets.
            </p>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <span className="px-gutter-sm py-gutter-xs rounded-xs bg-skills-container border border-skills text-on-skills-container font-label text-label-sm uppercase">
              PRIVATE CLOUD
            </span>
            <input ref={fileInputRef} type="file" multiple className="hidden" onChange={(event) => void handleImportFiles(event)} aria-label="Choose files from this device" />
            <button type="button" disabled={uploading} onClick={() => fileInputRef.current?.click()} className="hud-chamfer-sm px-gutter-md py-gutter-xs border border-primary text-primary font-label text-label-md uppercase disabled:opacity-50">
              {uploading ? 'UPLOADING…' : 'IMPORT FROM DEVICE'}
            </button>
            <button
              type="button"
              onClick={() => setNewModalOpen(true)}
              className="hud-chamfer-sm px-gutter-md py-gutter-xs bg-primary text-on-primary font-label text-label-md uppercase"
            >
              NEW FILE
            </button>
          </div>
        </div>

        {/* Search & Storage Quota */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <input
            type="search"
            aria-label="Filter files"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by path or extension…"
            className="flex-1 min-w-[220px] max-w-md px-gutter-md py-gutter-sm bg-surface-container border border-outline focus:border-primary focus:outline-none rounded-sm font-body text-body-md text-on-surface"
          />

          <div className="flex items-center gap-gutter-md">
            <span className="font-label text-label-sm text-on-surface-variant tabular-nums uppercase">
              TOTAL FILE SIZE: {formatBytes(totalBytes)}
            </span>
          </div>
        </div>

        {/* 3-Column Directory + File Table + Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md flex-1">
          {/* Directories */}
          <aside className="lg:col-span-3 hud-chamfer bg-surface-container/90 border border-outline p-gutter-md flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-primary uppercase pb-gutter-xs border-b border-outline-variant">
              DIRECTORIES
            </h2>
            {directories.map((dir) => (
              <button
                key={dir}
                type="button"
                onClick={() => setActiveDir(dir)}
                className={`text-left px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm flex items-center gap-gutter-xs ${
                  activeDir === dir
                    ? 'bg-primary-container border border-primary text-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  folder
                </span>
                <span>{dir}</span>
              </button>
            ))}
          </aside>

          {/* File Table */}
          <section className="lg:col-span-5 hud-chamfer bg-surface-container/90 border border-outline p-gutter-md flex flex-col gap-gutter-sm">
            <h2 className="font-headline text-headline-sm text-primary uppercase pb-gutter-xs border-b border-outline-variant">
              FILES ({filteredFiles.length})
            </h2>

            {filteredFiles.length === 0 ? (
              <EmptyState
                icon="folder_off"
                message="Koi file nahi mili. Filter clear karke dobara check karein."
                action={
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setActiveDir('/');
                    }}
                    className="px-gutter-md py-gutter-xs border border-primary text-primary font-label text-label-sm uppercase rounded-sm"
                  >
                    CLEAR FILTER
                  </button>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant font-label text-label-sm text-on-surface-variant uppercase">
                      <th className="py-gutter-xs pr-gutter-sm">Name</th>
                      <th className="py-gutter-xs pr-gutter-sm">Type</th>
                      <th className="py-gutter-xs">Size</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredFiles.map((f) => (
                      <tr
                        key={f.id}
                        onClick={() => setSelectedId(f.id)}
                        className={`cursor-pointer border-b border-outline-variant/60 ${
                          selectedFile?.id === f.id
                            ? 'bg-primary-container/30 text-primary'
                            : 'hover:bg-surface-container-low text-on-surface'
                        }`}
                      >
                        <td className="py-gutter-sm pr-gutter-sm font-body text-body-md">
                          <button
                            type="button"
                            onClick={() => setSelectedId(f.id)}
                            className="text-left hover:underline"
                          >
                            {f.path}
                          </button>
                        </td>
                        <td className="py-gutter-sm pr-gutter-sm font-label text-label-sm uppercase">
                          {f.file_type || 'txt'}
                        </td>
                        <td className="py-gutter-sm font-label text-label-sm tabular-nums">
                          {formatBytes(f.size_bytes)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Inspector */}
          <aside className="lg:col-span-4 hud-chamfer bg-surface-container/90 border border-outline p-gutter-md flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-primary uppercase pb-gutter-xs border-b border-outline-variant">
              INSPECTOR
            </h2>
            {selectedFile ? (
              <>
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-primary">{selectedFile.path}</span>
                  <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                    {formatBytes(selectedFile.size_bytes)} · Updated{' '}
                    {new Date(selectedFile.updated_at).toLocaleDateString()}
                  </span>
                </div>
                <pre className="flex-1 max-h-64 overflow-auto p-gutter-sm bg-surface-container-low border border-outline-variant rounded-sm font-label text-label-sm text-on-surface whitespace-pre-wrap">
                  {selectedFile.content ?? (selectedFile.storage_path ? '// Binary file stored securely in your private Supabase bucket.' : '// Empty file')}
                </pre>
                <div className="flex items-center justify-between gap-gutter-sm">
                  <div className="flex flex-wrap gap-gutter-xs">
                    <button type="button" onClick={() => void handleDownload(selectedFile)} className="px-gutter-md py-gutter-xs bg-primary-container border border-primary text-primary font-label text-label-sm uppercase rounded-sm">DOWNLOAD</button>
                    {selectedFile.file_type && ['txt','md','json','js','jsx','ts','tsx','css','html'].includes(selectedFile.file_type.toLowerCase()) && <Link to={`/skills/website-builder/${selectedFile.project_id}`} className="px-gutter-md py-gutter-xs bg-surface-container border border-outline text-on-surface font-label text-label-sm uppercase rounded-sm">OPEN IN BUILDER</Link>}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDelete(selectedFile.id)}
                    className="px-gutter-md py-gutter-xs border border-character text-character hover:bg-character-container font-label text-label-sm uppercase rounded-sm"
                  >
                    DELETE
                  </button>
                </div>
              </>
            ) : (
              <p className="font-body text-body-md text-on-surface-variant">
                Select a file row to inspect its contents.
              </p>
            )}
          </aside>
        </div>
      </div>

      <Modal open={newModalOpen} title="New File" onClose={() => setNewModalOpen(false)}>
        <form onSubmit={handleCreateFile} className="flex flex-col gap-gutter-md">
          <input
            type="text"
            aria-label="File path"
            value={newPath}
            onChange={(e) => setNewPath(e.target.value)}
            placeholder="e.g. src/notes.txt"
            className="px-gutter-md py-gutter-sm bg-surface-container-low border border-outline rounded-sm font-label text-label-md text-on-surface"
          />
          <textarea
            rows={5}
            aria-label="File contents"
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            className="p-gutter-md bg-surface-container-low border border-outline rounded-sm font-label text-label-sm text-on-surface"
          />
          <div className="flex justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={() => setNewModalOpen(false)}
              className="px-gutter-md py-gutter-xs border border-outline text-on-surface rounded-sm font-label text-label-sm uppercase"
            >
              CANCEL
            </button>
            <button
              type="submit"
              className="px-gutter-md py-gutter-xs bg-primary text-on-primary rounded-sm font-label text-label-sm uppercase"
            >
              CREATE
            </button>
          </div>
        </form>
      </Modal>
    </HudShell>
  );
}
