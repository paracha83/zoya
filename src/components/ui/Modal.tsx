import { useEffect, type ReactNode } from 'react';

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  accent?: 'primary' | 'character' | 'skills';
}

export function Modal({ open, title, onClose, children, accent = 'primary' }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const borderClass =
    accent === 'character'
      ? 'border-character'
      : accent === 'skills'
        ? 'border-skills'
        : 'border-primary';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-surface/80 backdrop-blur-xs p-gutter-md"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`hud-chamfer w-full max-w-lg bg-surface-container border ${borderClass} p-gutter-lg flex flex-col gap-gutter-md`}
      >
        <header className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
          <h2 className="font-headline text-headline-sm text-on-surface uppercase">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="w-8 h-8 inline-flex items-center justify-center rounded-sm bg-surface-container-low border border-outline text-on-surface-variant hover:text-primary"
          >
            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div>{children}</div>
      </div>
    </div>
  );
}
