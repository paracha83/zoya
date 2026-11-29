import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HudShell } from '../components/hud/HudShell';
import { getUserSettings, updateUserSettings } from '../services/dataService';
import { useToastStore } from '../store/toastStore';
import type { UserSettings } from '../types/db';

function HudSwitch({
  checked,
  onToggle,
  label,
}: {
  checked: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors duration-state-change ${
        checked
          ? 'border-primary bg-primary-container'
          : 'border-outline bg-surface-container-low'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 rounded-full transition-transform duration-state-change ${
          checked ? 'translate-x-5 bg-primary' : 'translate-x-0 bg-on-surface-variant'
        }`}
      />
    </button>
  );
}

export default function NotificationSettings() {
  const pushToast = useToastStore((s) => s.push);
  const [form, setForm] = useState<UserSettings | null>(null);
  const [statusCaption, setStatusCaption] = useState('All notification channels synced.');

  useEffect(() => {
    void getUserSettings().then(setForm);
  }, []);

  if (!form) {
    return (
      <HudShell breadcrumb="SETTING / NOTIFICATIONS" backTo="/settings">
        <div className="max-w-6xl w-full mx-auto p-gutter-lg font-label text-label-md text-primary">
          LOADING NOTIFICATION CHANNELS…
        </div>
      </HudShell>
    );
  }

  const handleSave = async () => {
    await updateUserSettings({
      notif_daily_brief: form.notif_daily_brief,
      notif_daily_brief_time: form.notif_daily_brief_time,
      notif_task_complete: form.notif_task_complete,
      notif_wake_chime: form.notif_wake_chime,
      quiet_hours_start: form.quiet_hours_start,
      quiet_hours_end: form.quiet_hours_end,
      quiet_mute_live_focus: form.quiet_mute_live_focus,
      alert_volume: form.alert_volume,
      character_voice_summary: form.character_voice_summary,
    });
    setStatusCaption('Notification preferences saved to Aiza core.');
    pushToast('All notification channels synced.', 'success');
  };

  const handleReset = () => {
    setForm({
      ...form,
      notif_daily_brief: true,
      notif_daily_brief_time: '08:30',
      notif_task_complete: true,
      notif_wake_chime: false,
      quiet_hours_start: '23:00',
      quiet_hours_end: '07:00',
      quiet_mute_live_focus: true,
      alert_volume: 75,
      character_voice_summary: true,
    });
    setStatusCaption('Defaults staged — press SAVE SETTINGS to apply.');
  };

  return (
    <HudShell breadcrumb="SETTING / NOTIFICATIONS" backTo="/settings" showVisualHubFooter={false}>
      <div className="max-w-6xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left Settings Sidebar (Desktop) */}
        <aside className="hidden lg:flex lg:col-span-4 flex-col gap-gutter-md">
          <article className="hud-chamfer bg-surface-container/85 border border-setting/60 p-gutter-lg flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="w-2 h-2 rounded-full bg-setting" aria-hidden="true" />
                <h2 className="font-headline text-headline-sm text-setting uppercase">SETTING NODE</h2>
              </div>
              <Link
                to="/"
                className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-primary hover:underline uppercase"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  arrow_back
                </span>
                <span>HUD</span>
              </Link>
            </header>

            <nav aria-label="Settings sections" className="flex flex-col gap-gutter-xs">
              <Link
                to="/settings"
                className="hud-chamfer-sm px-gutter-md py-gutter-sm bg-surface-container-low border border-outline-variant text-on-surface-variant hover:text-on-surface font-label text-label-md uppercase flex items-center justify-between"
              >
                <span>Account &amp; Language</span>
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  chevron_right
                </span>
              </Link>
              <Link
                to="/settings"
                className="hud-chamfer-sm px-gutter-md py-gutter-sm bg-surface-container-low border border-outline-variant text-on-surface-variant hover:text-on-surface font-label text-label-md uppercase flex items-center justify-between"
              >
                <span>Mic &amp; Wake Word</span>
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  chevron_right
                </span>
              </Link>
              <div className="hud-chamfer-sm px-gutter-md py-gutter-sm bg-primary-container/60 border border-primary text-primary font-label text-label-md uppercase flex items-center justify-between">
                <span>Notifications</span>
                <span className="w-2 h-2 rounded-full bg-primary" aria-hidden="true" />
              </div>
              <Link
                to="/settings"
                className="hud-chamfer-sm px-gutter-md py-gutter-sm bg-surface-container-low border border-outline-variant text-on-surface-variant hover:text-on-surface font-label text-label-md uppercase flex items-center justify-between"
              >
                <span>Connected Services</span>
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  chevron_right
                </span>
              </Link>
            </nav>

            <div className="pt-gutter-sm border-t border-outline-variant flex items-center justify-between">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                ACTIVE VOICE
              </span>
              <span className="font-label text-label-sm text-primary uppercase">AIZA-01</span>
            </div>
          </article>
        </aside>

        {/* Right Notification Controls */}
        <section aria-label="Notification Settings" className="lg:col-span-8 flex flex-col gap-gutter-lg">
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <div>
              <h1 className="font-display text-display-lg-mobile lg:text-headline-lg text-on-surface uppercase">
                NOTIFICATION SETTINGS
              </h1>
              <p className="font-body text-body-md text-on-surface-variant">
                Configure HUD chimes, daily brief alerts, and quiet hours for Aiza and active skill tasks.
              </p>
            </div>
            <span
              role="status"
              className="shrink-0 inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-xs bg-skills-container border border-skills text-on-skills-container font-label text-label-sm uppercase"
            >
              <span className="w-2 h-2 rounded-full bg-skills" aria-hidden="true" />
              <span>ALERTS ARMED</span>
            </span>
          </div>

          {/* Group 1: Voice & Brief Alerts */}
          <article className="hud-chamfer bg-surface-container/85 border border-outline p-gutter-lg flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
              <h2 className="font-headline text-headline-sm text-primary uppercase">
                VOICE &amp; BRIEF ALERTS
              </h2>
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                {[form.notif_daily_brief, form.notif_task_complete, form.notif_wake_chime].filter(Boolean).length} ACTIVE
              </span>
            </header>

            <div className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-md">
                <div>
                  <p className="font-title text-title-md text-on-surface">Daily Morning Brief</p>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Play Hinglish summary chime at {form.notif_daily_brief_time}.
                  </p>
                </div>
                <div className="flex items-center gap-gutter-sm">
                  <input
                    type="time"
                    aria-label="Daily morning brief time"
                    value={form.notif_daily_brief_time}
                    onChange={(e) => setForm({ ...form, notif_daily_brief_time: e.target.value })}
                    className="px-gutter-sm py-gutter-xs bg-surface-container-low border border-outline rounded-sm font-label text-label-sm text-on-surface"
                  />
                  <HudSwitch
                    checked={form.notif_daily_brief}
                    label="Toggle Daily Morning Brief"
                    onToggle={() => setForm({ ...form, notif_daily_brief: !form.notif_daily_brief })}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-gutter-md pt-gutter-sm border-t border-outline-variant">
                <div>
                  <p className="font-title text-title-md text-on-surface">Skills Hub Task Completion</p>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Notify when Website Builder or Design Studio finishes a job.
                  </p>
                </div>
                <HudSwitch
                  checked={form.notif_task_complete}
                  label="Toggle Skills Hub Task Completion"
                  onToggle={() => setForm({ ...form, notif_task_complete: !form.notif_task_complete })}
                />
              </div>

              <div className="flex items-center justify-between gap-gutter-md pt-gutter-sm border-t border-outline-variant">
                <div>
                  <p className="font-title text-title-md text-on-surface">Wake Word Detection Chime</p>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Play a subtle cyan telemetry ping when &ldquo;Hey Aiza&rdquo; triggers.
                  </p>
                </div>
                <HudSwitch
                  checked={form.notif_wake_chime}
                  label="Toggle Wake Word Detection Chime"
                  onToggle={() => setForm({ ...form, notif_wake_chime: !form.notif_wake_chime })}
                />
              </div>
            </div>
          </article>

          {/* Group 2: Quiet Hours & Delivery Channels */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
            <article className="hud-chamfer bg-surface-container/85 border border-outline p-gutter-lg flex flex-col gap-gutter-md">
              <header className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
                <h2 className="font-headline text-headline-sm text-primary uppercase">QUIET HOURS</h2>
                <HudSwitch
                  checked={form.quiet_mute_live_focus}
                  label="Mute during Live Voice Focus Mode"
                  onToggle={() =>
                    setForm({ ...form, quiet_mute_live_focus: !form.quiet_mute_live_focus })
                  }
                />
              </header>

              <div className="grid grid-cols-2 gap-gutter-md">
                <div className="p-gutter-sm bg-surface-container-low border border-outline rounded-sm">
                  <label
                    htmlFor="quiet-start"
                    className="block font-label text-label-sm text-on-surface-variant uppercase mb-gutter-xs"
                  >
                    START
                  </label>
                  <input
                    id="quiet-start"
                    type="time"
                    value={form.quiet_hours_start}
                    onChange={(e) => setForm({ ...form, quiet_hours_start: e.target.value })}
                    className="w-full bg-transparent font-label text-label-lg text-on-surface tabular-nums focus:outline-none"
                  />
                </div>
                <div className="p-gutter-sm bg-surface-container-low border border-outline rounded-sm">
                  <label
                    htmlFor="quiet-end"
                    className="block font-label text-label-sm text-on-surface-variant uppercase mb-gutter-xs"
                  >
                    END
                  </label>
                  <input
                    id="quiet-end"
                    type="time"
                    value={form.quiet_hours_end}
                    onChange={(e) => setForm({ ...form, quiet_hours_end: e.target.value })}
                    className="w-full bg-transparent font-label text-label-lg text-on-surface tabular-nums focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
                <span className="font-body text-body-md text-on-surface-variant">
                  Mute during Live Voice Focus Mode
                </span>
                <span className="font-label text-label-sm text-primary uppercase">
                  {form.quiet_mute_live_focus ? 'ON' : 'OFF'}
                </span>
              </div>
            </article>

            <article className="hud-chamfer bg-surface-container/85 border border-outline p-gutter-lg flex flex-col gap-gutter-md">
              <header className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
                <h2 className="font-headline text-headline-sm text-primary uppercase">
                  DELIVERY &amp; TONE
                </h2>
                <span className="font-label text-label-sm text-primary tabular-nums">
                  {form.alert_volume}%
                </span>
              </header>

              <div className="flex flex-col gap-gutter-sm">
                <label htmlFor="alert-vol" className="font-body text-body-md text-on-surface-variant">
                  HUD Alert Volume
                </label>
                <input
                  id="alert-vol"
                  type="range"
                  min={0}
                  max={100}
                  value={form.alert_volume}
                  onChange={(e) => setForm({ ...form, alert_volume: Number(e.target.value) })}
                  className="w-full accent-primary bg-surface-container-low cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
                <span className="font-body text-body-md text-on-surface">Character Voice Summary</span>
                <HudSwitch
                  checked={form.character_voice_summary}
                  label="Toggle Character Voice Summary"
                  onToggle={() =>
                    setForm({ ...form, character_voice_summary: !form.character_voice_summary })
                  }
                />
              </div>
            </article>
          </div>

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-end gap-gutter-md pt-gutter-sm">
            <button
              type="button"
              onClick={handleReset}
              className="hud-chamfer-sm inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm bg-surface-container-high border border-outline text-on-surface hover:border-primary hover:text-primary font-label text-label-lg uppercase transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                restart_alt
              </span>
              <span>RESET DEFAULTS</span>
            </button>

            <button
              type="button"
              onClick={() => void handleSave()}
              className="hud-chamfer inline-flex items-center justify-center px-gutter-xl py-gutter-sm bg-primary text-on-primary font-label text-label-lg uppercase tracking-widest hover:bg-on-primary-container transition-colors duration-state-change"
            >
              SAVE SETTINGS
            </button>
          </div>

          <footer className="hud-chamfer-sm bg-surface-container/90 border border-outline px-gutter-lg py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-md">
            <span className="font-label text-label-sm text-on-surface-variant uppercase">
              SETTING // NOTIFICATIONS
            </span>
            <span className="font-body text-body-md text-primary">{statusCaption}</span>
          </footer>
        </section>
      </div>
    </HudShell>
  );
}
