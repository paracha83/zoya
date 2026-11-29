import { verifySupabaseJwt } from './_auth';

interface Env {
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  CF_AI_GATEWAY_URL?: string;
  TTS_PROVIDER_API_KEY?: string;
}

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const auth = await verifySupabaseJwt(context.request, context.env);
  if (!auth.authorized) {
    return Response.json({ error: auth.error }, { status: 401 });
  }
  // TODO(provider): Wire Cloudflare AI Gateway original-voice TTS provider using TTS_PROVIDER_API_KEY
  return Response.json({ error: 'AI Gateway TTS provider pending configuration' }, { status: 501 });
};
