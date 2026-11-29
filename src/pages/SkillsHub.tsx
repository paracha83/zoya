import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HudShell } from '../components/hud/HudShell';
import { EmptyState, HudSkeleton } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import {
  createSkillTask,
  listSkills,
  saveProjectFile,
  updateSkillTask,
} from '../services/dataService';
import { useToastStore } from '../store/toastStore';
import type { SkillDefinition, SkillKey, SkillTask } from '../types/db';

const SKILL_ROUTES: Record<SkillKey, string | null> = {
  web_development: '/skills/website-builder',
  graphic_design: '/skills/design-studio',
  web_search: '/briefs',
  writing: null,
  files: '/skills/files',
};

export default function SkillsHub() {
  const navigate = useNavigate();
  const pushToast = useToastStore((s) => s.push);

  const [skills, setSkills] = useState<SkillDefinition[]>([]);
  const [tasks, setTasks] = useState<SkillTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [command, setCommand] = useState('');
  const [writingOpen, setWritingOpen] = useState(false);
  const [writingTitle, setWritingTitle] = useState('draft-script.md');
  const [writingContent, setWritingContent] = useState(
    '# Hinglish Voice Script\n\nAssalam-o-Alaikum dosto, aaj hum Awaaz Studio ke naye features explore kar rahe hain.'
  );

  const refresh = async () => {
    const res = await listSkills();
    setSkills(res.skills);
    setTasks(res.tasks);
    setLoading(false);
  };

  useEffect(() => {
    void refresh();
  }, []);

  const runSkillCommand = async (skillKey: SkillKey, cmdText: string) => {
    const task = await createSkillTask(
      skillKey,
      cmdText.slice(0, 48) || `Run ${skillKey.replace('_', ' ')}`,
      cmdText
    );
    await refresh();
    pushToast(`Task queued: ${task.title}`, 'info');

    setTimeout(() => {
      void updateSkillTask(task.id, { status: 'running', progress: 55 }).then(refresh);
    }, 350);

    setTimeout(() => {
      void updateSkillTask(task.id, {
        status: 'done',
        progress: 100,
        finished_at: new Date().toISOString(),
      }).then(() => {
        void refresh();
        pushToast(`Task finished: ${task.title}`, 'success');
      });
    }, 1000);
  };

  const handleActivateSkill = (skill: SkillDefinition) => {
    const route = SKILL_ROUTES[skill.key];
    if (route) {
      navigate(route);
      return;
    }
    if (skill.key === 'writing') {
      setWritingOpen(true);
    }
  };

  const handleVoiceCommand = async (e: FormEvent) => {
    e.preventDefault();
    const text = command.trim();
    if (!text) return;
    setCommand('');
    const lower = text.toLowerCase();
    let target: SkillKey = 'web_development';
    if (lower.includes('design') || lower.includes('logo') || lower.includes('image')) {
      target = 'graphic_design';
    } else if (lower.includes('search') || lower.includes('brief')) {
      target = 'web_search';
    } else if (lower.includes('write') || lower.includes('likho')) {
      target = 'writing';
    } else if (lower.includes('file')) {
      target = 'files';
    }
    await runSkillCommand(target, text);
  };

  const handleSaveWriting = async () => {
    const cleanName = writingTitle.trim() || 'writing-note.md';
    await saveProjectFile('proj-orbital', `writing/${cleanName}`, writingContent);
    setWritingOpen(false);
    pushToast(`Saved writing/${cleanName} to Files.`, 'success');
  };

  return (
    <HudShell breadcrumb="SKILLS / HUB" backTo="/">
      <div className="max-w-6xl w-full mx-auto flex-1 flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-outline pb-gutter-md">
          <div>
            <h1 className="font-display text-display-lg-mobile lg:text-headline-lg text-skills uppercase">
              SKILLS HUB
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Launch voice-powered build, design, search, writing, and file workspaces.
            </p>
          </div>
          <Link
            to="/skills/files"
            className="hud-chamfer-sm px-gutter-md py-gutter-sm bg-surface-container-high border border-skills text-skills font-label text-label-md uppercase"
          >
            OPEN FILES
          </Link>
        </div>

        {/* 5 Skill Modules */}
        <section aria-label="Skill modules" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
          {skills.map((skill) => (
            <article
              key={skill.id}
              className="hud-chamfer bg-surface-container/90 border border-outline hover:border-skills p-gutter-lg flex flex-col justify-between gap-gutter-md transition-colors duration-state-change"
            >
              <div className="flex items-start justify-between gap-gutter-md">
                <div className="flex items-center gap-gutter-sm">
                  <span className="material-symbols-outlined text-headline-md text-skills" aria-hidden="true">
                    {skill.icon || 'bolt'}
                  </span>
                  <h2 className="font-headline text-headline-sm text-on-surface uppercase">
                    {skill.name}
                  </h2>
                </div>
                <span className="px-gutter-sm py-0.5 rounded-xs bg-skills-container border border-skills text-on-skills-container font-label text-label-sm uppercase">
                  READY
                </span>
              </div>
              <p className="font-body text-body-md text-on-surface-variant">
                {skill.description}
              </p>
              <button
                type="button"
                onClick={() => handleActivateSkill(skill)}
                className="hud-chamfer-sm w-full py-gutter-sm bg-skills-container border border-skills text-on-skills-container hover:bg-skills hover:text-on-skills font-label text-label-md uppercase transition-colors duration-state-change"
              >
                ACTIVATE
              </button>
            </article>
          ))}
        </section>

        {/* RECENT TASKS */}
        <section aria-label="Recent tasks" className="hud-chamfer bg-surface-container/90 border border-outline p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
            <h2 className="font-headline text-headline-sm text-primary uppercase">RECENT TASKS</h2>
            <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
              {tasks.length} TOTAL
            </span>
          </header>

          {loading ? (
            <HudSkeleton rows={3} />
          ) : tasks.length === 0 ? (
            <EmptyState
              icon="assignment"
              message="No skill tasks executed yet. Use the command bar below to start one."
            />
          ) : (
            <div className="flex flex-col gap-gutter-sm">
              {tasks.map((task) => {
                const chipClass =
                  task.status === 'done'
                    ? 'bg-skills-container border-skills text-on-skills-container'
                    : task.status === 'failed'
                      ? 'bg-character-container border-character text-on-character-container'
                      : 'bg-primary-container border-primary text-on-primary-container';

                return (
                  <div
                    key={task.id}
                    className="p-gutter-md bg-surface-container-low border border-outline-variant rounded-sm flex flex-col gap-gutter-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                      <span className="font-title text-title-md text-on-surface">{task.title}</span>
                      <span className={`px-gutter-sm py-0.5 border rounded-xs font-label text-label-sm uppercase ${chipClass}`}>
                        {task.status}
                      </span>
                    </div>
                    {task.command_text && (
                      <p className="font-body text-body-md text-on-surface-variant">
                        &ldquo;{task.command_text}&rdquo;
                      </p>
                    )}
                    <div className="w-full h-1.5 bg-surface-container rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          task.status === 'failed'
                            ? 'bg-character'
                            : task.status === 'done'
                              ? 'bg-skills'
                              : 'bg-primary'
                        }`}
                        style={{ width: `${task.progress}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Bottom Command Bar */}
        <form
          onSubmit={handleVoiceCommand}
          className="hud-chamfer-sm bg-surface-container border border-skills/70 p-gutter-sm flex items-center gap-gutter-sm"
        >
          <span className="material-symbols-outlined text-skills pl-gutter-xs" aria-hidden="true">
            mic
          </span>
          <label htmlFor="skills-command-input" className="sr-only">
            Speak or type a skill command
          </label>
          <input
            id="skills-command-input"
            type="text"
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            placeholder="Bolen: ek website banao… ya graphic design / search command dein"
            className="flex-1 bg-transparent px-gutter-sm py-gutter-xs font-body text-body-md text-on-surface focus:outline-none"
          />
          <button
            type="submit"
            className="hud-chamfer-sm px-gutter-lg py-gutter-xs bg-skills text-on-skills font-label text-label-md uppercase whitespace-nowrap shrink-0"
          >
            RUN TASK
          </button>
        </form>
      </div>

      <Modal open={writingOpen} title="Writing Workspace" accent="skills" onClose={() => setWritingOpen(false)}>
        <div className="flex flex-col gap-gutter-md">
          <input
            type="text"
            aria-label="Document filename"
            value={writingTitle}
            onChange={(e) => setWritingTitle(e.target.value)}
            className="px-gutter-md py-gutter-sm bg-surface-container-low border border-outline rounded-sm font-label text-label-md text-on-surface"
          />
          <textarea
            rows={7}
            aria-label="Writing content"
            value={writingContent}
            onChange={(e) => setWritingContent(e.target.value)}
            className="p-gutter-md bg-surface-container-low border border-outline rounded-sm font-body text-body-md text-on-surface"
          />
          <div className="flex justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={() => setWritingOpen(false)}
              className="px-gutter-md py-gutter-xs border border-outline text-on-surface rounded-sm font-label text-label-sm uppercase"
            >
              CANCEL
            </button>
            <button
              type="button"
              onClick={() => void handleSaveWriting()}
              className="px-gutter-md py-gutter-xs bg-skills text-on-skills rounded-sm font-label text-label-sm uppercase"
            >
              SAVE TO FILES
            </button>
          </div>
        </div>
      </Modal>
    </HudShell>
  );
}
