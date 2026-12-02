import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { HOLOGRAM_IMAGES } from '../../services/mockStore';
import { useUiModeStore } from '../../store/uiMode';
import { useVoiceSessionStore } from '../../store/voiceSession';
import { supabase } from '../../lib/supabase';
import type { Character, EmotionTag } from '../../types/db';

interface HologramPanelProps {
  character: Character | null;
  characters?: Character[];
  onSwitchCharacter?: (id: string) => void;
  focusMode?: boolean;
}

export function HologramPanel({
  character,
  characters = [],
  onSwitchCharacter,
  focusMode = false,
}: HologramPanelProps) {
  const {
    voiceState,
    activeEmotion,
    liveCaption,
    isMuted,
    micPermissionError,
    lastThinkingSummary,
    startListening,
    sendUtterance,
    interrupt,
    terminate,
    toggleMute,
    stopListening,
  } = useVoiceSessionStore();

  const { thinkingMode, toggleThinkingMode } = useUiModeStore();

  const [showKeyboard, setShowKeyboard] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [showSwitchMenu, setShowSwitchMenu] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [awarenessEnabled, setAwarenessEnabled] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraQuestion, setCameraQuestion] = useState("Describe what I'm visibly doing and the surroundings. If you notice a visible cue that might mean I could use a check-in, describe only the cue and gently ask if I'm okay. Do not assume my feelings or diagnose my mood.");
  const [visionAnswer, setVisionAnswer] = useState('');
  const [visionLoading, setVisionLoading] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!showCamera) {
      setAwarenessEnabled(false);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      return;
    }
    let cancelled = false;
    setCameraError(null);
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false })
      .then((stream) => {
        if (cancelled) { stream.getTracks().forEach((track) => track.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) { videoRef.current.srcObject = stream; void videoRef.current.play().catch(() => {}); }
      })
      .catch((error) => setCameraError(error instanceof Error ? error.message : 'Camera permission or device unavailable.'));
    return () => { cancelled = true; streamRef.current?.getTracks().forEach((track) => track.stop()); streamRef.current = null; };
  }, [showCamera]);

  const analyzeCamera = async (options: { automatic?: boolean } = {}) => {
    if (visionLoading) return;
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) { setCameraError('Camera is not ready yet.'); return; }
    setVisionLoading(true); setVisionAnswer(''); setCameraError(null);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 640; canvas.height = 480;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not capture camera frame.');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const image = canvas.toDataURL('image/jpeg', 0.68);
      const session = supabase ? (await supabase.auth.getSession()).data.session : null;
      const question = options.automatic
        ? 'This is one still image captured with the owner\'s explicit visual-awareness permission. Describe only directly visible activity. Never infer mood, emotion, health, identity, productivity, or intent. If an obvious visible situational cue makes a friendly check-in useful, ask one neutral open-ended question without assumptions. Otherwise return exactly NO_CHECKIN.'
        : cameraQuestion.trim() || 'Describe what you can directly see.';
      const res = await fetch('/api/vision', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}) }, body: JSON.stringify({ image, question }) });
      const data = await res.json().catch(() => ({})) as { answer?: string; error?: string };
      if (!res.ok) throw new Error(data.error || `Vision API error (${res.status})`);
      const answer = data.answer || 'No visual answer returned.';
      if (options.automatic && /^NO_CHECKIN\b/i.test(answer.trim())) {
        setVisionAnswer('No check-in needed right now.');
        return;
      }
      setVisionAnswer(answer);
      useVoiceSessionStore.getState().speakText(answer, character, 'CALM');
    } catch (error) { setCameraError(error instanceof Error ? error.message : 'Vision analysis failed.'); }
    finally { setVisionLoading(false); }
  };

  useEffect(() => {
    if (!showCamera || !awarenessEnabled) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void analyzeCamera({ automatic: true });
    }, 5 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [showCamera, awarenessEnabled, visionLoading]);

  const imgSrc =
    character?.avatar_path ||
    (character ? HOLOGRAM_IMAGES[character.hologram_style] : undefined) ||
    HOLOGRAM_IMAGES['cyan-bust'];

  const statusText =
    voiceState === 'LISTENING'
      ? '● listening'
      : voiceState === 'THINKING'
        ? '● is thinking'
        : voiceState === 'SPEAKING'
          ? '● speaking'
          : '● ready';

  const frameGlow =
    voiceState === 'LISTENING'
      ? 'border-skills shadow-[0_0_24px_rgba(34,197,94,0.22)]'
      : voiceState === 'THINKING'
        ? 'border-warning shadow-[0_0_24px_rgba(245,158,11,0.2)]'
        : voiceState === 'SPEAKING'
          ? 'border-primary shadow-[0_0_28px_rgba(34,211,238,0.28)]'
          : 'border-primary/80';

  const emotionBadgeColor: Record<EmotionTag, string> = {
    CALM: 'text-primary border-primary/50',
    HAPPY: 'text-skills border-skills/50',
    EXCITED: 'text-warning border-warning/50',
    SERIOUS: 'text-on-surface border-outline',
    SAD: 'text-on-surface-variant border-outline',
    ANGRY: 'text-character border-character/50',
    WHISPER: 'text-on-primary-container border-primary/40',
    ROMANTIC: 'text-character border-character/40',
  };

  const handleSubmitText = (e: FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    void sendUtterance(textInput);
    setTextInput('');
  };

  if (!character) {
    return (
      <div className="hud-chamfer flex-1 bg-surface-container/90 border border-primary p-gutter-lg flex flex-col items-center justify-center gap-gutter-md text-center">
        <span className="material-symbols-outlined text-display-lg text-primary" aria-hidden="true">
          face
        </span>
        <p className="font-body text-body-lg text-on-surface-variant">
          No active character configured yet.
        </p>
        <Link
          to="/characters/new"
          className="hud-chamfer-sm px-gutter-lg py-gutter-sm bg-primary text-on-primary font-label text-label-md uppercase"
        >
          CREATE YOUR FIRST CHARACTER
        </Link>
      </div>
    );
  }

  return (
    <div
      className={`hud-chamfer flex-1 bg-surface-container/90 border ${frameGlow} p-gutter-lg flex flex-col items-center justify-between relative transition-colors duration-state-change`}
      data-voice-state={voiceState}
    >
      {/* Top Core Header */}
      <div className="w-full flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowSwitchMenu((s) => !s)}
            className="inline-flex items-center gap-gutter-xs font-label text-label-md text-primary uppercase hover:text-on-primary-container whitespace-nowrap shrink-0"
            aria-expanded={showSwitchMenu}
            aria-label="Switch active character"
          >
            <span>ACTIVE // {character.name.toUpperCase()}</span>
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              expand_more
            </span>
          </button>

          {showSwitchMenu && characters.length > 0 && (
            <div className="absolute left-0 top-7 z-30 w-52 hud-chamfer-sm bg-surface-container-high border border-primary p-gutter-xs flex flex-col gap-gutter-xs">
              {characters.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    onSwitchCharacter?.(c.id);
                    setShowSwitchMenu(false);
                  }}
                  className={`w-full text-left px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm uppercase flex items-center justify-between ${
                    c.id === character.id
                      ? 'bg-primary-container text-primary'
                      : 'text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  <span>{c.name}</span>
                  <span>{c.default_emotion}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-gutter-sm">
          <span
            className={`px-gutter-sm py-0.5 border rounded-xs font-label text-label-sm uppercase tabular-nums ${emotionBadgeColor[activeEmotion]}`}
          >
            EMOTION: {activeEmotion}
          </span>
          {!focusMode && (
            <Link
              to="/live"
              aria-label="Open live focus mode"
              className="w-7 h-7 inline-flex items-center justify-center rounded-sm bg-surface-container-low border border-outline text-primary hover:border-primary"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                open_in_full
              </span>
            </Link>
          )}
        </div>
      </div>

      {/* Holographic Wireframe Bust */}
      <div className="relative my-gutter-md flex items-center justify-center">
        {voiceState !== 'IDLE' && (
          <div
            className={`hud-waveform-ring pointer-events-none absolute -inset-3 rounded-full border ${
              voiceState === 'LISTENING'
                ? 'border-skills/50'
                : voiceState === 'THINKING'
                  ? 'border-warning/50'
                  : 'border-primary/60'
            }`}
          />
        )}

        <div
          className={`relative ${
            focusMode ? 'w-56 sm:w-72 aspect-[3/4]' : 'w-44 lg:w-full lg:max-w-xs aspect-[3/4]'
          } flex items-center justify-center border border-outline bg-surface-container-low overflow-hidden`}
        >
          {!imgError ? (
            <img
              src={imgSrc}
              alt={`Holographic particle wireframe bust of ${character.name}`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-primary/70 gap-gutter-sm p-gutter-md">
              <svg viewBox="0 0 120 140" className="w-28 h-32 text-primary" aria-hidden="true">
                <circle cx="60" cy="46" r="24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
                <path d="M22 126 C26 92, 94 92, 98 126" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <circle cx="51" cy="44" r="2.5" fill="currentColor" />
                <circle cx="69" cy="44" r="2.5" fill="currentColor" />
              </svg>
              <span className="font-label text-label-sm uppercase">{character.name}</span>
            </div>
          )}

          {/* Corner HUD Reticles */}
          <span className="absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2 border-primary pointer-events-none" />
          <span className="absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2 border-primary pointer-events-none" />
          <span className="absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2 border-primary pointer-events-none" />
          <span className="absolute bottom-2 right-2 w-3 h-3 border-b-2 border-r-2 border-primary pointer-events-none" />
        </div>
      </div>

      {/* Status Line & Live Captions */}
      <div className="w-full flex flex-col items-center gap-gutter-xs py-gutter-xs">
        <div className="flex items-center gap-gutter-sm">
          <span
            role="status"
            aria-label={`Assistant state: ${voiceState.toLowerCase()}`}
            className={`font-label text-label-lg uppercase ${
              voiceState === 'LISTENING'
                ? 'text-skills'
                : voiceState === 'THINKING'
                  ? 'text-warning'
                  : 'text-primary'
            }`}
          >
            {statusText}
          </span>
        </div>

        {(liveCaption || lastThinkingSummary) && (
          <div aria-live="polite" className="w-full max-w-md text-center px-gutter-sm">
            {liveCaption && (
              <p dir="auto" className="font-body text-body-md text-on-surface line-clamp-2">
                {liveCaption}
              </p>
            )}
            {thinkingMode && lastThinkingSummary && (
              <p className="font-label text-label-sm text-warning mt-1">{lastThinkingSummary}</p>
            )}
          </div>
        )}

        {micPermissionError && (
          <div className="w-full max-w-md mt-1 p-gutter-sm border border-character/70 bg-character-container/40 rounded-sm text-center">
            <p className="font-body text-body-md text-on-character-container">{micPermissionError}</p>
          </div>
        )}
      </div>

      {/* Keyboard Input Fallback */}
      {showKeyboard && (
        <form onSubmit={handleSubmitText} className="w-full flex items-center gap-gutter-sm pt-gutter-sm">
          <label htmlFor="hud-utterance-input" className="sr-only">
            Type message to {character.name}
          </label>
          <input
            id="hud-utterance-input"
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder={`Type in Hinglish / Urdu / English to ${character.name}...`}
            className="flex-1 px-gutter-md py-gutter-sm bg-surface-container-low border border-outline focus:border-primary focus:outline-none rounded-sm font-body text-body-md text-on-surface"
          />
          <button
            type="submit"
            className="hud-chamfer-sm px-gutter-md py-gutter-sm bg-primary text-on-primary font-label text-label-md uppercase whitespace-nowrap shrink-0"
          >
            SEND
          </button>
        </form>
      )}

      {/* Hexagonal TERMINATE + Mic + Utility Controls */}
      <div className="w-full flex flex-wrap items-center justify-center gap-gutter-md pt-gutter-md border-t border-outline-variant">
        <button
          type="button"
          onClick={() => setShowCamera((v) => !v)}
          aria-label={showCamera ? 'Close camera' : 'Open camera'}
          aria-pressed={showCamera}
          className={`inline-flex items-center justify-center w-10 h-10 rounded-sm border ${showCamera ? 'bg-primary-container border-primary text-primary' : 'bg-surface-container-low border-outline text-on-surface-variant hover:text-primary'}`}
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">{showCamera ? 'videocam_off' : 'videocam'}</span>
        </button>

        <button
          type="button"
          onClick={terminate}
          className="hud-hex inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md bg-character text-on-character font-label text-label-lg uppercase tracking-widest hover:bg-on-character-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-character transition-colors duration-state-change whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
            power_settings_new
          </span>
          <span>TERMINATE</span>
        </button>

        <button
          type="button"
          onPointerDown={(event) => {
            if (voiceState !== 'LISTENING') {
              event.currentTarget.setPointerCapture(event.pointerId);
              startListening();
            }
          }}
          onPointerUp={() => {
            if (voiceState === 'LISTENING') stopListening();
          }}
          onPointerCancel={() => {
            if (voiceState === 'LISTENING') stopListening();
          }}
          onKeyDown={(event) => {
            if ((event.key === ' ' || event.key === 'Enter') && !event.repeat && voiceState !== 'LISTENING') {
              event.preventDefault();
              startListening();
            }
          }}
          onKeyUp={(event) => {
            if ((event.key === ' ' || event.key === 'Enter') && voiceState === 'LISTENING') {
              event.preventDefault();
              stopListening();
            }
          }}
          onBlur={() => {
            if (voiceState === 'LISTENING') stopListening();
          }}
          aria-label="Hold to talk; release to send"
          aria-pressed={voiceState === 'LISTENING'}
          title="Hold to talk — release to send"
          className={`touch-none select-none inline-flex items-center justify-center w-11 h-11 rounded-full border transition-colors duration-state-change ${
            voiceState === 'LISTENING'
              ? 'bg-skills text-on-skills border-skills'
              : 'bg-primary-container border-primary text-primary hover:bg-primary hover:text-on-primary'
          }`}
        >
          <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
            {voiceState === 'LISTENING' ? 'graphic_eq' : 'mic'}
          </span>
        </button>

        {voiceState === 'SPEAKING' && (
          <button
            type="button"
            onClick={interrupt}
            aria-label="Interrupt speaking"
            className="inline-flex items-center justify-center w-10 h-10 rounded-sm bg-surface-container-high border border-warning text-warning hover:bg-warning hover:text-on-warning"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              front_hand
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={toggleMute}
          aria-label={isMuted ? 'Unmute voice output' : 'Mute voice output'}
          aria-pressed={isMuted}
          className={`inline-flex items-center justify-center w-10 h-10 rounded-sm border ${
            isMuted
              ? 'bg-character-container border-character text-on-character-container'
              : 'bg-surface-container-low border-outline text-on-surface-variant hover:text-primary'
          }`}
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            {isMuted ? 'volume_off' : 'volume_up'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setShowKeyboard((k) => !k)}
          aria-label="Toggle keyboard input"
          aria-pressed={showKeyboard}
          className={`inline-flex items-center justify-center w-10 h-10 rounded-sm border ${
            showKeyboard
              ? 'bg-primary-container border-primary text-primary'
              : 'bg-surface-container-low border-outline text-on-surface-variant hover:text-primary'
          }`}
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            keyboard
          </span>
        </button>

        <button
          type="button"
          onClick={toggleThinkingMode}
          aria-label="Toggle high thinking mode"
          aria-pressed={thinkingMode}
          title="Deep Reasoning Thinking Mode"
          className={`inline-flex items-center gap-gutter-xs px-gutter-sm h-10 rounded-sm border font-label text-label-sm uppercase whitespace-nowrap shrink-0 ${
            thinkingMode
              ? 'bg-primary-container border-primary text-primary'
              : 'bg-surface-container-low border-outline text-on-surface-variant hover:text-primary'
          }`}
        >
          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
            psychology
          </span>
          <span>THINK</span>
        </button>
      </div>

      {showCamera && (
        <section className="w-full mt-gutter-md p-gutter-md bg-surface-container-high border border-primary flex flex-col gap-gutter-sm" aria-label="Camera vision panel">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-label text-label-md text-primary uppercase">CAMERA VISION (LOCAL PREVIEW)</h3>
            <button type="button" onClick={() => setShowCamera(false)} className="text-on-surface-variant hover:text-primary" aria-label="Close camera"><span className="material-symbols-outlined">close</span></button>
          </div>
          <video ref={videoRef} autoPlay muted playsInline className="w-full max-h-80 bg-black object-contain" />
          {cameraError && <p className="text-body-sm text-character" role="alert">{cameraError}</p>}
          <label className="font-label text-label-sm text-on-surface-variant" htmlFor="camera-question">Ask about the camera frame</label>
          <input id="camera-question" value={cameraQuestion} onChange={(e) => setCameraQuestion(e.target.value)} className="w-full px-gutter-sm py-gutter-sm bg-surface-container-low border border-outline text-on-surface" placeholder="What is in front of me?" />
          <button type="button" disabled={visionLoading} onClick={() => void analyzeCamera()} className="hud-chamfer-sm px-gutter-md py-gutter-sm bg-primary text-on-primary font-label text-label-md uppercase disabled:opacity-50">{visionLoading ? 'ANALYZING FRAME…' : 'CAPTURE & ASK'}</button>
          <label className="flex items-center gap-gutter-sm font-label text-label-xs text-on-surface-variant">
            <input type="checkbox" checked={awarenessEnabled} onChange={(event) => setAwarenessEnabled(event.target.checked)} />
            ENABLE GENTLE VISUAL CHECK-INS (every 5 minutes while this panel is open)
          </label>
          {visionAnswer && <div className="p-gutter-sm bg-surface-container-low border border-outline text-on-surface text-body-md" aria-live="polite">{visionAnswer}</div>}
          <p className="font-label text-label-xs text-on-surface-variant">Camera runs only while this panel is open. Frames are sent only when you tap Capture & Ask, or every 5 minutes if you explicitly enable visual check-ins. Close this panel to stop the camera.</p>
        </section>
      )}
    </div>
  );
}
