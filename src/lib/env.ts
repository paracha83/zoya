interface EnvConfig {
  VITE_SUPABASE_URL: string;
  VITE_SUPABASE_ANON_KEY: string;
  VITE_API_BASE_URL: string;
  VITE_USE_MOCK_AI: boolean;
  VITE_APP_VERSION: string;
}

const metaEnv = (typeof import.meta !== 'undefined' && import.meta.env) || ({} as Record<string, string>);

export const env: EnvConfig = {
  VITE_SUPABASE_URL: String(metaEnv.VITE_SUPABASE_URL ?? '').trim(),
  VITE_SUPABASE_ANON_KEY: String(metaEnv.VITE_SUPABASE_ANON_KEY ?? '').trim(),
  VITE_API_BASE_URL: String(metaEnv.VITE_API_BASE_URL ?? '/api').trim() || '/api',
  VITE_USE_MOCK_AI: String(metaEnv.VITE_USE_MOCK_AI ?? 'true').toLowerCase() !== 'false',
  VITE_APP_VERSION: String(metaEnv.VITE_APP_VERSION ?? 'v2.4.1').trim() || 'v2.4.1',
};

export const isSupabaseConfigured = Boolean(
  env.VITE_SUPABASE_URL &&
    env.VITE_SUPABASE_ANON_KEY &&
    env.VITE_SUPABASE_URL.startsWith('http')
);
