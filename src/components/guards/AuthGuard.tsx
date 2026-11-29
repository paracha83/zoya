import { useEffect, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

export function AuthGuard({ children }: { children: ReactNode }) {
  const { user, initialized, init } = useAuthStore();
  const location = useLocation();

  useEffect(() => {
    if (!initialized) {
      void init();
    }
  }, [initialized, init]);

  if (!initialized) {
    return (
      <div className="min-h-screen hud-grid-bg bg-surface flex items-center justify-center">
        <div className="hud-chamfer border border-primary bg-surface-container p-gutter-xl text-center">
          <p className="font-label text-label-lg text-primary uppercase">INITIALIZING VOICE CORE…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <>{children}</>;
}
