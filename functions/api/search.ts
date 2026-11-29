import { verifySupabaseJwt } from './_auth';

interface Env {
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  CF_AI_GATEWAY_URL?: string;
  SEARCH_PROVIDER_API_KEY?: string;
}

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const auth = await verifySupabaseJwt(context.request, context.env);
  if (!auth.authorized) {
    return Response.json({ error: auth.error }, { status: 401 });
  }
  const body = (await context.request.json().catch(() => null)) as { query?: string } | null;
  if (!body?.query) {
    return Response.json({ error: 'query is required' }, { status: 400 });
  }
  // TODO(provider): Wire Cloudflare AI Gateway search grounding provider using SEARCH_PROVIDER_API_KEY
  return Response.json({ error: 'AI Gateway Search provider pending configuration' }, { status: 501 });
};
