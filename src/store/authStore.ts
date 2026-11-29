import { create } from 'zustand';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { DEMO_OWNER_ID } from '../services/mockStore';

export interface AuthUser {
  id: string;
  email: string;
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

const DEMO_SESSION_KEY = 'awaaz_demo_session';

function readDemoSession(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(DEMO_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    if (parsed && typeof parsed.id === 'string' && typeof parsed.email === 'string') {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeDemoSession(user: AuthUser | null) {
  if (typeof window === 'undefined') return;
  try {
    if (user) {
      window.sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(user));
    } else {
      window.sessionStorage.removeItem(DEMO_SESSION_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: false,
  initialized: false,

  init: async () => {
    // Support ?autostart=1 to enter HUD immediately in verification/demo mode
    if (typeof window !== 'undefined' && !isSupabaseConfigured) {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        const demoUser = { id: DEMO_OWNER_ID, email: 'owner@awaaz.studio' };
        writeDemoSession(demoUser);
        set({
          user: demoUser,
          initialized: true,
        });
        return;
      }

      const existing = readDemoSession();
      if (existing) {
        set({ user: existing, initialized: true });
        return;
      }
    }

    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.auth.getSession();
      const sUser = data.session?.user;
      set({
        user: sUser ? { id: sUser.id, email: sUser.email ?? 'owner@awaaz.studio' } : null,
        initialized: true,
      });
      supabase.auth.onAuthStateChange((_event, session) => {
        const u = session?.user;
        set({
          user: u ? { id: u.id, email: u.email ?? 'owner@awaaz.studio' } : null,
        });
      });
      return;
    }

    set({ initialized: true });
  },

  signIn: async (email: string, password: string) => {
    set({ loading: true });
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@') || password.length < 4) {
      set({ loading: false });
      return { ok: false, error: 'ACCESS DENIED' };
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      set({ loading: false });
      if (error || !data.user) {
        return { ok: false, error: 'ACCESS DENIED' };
      }
      set({ user: { id: data.user.id, email: data.user.email ?? cleanEmail } });
      return { ok: true };
    }

    // Demo owner authentication when Supabase backend is not yet connected
    await new Promise((r) => setTimeout(r, 320));
    if (password.toLowerCase() === 'wrong' || password.toLowerCase() === 'denied') {
      set({ loading: false });
      return { ok: false, error: 'ACCESS DENIED' };
    }

    const demoUser = { id: DEMO_OWNER_ID, email: cleanEmail };
    writeDemoSession(demoUser);
    set({
      loading: false,
      user: demoUser,
    });
    return { ok: true };
  },

  signInDemoOwner: () => {
    const demoUser = { id: DEMO_OWNER_ID, email: 'owner@awaaz.studio' };
    writeDemoSession(demoUser);
    set({
      user: demoUser,
      initialized: true,
      loading: false,
    });
  },

  signOut: async () => {
    writeDemoSession(null);
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    set({ user: null });
  },

  sendPasswordReset: async (email: string) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      if (error) return { ok: false, error: error.message };
    }
    return { ok: true };
  },
}));
