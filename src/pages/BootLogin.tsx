import { useEffect, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { isSupabaseConfigured } from '../lib/env';
import { HOLOGRAM_IMAGES } from '../services/mockStore';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';

const BOOT_LINES = [
  'INITIALIZING VOICE CORE... OK',
  'LOADING HOLOGRAPHIC MATRIX... OK',
  'CALIBRATING HINGLISH / URDU PHONEMES... OK',
  'ARMING VISUAL TELEMETRY... OK',
];

export default function BootLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, signIn, signInDemoOwner, sendPasswordReset, loading } = useAuthStore();
  const pushToast = useToastStore((s) => s.push);

  const [bootStep, setBootStep] = useState(0);
  const [bootSkipped, setBootSkipped] = useState(false);
  const [email, setEmail] = useState('owner@awaaz.studio');
  const [password, setPassword] = useState('');
  const [rememberDevice, setRememberDevice] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shake, setShake] = useState(false);

  const destination = (location.state as { from?: string } | null)?.from || '/';

  useEffect(() => {
    if (user) {
      navigate(destination, { replace: true });
    }
  }, [user, navigate, destination]);

  useEffect(() => {
    if (bootSkipped || bootStep >= BOOT_LINES.length) return;
    const timer = window.setTimeout(() => setBootStep((s) => s + 1), 220);
    return () => window.clearTimeout(timer);
  }, [bootStep, bootSkipped]);

  const bootDone = bootSkipped || bootStep >= BOOT_LINES.length;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = await signIn(email, password);
    if (!res.ok) {
      setErrorMsg(res.error || 'ACCESS DENIED');
      setShake(true);
      setTimeout(() => setShake(false), 380);
      return;
    }
    navigate(destination, { replace: true });
  };

  const handleForgot = async () => {
    if (!email.trim()) {
      pushToast('Enter your owner email address first.', 'error');
      return;
    }
    const res = await sendPasswordReset(email.trim());
    if (res.ok) {
      pushToast('Password reset instructions sent if the account exists.', 'success');
    } else {
      pushToast(res.error || 'Could not send reset email.', 'error');
    }
  };

  return (
    <div className="min-h-screen hud-grid-bg bg-surface relative flex flex-col items-center justify-center p-gutter-lg">
      <div className="hud-scanlines pointer-events-none fixed inset-0 z-10" />

      <div className="relative z-20 w-full max-w-md flex flex-col items-center gap-gutter-lg">
        {/* Brand & Hologram Forming */}
        <div className="flex flex-col items-center gap-gutter-sm text-center">
          <div className="relative w-36 h-44 border border-primary/70 bg-surface-container-low overflow-hidden hud-chamfer-sm">
            <img
              src={HOLOGRAM_IMAGES['cyan-bust']}
              alt="Awaaz Studio holographic core"
              className="w-full h-full object-cover opacity-90"
            />
            <span className="absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t-2 border-l-2 border-primary pointer-events-none" />
            <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 border-t-2 border-r-2 border-primary pointer-events-none" />
            <span className="absolute bottom-1.5 left-1.5 w-2.5 h-2.5 border-b-2 border-l-2 border-primary pointer-events-none" />
            <span className="absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-b-2 border-r-2 border-primary pointer-events-none" />
          </div>

          <h1 className="font-display text-display-lg-mobile lg:text-headline-lg text-primary uppercase tracking-wider">
            AWAAZ STUDIO
          </h1>

          {/* Boot telemetry lines */}
          <div className="w-full bg-surface-container-low/90 border border-outline p-gutter-sm rounded-sm text-left">
            {BOOT_LINES.slice(0, bootDone ? BOOT_LINES.length : bootStep + 1).map((line) => (
              <p key={line} className="font-label text-label-sm text-primary/90 leading-relaxed">
                &gt; {line}
              </p>
            ))}
            {!bootDone && (
              <button
                type="button"
                onClick={() => setBootSkipped(true)}
                className="mt-1 font-label text-label-sm text-on-surface-variant hover:text-primary uppercase"
              >
                SKIP BOOT &gt;&gt;
              </button>
            )}
          </div>
        </div>

        {/* Chamfered Owner Login Panel */}
        <section
          aria-label="Owner authentication"
          className={`w-full hud-chamfer bg-surface-container/90 border ${
            errorMsg ? 'border-character' : 'border-primary/70'
          } p-gutter-lg flex flex-col gap-gutter-md ${shake ? 'hud-shake' : ''}`}
        >
          <header className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
            <h2 className="font-headline text-headline-sm text-on-surface uppercase">
              OWNER ACCESS
            </h2>
            <span className="font-label text-label-sm text-on-surface-variant uppercase">
              {isSupabaseConfigured ? 'PRIVATE AUTH' : 'LOCAL DEMO MODE'}
            </span>
          </header>

          {errorMsg && (
            <div
              role="alert"
              className="px-gutter-md py-gutter-sm bg-character-container border border-character text-on-character-container font-label text-label-md uppercase text-center"
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="login-email"
                className="font-label text-label-sm text-on-surface-variant uppercase"
              >
                OWNER EMAIL
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                className="w-full px-gutter-md py-gutter-sm bg-surface-container-low border border-outline focus:border-primary focus:outline-none rounded-sm font-body text-body-md text-on-surface"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="login-password"
                className="font-label text-label-sm text-on-surface-variant uppercase"
              >
                PASSPHRASE
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter passphrase (min 4 chars)"
                autoComplete="current-password"
                className="w-full px-gutter-md py-gutter-sm bg-surface-container-low border border-outline focus:border-primary focus:outline-none rounded-sm font-body text-body-md text-on-surface"
              />
            </div>

            <div className="flex items-center justify-between gap-gutter-sm">
              <label className="inline-flex items-center gap-gutter-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberDevice}
                  onChange={(e) => setRememberDevice(e.target.checked)}
                  className="rounded-xs border-outline bg-surface-container-low text-primary focus:ring-primary"
                />
                <span className="font-body text-body-md text-on-surface-variant">
                  Remember this device
                </span>
              </label>

              <button
                type="button"
                onClick={() => void handleForgot()}
                className="font-label text-label-sm text-primary hover:underline uppercase"
              >
                Forgot password
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="hud-chamfer w-full py-gutter-md bg-primary text-on-primary font-label text-label-lg uppercase tracking-widest hover:bg-on-primary-container disabled:opacity-60 transition-colors duration-state-change"
            >
              {loading ? 'AUTHENTICATING…' : 'ACCESS'}
            </button>
          </form>

          {!isSupabaseConfigured && (
            <div className="pt-gutter-sm border-t border-outline-variant flex flex-col gap-gutter-xs">
              <button
                type="button"
                onClick={() => {
                  signInDemoOwner();
                  navigate(destination, { replace: true });
                }}
                className="hud-chamfer-sm w-full py-gutter-sm bg-surface-container-high border border-outline text-primary hover:border-primary font-label text-label-md uppercase"
              >
                ENTER DEMO WORKSPACE
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
