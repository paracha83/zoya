import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HudShell } from '../components/hud/HudShell';
import { Modal } from '../components/ui/Modal';
import {
  exportAllOwnerData,
  getUserSettings,
  resetAllOwnerData,
  updateUserSettings,
} from '../services/dataService';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';
import { useUiModeStore } from '../store/uiMode';
import type { AppLanguage, UserSettings } from '../types/db';
import { getVoicePreferences, saveVoicePreferences, type VoicePreferences } from '../services/voicePreferences';

export default function Settings() {
  const navigate = useNavigate();
  const pushToast = useToastStore((s) => s.push);
  const { user } = useAuthStore();
  const { mode, setMode, thinkingMode, toggleThinkingMode, liveGeminiMode, setLiveGeminiMode } =
    useUiModeStore();

  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deleteStep, setDeleteStep] = useState(0);
  const [serverHealth, setServerHealth] = useState<{ geminiConfigured?: boolean; workersAiConfigured?: boolean; chatConfigured?: boolean; searchConfigured?: boolean; neuralTtsConfigured?: boolean; sttConfigured?: boolean; imageGenerationConfigured?: boolean; visionConfigured?: boolean } | null>(null);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voicePrefs, setVoicePrefs] = useState<VoicePreferences>(() => getVoicePreferences());

  useEffect(() => {
    const loadVoices = () => setAvailableVoices(window.speechSynthesis?.getVoices() ?? []);
    loadVoices();
    window.speechSynthesis?.addEventListener?.('voiceschanged', loadVoices);
    void getUserSettings().then(setSettings);
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.enumerateDevices) {
      void navigator.mediaDevices
        .enumerateDevices()
        .then(setDevices)
        .catch(() => setDevices([]));
    }
    void fetch('/api/health', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((health) => setServerHealth(health || null)).catch(() => setServerHealth(null));
    return () => window.speechSynthesis?.removeEventListener?.('voiceschanged', loadVoices);
  }, []);

  if (!settings) {
    return (
      <HudShell breadcrumb="SETTING / SYSTEM" backTo="/">
        <div className="p-gutter-lg font-label text-label-md text-primary">LOADING SETTINGS…</div>
      </HudShell>
    );
  }

  const mics = devices.filter((d) => d.kind === 'audioinput');
  const speakers = devices.filter((d) => d.kind === 'audiooutput');

  const handleSave = async (patch: Partial<UserSettings>) => {
    const updated = await updateUserSettings(patch);
    setSettings(updated);
    pushToast('Settings updated.', 'success');
  };

  const handleExportData = async () => {
    try {
      const json = await exportAllOwnerData();
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `awaaz-studio-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      pushToast('Downloaded your account data backup. Choose your USB drive as the save destination.', 'success');
    } catch (error) {
      pushToast(error instanceof Error ? error.message : 'Could not export your account data.', 'error');
    }
  };

  const handleTestAudio = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance('Awaaz Studio audio check nominal.');
      window.speechSynthesis.speak(u);
    }
    pushToast('Speaker test signal sent.', 'info');
  };

  const services = [
    { name: 'Speech-to-text (Gemini)', connected: Boolean(serverHealth?.sttConfigured) },
    { name: 'System Voice (Windows / Browser)', connected: availableVoices.length > 0 },
    { name: 'Neural Text-to-Speech (Gemini)', connected: Boolean(serverHealth?.neuralTtsConfigured) },
    { name: 'AI Chat (Gemini / Workers AI)', connected: Boolean(serverHealth?.chatConfigured) },
    { name: 'Grounded Web Search (Gemini)', connected: Boolean(serverHealth?.searchConfigured) },
    { name: 'Image Generation (Gemini)', connected: Boolean(serverHealth?.imageGenerationConfigured) },
    { name: 'Camera Vision (Workers AI)', connected: Boolean(serverHealth?.visionConfigured) && typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices) },
  ];

  return (
    <HudShell breadcrumb="SETTING / SYSTEM" backTo="/">
      <div className="max-w-6xl w-full mx-auto flex-1 flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-outline pb-gutter-md">
          <div>
            <h1 className="font-display text-display-lg-mobile lg:text-headline-lg text-setting uppercase">
              SETTINGS
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Owner account, audio hardware, language preference, privacy, and connected services.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <Link
              to="/settings/notifications"
              className="hud-chamfer-sm px-gutter-md py-gutter-xs bg-primary-container border border-primary text-primary font-label text-label-sm uppercase"
            >
              NOTIFICATIONS
            </Link>
            <Link
              to="/updates"
              className="hud-chamfer-sm px-gutter-md py-gutter-xs bg-surface-container-high border border-outline text-on-surface hover:border-primary font-label text-label-sm uppercase"
            >
              UPDATES &amp; UPGRADES
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
          {/* Account & Language */}
          <section className="hud-chamfer bg-surface-container/90 border border-outline p-gutter-lg flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-primary uppercase">
              ACCOUNT &amp; LANGUAGE
            </h2>
            <div className="p-gutter-sm bg-surface-container-low border border-outline-variant rounded-sm flex items-center justify-between">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">OWNER</span>
              <span className="font-body text-body-md text-on-surface">{user?.email || 'owner@awaaz.studio'}</span>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="pref-lang" className="font-label text-label-sm text-on-surface-variant uppercase">
                PRIMARY LANGUAGE
              </label>
              <select
                id="pref-lang"
                value={settings.language}
                onChange={(e) => void handleSave({ language: e.target.value as AppLanguage })}
                className="px-gutter-md py-gutter-sm bg-surface-container-low border border-outline rounded-sm font-body text-body-md text-on-surface"
              >
                <option value="hinglish">Hinglish</option>
                <option value="urdu">Urdu (Roman &amp; Nastaliq)</option>
                <option value="hindi">Hindi</option>
                <option value="english">English</option>
              </select>
            </div>

            <div className="flex items-center justify-between pt-gutter-xs">
              <span className="font-body text-body-md text-on-surface">Interface Mode</span>
              <div className="flex gap-gutter-xs">
                {(['hud', 'classic'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`px-gutter-md py-gutter-xs border rounded-sm font-label text-label-sm uppercase ${
                      mode === m
                        ? 'bg-primary-container border-primary text-primary'
                        : 'border-outline text-on-surface-variant'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Audio & Voice Behavior */}
          <section className="hud-chamfer bg-surface-container/90 border border-outline p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-primary uppercase">
                AUDIO &amp; WAKE WORD
              </h2>
              <button
                type="button"
                onClick={handleTestAudio}
                className="px-gutter-sm py-gutter-xs border border-primary text-primary rounded-sm font-label text-label-sm uppercase"
              >
                TEST AUDIO
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-gutter-xs font-label text-label-sm text-on-surface-variant uppercase">
                MICROPHONE
                <select
                  value={settings.mic_device_id ?? 'default'}
                  onChange={(e) => void handleSave({ mic_device_id: e.target.value })}
                  className="px-gutter-sm py-gutter-xs bg-surface-container-low border border-outline rounded-sm font-body text-body-md text-on-surface"
                >
                  <option value="default">System Default Mic</option>
                  {mics.map((d, i) => (
                    <option key={d.deviceId || i} value={d.deviceId}>
                      {d.label || `Microphone ${i + 1}`}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-gutter-xs font-label text-label-sm text-on-surface-variant uppercase">
                SPEAKER
                <select
                  value={settings.speaker_device_id ?? 'default'}
                  onChange={(e) => void handleSave({ speaker_device_id: e.target.value })}
                  className="px-gutter-sm py-gutter-xs bg-surface-container-low border border-outline rounded-sm font-body text-body-md text-on-surface"
                >
                  <option value="default">System Default Speaker</option>
                  {speakers.map((d, i) => (
                    <option key={d.deviceId || i} value={d.deviceId}>
                      {d.label || `Speaker ${i + 1}`}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-gutter-sm cursor-pointer font-body text-body-md text-on-surface">
                <input
                  type="checkbox"
                  checked={settings.wake_word_enabled}
                  onChange={(e) => void handleSave({ wake_word_enabled: e.target.checked })}
                  className="rounded-xs border-outline bg-surface-container-low text-primary"
                />
                <span>Wake Word ({settings.wake_word || 'Hey Aiza'})</span>
              </label>
            </div>

            <label className="flex flex-col gap-gutter-xs font-label text-label-sm text-on-surface-variant uppercase">
              <span className="flex justify-between">
                <span>INTERRUPTION SENSITIVITY</span>
                <span className="text-primary tabular-nums">{settings.interruption_sensitivity}%</span>
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={settings.interruption_sensitivity}
                onChange={(e) =>
                  void handleSave({ interruption_sensitivity: Number(e.target.value) })
                }
                className="accent-primary"
              />
            </label>
          </section>

          {/* Natural voice selection */}
          <section className="hud-chamfer bg-surface-container/90 border border-outline p-gutter-lg flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-primary uppercase">ZOYA VOICE IDENTITY</h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Choose a female or male voice for this laptop. Available voices depend on the voices installed in Windows and the browser.
            </p>
            <div className="grid grid-cols-2 gap-gutter-sm">
              {(['female', 'male'] as const).map((gender) => (
                <button key={gender} type="button"
                  onClick={() => { const next = saveVoicePreferences({ gender, voiceName: '' }); setVoicePrefs(next); }}
                  aria-pressed={voicePrefs.gender === gender}
                  className={`hud-chamfer-sm border p-gutter-md font-label text-label-md uppercase ${voicePrefs.gender === gender ? 'border-primary bg-primary-container text-primary' : 'border-outline bg-surface-container-low text-on-surface'}`}>
                  {gender === 'female' ? '♀ FEMALE VOICE' : '♂ MALE VOICE'}
                </button>
              ))}
            </div>
            <label className="flex flex-col gap-gutter-xs font-label text-label-sm text-on-surface-variant uppercase">
              URDU / SPEECH LANGUAGE
              <select value={voicePrefs.language} onChange={(e) => { const next = saveVoicePreferences({ language: e.target.value as VoicePreferences['language'], voiceName: '' }); setVoicePrefs(next); }}
                className="px-gutter-sm py-gutter-xs bg-surface-container-low border border-outline rounded-sm font-body text-body-md text-on-surface">
                <option value="ur-PK">Urdu (Pakistan)</option>
                <option value="ur-IN">Urdu</option>
                <option value="hi-IN">Hindi</option>
                <option value="en-IN">English (India)</option>
              </select>
            </label>
            <label className="flex flex-col gap-gutter-xs font-label text-label-sm text-on-surface-variant uppercase">
              INSTALLED SYSTEM VOICE
              <select value={voicePrefs.voiceName} onChange={(e) => { const next = saveVoicePreferences({ voiceName: e.target.value }); setVoicePrefs(next); }}
                className="px-gutter-sm py-gutter-xs bg-surface-container-low border border-outline rounded-sm font-body text-body-md text-on-surface">
                <option value="">Automatic best match ({voicePrefs.gender})</option>
                {availableVoices.map((voice) => <option key={`${voice.name}-${voice.lang}`} value={voice.name}>{voice.name} — {voice.lang}</option>)}
              </select>
            </label>
            <div className="flex flex-wrap gap-gutter-sm items-center">
              <button type="button" onClick={() => {
                if (!('speechSynthesis' in window)) return;
                window.speechSynthesis.cancel();
                const sample = new SpeechSynthesisUtterance('السلام علیکم! میں زویا ہوں۔ آپ مجھ سے اردو میں بات کر سکتے ہیں۔');
                sample.lang = voicePrefs.language;
                const chosen = availableVoices.find((v) => v.name === voicePrefs.voiceName) ?? availableVoices.find((v) => v.lang.toLowerCase().startsWith(voicePrefs.language.slice(0,2))) ?? null;
                if (chosen) sample.voice = chosen;
                sample.pitch = voicePrefs.gender === 'female' ? 1.08 : 0.92;
                window.speechSynthesis.speak(sample);
              }} className="px-gutter-md py-gutter-xs border border-primary text-primary rounded-sm font-label text-label-sm uppercase">TEST SELECTED VOICE</button>
              <span className="font-body text-body-xs text-on-surface-variant">{availableVoices.length} system voices detected</span>
            </div>
            {availableVoices.length === 0 && <p className="font-body text-body-xs text-character">No system voices detected yet. Install Urdu speech voices in Windows language settings and reopen Zoya.</p>}
            <p className="font-body text-body-xs text-on-surface-variant">
              Note: the browser does not report voice gender reliably. The gender choice adjusts the best available system voice; a true natural Urdu male/female neural voice requires a configured cloud speech provider.
            </p>
          </section>

          {/* Connected Services & AI Mode */}
          <section className="hud-chamfer bg-surface-container/90 border border-outline p-gutter-lg flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-primary uppercase">
              CONNECTED SERVICES
            </h2>

            <div className="flex flex-wrap items-center justify-between gap-gutter-sm p-gutter-sm bg-surface-container-low border border-outline-variant rounded-sm">
              <label className="inline-flex items-center gap-gutter-sm cursor-pointer font-body text-body-md text-on-surface">
                <input
                  type="checkbox"
                  checked={liveGeminiMode}
                  onChange={(e) => setLiveGeminiMode(e.target.checked)}
                  className="rounded-xs border-outline bg-surface-container text-primary"
                />
                <span>Use Live Server AI (/api/chat)</span>
              </label>
              <label className="inline-flex items-center gap-gutter-sm cursor-pointer font-body text-body-md text-on-surface">
                <input type="checkbox" checked={settings.learn_automatically} onChange={(e) => void handleSave({ learn_automatically: e.target.checked })} className="rounded-xs border-outline bg-surface-container text-primary" />
                <span>Learn from explicit remember requests</span>
              </label>
              <label className="inline-flex items-center gap-gutter-sm cursor-pointer font-body text-body-md text-on-surface">
                <input
                  type="checkbox"
                  checked={thinkingMode}
                  onChange={toggleThinkingMode}
                  className="rounded-xs border-outline bg-surface-container text-primary"
                />
                <span>High Thinking Mode</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              {services.map((srv) => (
                <div
                  key={srv.name}
                  className="p-gutter-sm bg-surface-container-low border border-outline-variant rounded-sm flex items-center justify-between"
                >
                  <span className="font-body text-body-md text-on-surface">{srv.name}</span>
                  <span
                    className={`px-gutter-sm py-0.5 rounded-xs font-label text-label-sm uppercase ${
                      srv.connected
                        ? 'bg-skills-container border border-skills text-on-skills-container'
                        : 'bg-character-container border border-character text-on-character-container'
                    }`}
                  >
                    {srv.connected ? 'CONNECTED' : 'STANDBY'}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Data, Privacy & Sign Out */}
          <section className="hud-chamfer bg-surface-container/90 border border-outline p-gutter-lg flex flex-col justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-sm text-primary uppercase">
                DATA &amp; PRIVACY
              </h2>
              <p className="font-body text-body-md text-on-surface-variant">
                Export all characters, memories, notes, and transcripts as JSON, or reset local owner data.
              </p>
              <div className="flex flex-wrap gap-gutter-sm">
                <button
                  type="button"
                  onClick={handleExportData}
                  className="px-gutter-md py-gutter-xs border border-primary text-primary rounded-sm font-label text-label-sm uppercase"
                >
                  EXPORT DATA
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteStep(1)}
                  className="px-gutter-md py-gutter-xs border border-character text-character rounded-sm font-label text-label-sm uppercase"
                >
                  DELETE DATA
                </button>
              </div>
            </div>

            <p className="font-body text-body-sm text-on-surface-variant">Zoya uses a private guest session on this device. There is no sign-in required.</p>
            <div className="pt-gutter-md border-t border-outline-variant flex justify-end">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="hud-chamfer-sm px-gutter-xl py-gutter-sm bg-character text-on-character font-label text-label-md uppercase"
              >
                BACK TO ZOYA
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Double-confirm delete modal */}
      <Modal
        open={deleteStep > 0}
        title={deleteStep === 1 ? 'Delete Owner Data (Step 1 of 2)' : 'Final Confirmation (Step 2 of 2)'}
        accent="character"
        onClose={() => setDeleteStep(0)}
      >
        <div className="flex flex-col gap-gutter-md">
          <p className="font-body text-body-md text-on-surface">
            {deleteStep === 1
              ? 'Are you sure you want to delete all characters, memories, notes, and project files?'
              : 'This action resets the workspace to initial defaults and cannot be undone. Proceed?'}
          </p>
          <div className="flex justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={() => setDeleteStep(0)}
              className="px-gutter-md py-gutter-xs border border-outline text-on-surface rounded-sm font-label text-label-sm uppercase"
            >
              CANCEL
            </button>
            {deleteStep === 1 ? (
              <button
                type="button"
                onClick={() => setDeleteStep(2)}
                className="px-gutter-md py-gutter-xs bg-character text-on-character rounded-sm font-label text-label-sm uppercase"
              >
                CONTINUE
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  resetAllOwnerData();
                  setDeleteStep(0);
                  pushToast('Workspace data reset to initial state.', 'info');
                  navigate('/');
                }}
                className="px-gutter-md py-gutter-xs bg-character text-on-character rounded-sm font-label text-label-sm uppercase"
              >
                CONFIRM DELETE ALL
              </button>
            )}
          </div>
        </div>
      </Modal>
    </HudShell>
  );
}
