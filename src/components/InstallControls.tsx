import { useEffect, useState } from 'react';

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

export default function InstallControls() {
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallEvent(null);
    };
    setInstalled(window.matchMedia('(display-mode: standalone)').matches);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = async () => {
    if (!installEvent) {
      window.alert('Install Zoya: Microsoft Edge menu (…) → Apps → Install this site as an app. Chrome: menu (…) → Cast, save and share → Install page as app.');
      return;
    }
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === 'accepted') setInstalled(true);
    setInstallEvent(null);
  };

  return (
    <aside className="fixed bottom-4 right-4 z-[100] flex flex-col items-end gap-2">
      <button
        type="button"
        onClick={() => void install()}
        className="hud-chamfer-sm border border-primary bg-surface-container-high px-4 py-2 font-label text-label-sm uppercase tracking-wider text-primary shadow-lg hover:bg-primary-container"
        aria-label="Install Zoya as a desktop app"
      >
        {installed ? '✓ ZOYA INSTALLED' : '↓ INSTALL ZOYA'}
      </button>
      <a
        href="/enable-zoya-startup.ps1"
        download="Enable-Zoya-Startup.ps1"
        className="hud-chamfer-sm border border-outline bg-surface-container px-4 py-2 font-label text-label-sm uppercase tracking-wider text-on-surface-variant hover:border-primary hover:text-primary"
      >
        ↗ OPEN WHEN WINDOWS STARTS
      </a>
    </aside>
  );
}
