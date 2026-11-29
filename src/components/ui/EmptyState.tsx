import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: string;
  message: string;
  action?: ReactNode;
}

export function EmptyState({ icon, message, action }: EmptyStateProps) {
  return (
    <div className="hud-chamfer-sm border border-outline bg-surface-container-low/80 p-gutter-xl flex flex-col items-center justify-center text-center gap-gutter-md">
      <span className="material-symbols-outlined text-display-lg text-primary/70" aria-hidden="true">
        {icon}
      </span>
      <p className="font-body text-body-lg text-on-surface-variant max-w-md">{message}</p>
      {action}
    </div>
  );
}

export function HudSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-gutter-sm" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="hud-chamfer-sm h-16 bg-surface-container-low border border-outline-variant animate-pulse"
        />
      ))}
    </div>
  );
}
