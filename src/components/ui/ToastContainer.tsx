import { useToastStore } from '../../store/toastStore';

export function ToastContainer() {
  const { toasts, dismiss } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-gutter-sm w-full max-w-md px-gutter-md pointer-events-none"
    >
      {toasts.map((t) => {
        const toneClasses =
          t.tone === 'success'
            ? 'border-skills bg-skills-container/95 text-on-skills-container'
            : t.tone === 'error'
              ? 'border-character bg-character-container/95 text-on-character-container'
              : 'border-primary bg-surface-container-high/95 text-on-surface';

        return (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto hud-chamfer-sm border px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-md ${toneClasses}`}
          >
            <span className="font-body text-body-md">{t.message}</span>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="text-on-surface-variant hover:text-on-surface shrink-0"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
