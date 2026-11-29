import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { env } from '../../lib/env';
import { useToastStore } from '../../store/toastStore';
import { useUiModeStore } from '../../store/uiMode';

interface HudShellProps {
  children: ReactNode;
  breadcrumb?: string;
  backTo?: string;
  showVisualHubFooter?: boolean;
  visualHubTab?: 'visual' | 'gesture';
  onVisualHubTabChange?: (tab: 'visual' | 'gesture') => void;
}

export function HudShell({
  children,
  breadcrumb,
  backTo,
  showVisualHubFooter = true,
  visualHubTab = 'visual',
  onVisualHubTabChange,
}: HudShellProps) {
  const navigate = useNavigate();
  const pushToast = useToastStore((s) => s.push);
  const { mode, toggleMode, isOffline } = useUiModeStore();

  const handlePlaceholderLink = (label: string) => {
    pushToast(`${label} — Coming soon in personal telemetry release.`, 'info');
  };

  return (
    <div
      className={`min-h-screen relative flex flex-col justify-between p-gutter-md lg:p-page-margin gap-gutter-md lg:gap-gutter-lg ${
        mode === 'hud' ? 'hud-grid-bg bg-surface' : 'bg-surface-container-low'
      }`}
      data-interface-mode={mode}
    >
      {mode === 'hud' && <div className="hud-scanlines pointer-events-none fixed inset-0 z-10" />}

      {isOffline && (
        <div
          role="alert"
          className="relative z-30 px-gutter-md py-gutter-xs bg-character-container border border-character text-on-character-container font-label text-label-sm uppercase text-center"
        >
          OFFLINE — VOICE SERVICES PAUSED · LOCAL DATA READABLE
        </div>
      )}

      {/* Top Utility Bar (Exact Stitch Shell Parity) */}
      <header className="relative z-20 flex flex-wrap items-center justify-between gap-gutter-md border-b border-outline pb-gutter-sm lg:pb-gutter-md">
        <div className="flex items-center gap-gutter-sm lg:gap-gutter-md">
          {backTo && (
            <button
              type="button"
              onClick={() => navigate(backTo)}
              aria-label="Back"
              className="inline-flex items-center justify-center w-8 h-8 rounded-sm bg-surface-container border border-outline text-primary hover:border-primary"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_back
              </span>
            </button>
          )}

          <Link to="/" className="flex items-center gap-gutter-sm whitespace-nowrap shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-primary" aria-hidden="true" />
            <span className="font-headline text-headline-sm lg:text-headline-md text-primary tracking-wider uppercase">
              AWAAZ STUDIO
            </span>
          </Link>

          <Link
            to="/updates"
            className="px-gutter-sm py-gutter-xs rounded-xs bg-primary-container border border-outline text-on-primary-container font-label text-label-sm tabular-nums hover:border-primary whitespace-nowrap shrink-0"
          >
            {env.VITE_APP_VERSION}
          </Link>

          {breadcrumb && (
            <span className="hidden sm:inline font-label text-label-sm text-on-surface-variant uppercase">
              {breadcrumb}
            </span>
          )}
        </div>

        <nav aria-label="Global utility" className="hidden md:flex flex-wrap items-center gap-gutter-xl">
          <button
            type="button"
            onClick={() => handlePlaceholderLink('Feedback')}
            className="font-label text-label-md text-on-surface-variant hover:text-primary uppercase transition-colors duration-state-change whitespace-nowrap shrink-0"
          >
            Feedback
          </button>
          <button
            type="button"
            onClick={() => handlePlaceholderLink('Manage Billing')}
            className="font-label text-label-md text-on-surface-variant hover:text-primary uppercase transition-colors duration-state-change whitespace-nowrap shrink-0"
          >
            Manage Billing
          </button>
          <button
            type="button"
            onClick={() => handlePlaceholderLink('Support')}
            className="font-label text-label-md text-on-surface-variant hover:text-primary uppercase transition-colors duration-state-change whitespace-nowrap shrink-0"
          >
            Support
          </button>
          <Link
            to="/briefs"
            className="font-label text-label-md text-on-surface-variant hover:text-primary uppercase transition-colors duration-state-change whitespace-nowrap shrink-0"
          >
            Explore
          </Link>
        </nav>

        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={toggleMode}
            aria-label={`Switch to ${mode === 'hud' ? 'classic' : 'HUD'} mode`}
            className="hud-chamfer-sm inline-flex items-center gap-gutter-xs lg:gap-gutter-sm px-gutter-sm lg:px-gutter-md py-gutter-xs bg-surface-container-high border border-outline text-on-surface hover:border-primary hover:text-primary font-label text-label-sm lg:text-label-md uppercase transition-colors duration-state-change whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              tune
            </span>
            <span>{mode === 'hud' ? 'classic' : 'hud'}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-20 flex-1 flex flex-col">{children}</main>

      {/* Bottom VISUAL HUB Strip */}
      {showVisualHubFooter && (
        <footer className="relative z-20 hud-chamfer-sm bg-surface-container/90 border border-outline px-gutter-md lg:px-gutter-lg py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm lg:gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md">
            <Link
              to="/visual-hub"
              className="shrink-0 inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-xs bg-skills-container border border-skills text-on-skills-container font-label text-label-sm uppercase hover:brightness-110"
            >
              <span className="w-2 h-2 rounded-full bg-skills" aria-hidden="true" />
              <span>VISUAL HUB READY</span>
            </Link>
            <span className="hidden sm:inline font-body text-body-md text-on-surface-variant">
              {visualHubTab === 'visual'
                ? 'Camera telemetry standby — gesture recognition armed.'
                : 'Open palm = stop  |  Thumbs up = confirm  |  Swipe = switch character'}
            </span>
          </div>

          <div role="tablist" aria-label="Visual hub views" className="flex items-center gap-gutter-xs lg:gap-gutter-sm">
            <button
              role="tab"
              type="button"
              aria-selected={visualHubTab === 'visual'}
              onClick={() => {
                if (onVisualHubTabChange) onVisualHubTabChange('visual');
                else navigate('/visual-hub');
              }}
              className={`inline-flex items-center gap-gutter-xs px-gutter-sm lg:px-gutter-md py-gutter-xs rounded-sm border font-label text-label-sm lg:text-label-md uppercase whitespace-nowrap shrink-0 ${
                visualHubTab === 'visual'
                  ? 'bg-primary-container border-primary text-on-primary-container'
                  : 'bg-surface-container-low border-outline text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                visibility
              </span>
              <span>visual hub</span>
            </button>
            <button
              role="tab"
              type="button"
              aria-selected={visualHubTab === 'gesture'}
              onClick={() => {
                if (onVisualHubTabChange) onVisualHubTabChange('gesture');
                else navigate('/visual-hub?tab=gesture');
              }}
              className={`inline-flex items-center gap-gutter-xs px-gutter-sm lg:px-gutter-md py-gutter-xs rounded-sm border font-label text-label-sm lg:text-label-md uppercase whitespace-nowrap shrink-0 ${
                visualHubTab === 'gesture'
                  ? 'bg-primary-container border-primary text-on-primary-container'
                  : 'bg-surface-container-low border-outline text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                pan_tool
              </span>
              <span>gesture</span>
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}
