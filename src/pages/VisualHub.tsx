import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { HudShell } from '../components/hud/HudShell';
import { useGestures, type DetectedGestureKey } from '../hooks/useGestures';
import { listGestures, updateGesture } from '../services/dataService';
import { useToastStore } from '../store/toastStore';
import { useVoiceSessionStore } from '../store/voiceSession';
import type { GestureMapping } from '../types/db';

const ACTION_OPTIONS = [
  { value: 'pause_audio', label: 'Stop / Pause Audio' },
  { value: 'confirm', label: 'Confirm / Trigger Mic' },
  { value: 'next_character', label: 'Next Character' },
  { value: 'previous_character', label: 'Previous Character' },
];

export default function VisualHub() {
  const [params] = useSearchParams();
  const pushToast = useToastStore((s) => s.push);
  const { terminate, startListening, cycleCharacter } = useVoiceSessionStore();

  const [tab, setTab] = useState<'visual' | 'gesture'>(
    params.get('tab') === 'gesture' ? 'gesture' : 'visual'
  );
  const [gestures, setGestures] = useState<GestureMapping[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    void listGestures().then(setGestures);
  }, []);

  const handleDetected = useCallback(
    (key: DetectedGestureKey) => {
      if (!key) return;
      const mapping = gestures.find((g) => g.gesture_key === key && g.is_enabled);
      if (!mapping) return;
      if (mapping.action === 'pause_audio') {
        terminate();
      } else if (mapping.action === 'confirm') {
        startListening();
      } else if (mapping.action === 'next_character') {
        void cycleCharacter(1);
      } else if (mapping.action === 'previous_character') {
        void cycleCharacter(-1);
      }
      pushToast(`Gesture "${mapping.label || key}" → ${mapping.action}`, 'info');
    },
    [gestures, terminate, startListening, cycleCharacter, pushToast]
  );

  const {
    videoRef,
    permissionState,
    cameraActive,
    lastGesture,
    landmarks,
    requestCamera,
    stopCamera,
    simulateGesture,
  } = useGestures(true, handleDetected);

  const handleActionChange = async (id: string, action: string) => {
    await updateGesture(id, { action });
    setGestures(await listGestures());
    setEditingId(null);
    pushToast('Gesture mapping updated.', 'success');
  };

  const handleToggleEnabled = async (g: GestureMapping) => {
    await updateGesture(g.id, { is_enabled: !g.is_enabled });
    setGestures(await listGestures());
  };

  return (
    <HudShell
      breadcrumb="VISUAL HUB // GESTURE TELEMETRY"
      backTo="/"
      visualHubTab={tab}
      onVisualHubTabChange={setTab}
    >
      <div className="max-w-6xl w-full mx-auto flex-1 flex flex-col gap-gutter-lg">
        {/* Header & Camera Controls */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-outline pb-gutter-md">
          <div>
            <h1 className="font-display text-display-lg-mobile lg:text-headline-lg text-primary uppercase">
              VISUAL HUB
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              In-browser optical gesture recognition. Video frames are processed locally and never uploaded or stored.
            </p>
          </div>

          <div className="flex items-center gap-gutter-sm">
            <span
              role="status"
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-xs bg-skills-container border border-skills text-on-skills-container font-label text-label-sm uppercase"
            >
              <span className="w-2 h-2 rounded-full bg-skills" aria-hidden="true" />
              <span>{cameraActive ? 'GESTURE RECOGNIZING' : 'CAMERA STANDBY'}</span>
            </span>

            <button
              type="button"
              onClick={() => (cameraActive ? stopCamera() : void requestCamera())}
              className={`hud-chamfer-sm px-gutter-md py-gutter-xs border font-label text-label-md uppercase ${
                cameraActive
                  ? 'bg-character-container border-character text-on-character-container'
                  : 'bg-primary text-on-primary border-primary'
              }`}
            >
              {cameraActive ? 'TURN CAMERA OFF' : 'ENABLE CAMERA'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg flex-1">
          {/* Camera Feed + HUD Overlay */}
          <section className="lg:col-span-7 hud-chamfer bg-surface-container/90 border border-outline p-gutter-md flex flex-col gap-gutter-md">
            <div className="relative aspect-video bg-surface-container-low border border-outline overflow-hidden flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
              />

              {!cameraActive && (
                <div className="p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
                  <span className="material-symbols-outlined text-display-lg text-primary" aria-hidden="true">
                    {permissionState === 'denied' ? 'videocam_off' : 'pan_tool'}
                  </span>
                  {permissionState === 'denied' ? (
                    <>
                      <p className="font-body text-body-lg text-on-character-container">
                        Camera permission denied. Allow camera access in your browser settings to use live gestures.
                      </p>
                      <button
                        type="button"
                        onClick={() => void requestCamera()}
                        className="px-gutter-md py-gutter-xs border border-primary text-primary font-label text-label-sm uppercase rounded-sm"
                      >
                        TRY AGAIN
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="font-body text-body-md text-on-surface-variant max-w-md">
                        Camera access is opt-in. Enable camera for live hand-motion tracking, or test mapped gestures below.
                      </p>
                      <button
                        type="button"
                        onClick={() => void requestCamera()}
                        className="hud-chamfer-sm px-gutter-lg py-gutter-sm bg-primary text-on-primary font-label text-label-md uppercase"
                      >
                        REQUEST CAMERA ACCESS
                      </button>
                    </>
                  )}
                </div>
              )}

              {/* HUD Corner Brackets */}
              <span className="absolute top-3 left-3 w-5 h-5 border-t-2 border-l-2 border-primary pointer-events-none" />
              <span className="absolute top-3 right-3 w-5 h-5 border-t-2 border-r-2 border-primary pointer-events-none" />
              <span className="absolute bottom-3 left-3 w-5 h-5 border-b-2 border-l-2 border-primary pointer-events-none" />
              <span className="absolute bottom-3 right-3 w-5 h-5 border-b-2 border-r-2 border-primary pointer-events-none" />

              {/* Detected Hand Skeleton Points */}
              {landmarks.map((pt, i) => (
                <span
                  key={i}
                  className="absolute w-3 h-3 -ml-1.5 -mt-1.5 rounded-full bg-skills border border-on-surface pointer-events-none"
                  style={{ left: `${pt.x * 100}%`, top: `${pt.y * 100}%` }}
                />
              ))}

              {lastGesture && (
                <span className="absolute bottom-4 left-1/2 -translate-x-1/2 px-gutter-md py-1 bg-surface-container/90 border border-primary text-primary font-label text-label-sm uppercase">
                  DETECTED: {lastGesture.replace('_', ' ')}
                </span>
              )}
            </div>

            {/* Quick Gesture Trigger Bar */}
            <div className="flex flex-wrap items-center gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant uppercase mr-gutter-xs">
                TEST GESTURE:
              </span>
              {(['open_palm', 'thumbs_up', 'swipe_left', 'swipe_right'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => simulateGesture(g)}
                  className="px-gutter-sm py-gutter-xs bg-surface-container-low border border-outline hover:border-primary text-on-surface font-label text-label-sm uppercase rounded-sm"
                >
                  {g.replace('_', ' ')}
                </button>
              ))}
            </div>
          </section>

          {/* Gesture Mapping Table */}
          <aside className="lg:col-span-5 hud-chamfer bg-surface-container/90 border border-outline p-gutter-lg flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-primary uppercase border-b border-outline-variant pb-gutter-sm">
              GESTURE MAPPINGS
            </h2>
            <div className="flex flex-col gap-gutter-sm">
              {gestures.map((g) => (
                <div
                  key={g.id}
                  className="p-gutter-md bg-surface-container-low border border-outline-variant rounded-sm flex flex-col gap-gutter-xs"
                >
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-title text-title-md text-on-surface">
                      {g.label || g.gesture_key}
                    </span>
                    <div className="flex items-center gap-gutter-xs">
                      <button
                        type="button"
                        onClick={() => void handleToggleEnabled(g)}
                        className={`px-gutter-sm py-0.5 border rounded-xs font-label text-label-sm uppercase ${
                          g.is_enabled
                            ? 'border-skills text-skills bg-skills-container/40'
                            : 'border-outline text-on-surface-variant'
                        }`}
                      >
                        {g.is_enabled ? 'ON' : 'OFF'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(editingId === g.id ? null : g.id)}
                        className="px-gutter-sm py-0.5 border border-outline text-primary font-label text-label-sm uppercase rounded-xs"
                      >
                        EDIT
                      </button>
                    </div>
                  </div>

                  {editingId === g.id ? (
                    <select
                      aria-label={`Select action for ${g.label || g.gesture_key}`}
                      value={g.action}
                      onChange={(e) => void handleActionChange(g.id, e.target.value)}
                      className="mt-1 px-gutter-sm py-gutter-xs bg-surface-container border border-primary rounded-sm font-label text-label-sm text-on-surface"
                    >
                      {ACTION_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="font-label text-label-sm text-primary uppercase">
                      ACTION: {ACTION_OPTIONS.find((a) => a.value === g.action)?.label || g.action}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </HudShell>
  );
}
