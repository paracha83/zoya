import { useEffect, type ReactNode } from 'react';
import { useAuthStore } from '../../store/authStore';

export function AuthGuard({ children }: { children: ReactNode }) {
  const { initialized, init } = useAuthStore();

  useEffect(() => {
    if (!initialized) void init();
  }, [initialized, init]);

  if (!initialized) {
    return (
      <div className="min-h-screen hud-grid-bg bg-surface flex items-center justify-center">
        <div className="hud-chamfer border border-primary bg-surface-container p-gutter-xl text-center">
          <p className="font-label text-label-lg text-primary uppercase">STARTING ZOYA…</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
