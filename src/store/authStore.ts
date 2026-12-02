import { create } from 'zustand';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { DEMO_OWNER_ID } from '../services/mockStore';

export interface AuthUser {
  id: string;
  email: string;
  isAnonymous?: boolean;
}

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  initialized: boolean;
  init: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signInDemoOwner: () => void;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
}

const DEMO_SESSION_KEY = 'zoya_guest_session';

function guestUser(): AuthUser {
  return { id: DEMO_OWNER_ID, email: 'guest@zoya.local', isAnonymous: true };
}

function readGuestSession(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DEMO_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    return parsed && typeof parsed.id === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

function writeGuestSession(user: AuthUser | null) {
  if (typeof window === 'undefined') return;
  try {
    if (user) window.localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(user));
    else window.localStorage.removeItem(DEMO_SESSION_KEY);
  } catch {
    // The app can still run if storage is unavailable.
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: false,
  initialized: false,

  init: async () => {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data } = await supabase.auth.getSession();
        let session = data.session;
        if (!session) {
          const { data: anonymousData, error } = await supabase.auth.signInAnonymously();
          if (!error) session = anonymousData.session;
          else console.warn('Anonymous access is not enabled in Supabase:', error.message);
        }
        if (session?.user) {
          const user = {
            id: session.user.id,
            email: session.user.email ?? 'guest@zoya.local',
            isAnonymous: Boolean(session.user.is_anonymous),
          };
          set({ user, initialized: true });
          supabase.auth.onAuthStateChange((_event, nextSession) => {
            if (nextSession?.user) {
              set({
                user: {
                  id: nextSession.user.id,
                  email: nextSession.user.email ?? 'guest@zoya.local',
                  isAnonymous: Boolean(nextSession.user.is_anonymous),
                },
              });
            }
          });
          return;
        }
      } catch (error) {
        console.warn('Could not initialize anonymous session:', error);
      }
    }

    const existing = readGuestSession() ?? guestUser();
    writeGuestSession(existing);
    set({ user: existing, initialized: true });
  },

  signIn: async () => ({ ok: false, error: 'Zoya uses private guest access; no login is required.' }),

  signInDemoOwner: () => {
    const user = guestUser();
    writeGuestSession(user);
    set({ user, initialized: true, loading: false });
  },

  signOut: async () => {
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.auth.signOut();
        const { data } = await supabase.auth.signInAnonymously();
        if (data.user) {
          set({ user: { id: data.user.id, email: 'guest@zoya.local', isAnonymous: true } });
          return;
        }
      } catch (error) {
        console.warn('Could not refresh guest session:', error);
      }
    }
    const user = guestUser();
    writeGuestSession(user);
    set({ user });
  },

  sendPasswordReset: async () => ({
    ok: false,
    error: 'Password reset is unavailable because Zoya does not use login.',
  }),
}));
