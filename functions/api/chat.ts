import { verifySupabaseJwt } from './_auth';

interface Env {
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  CF_AI_GATEWAY_URL?: string;
  LLM_PROVIDER_API_KEY?: string;
}

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const auth = await verifySupabaseJwt(context.request, context.env);
  if (!auth.authorized) {
    return Response.json({ error: auth.error }, { status: 401 });
  }
  const body = (await context.request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || !Array.isArray(body.messages)) {
    return Response.json({ error: 'Invalid chat payload' }, { status: 400 });
  }
  // TODO(provider): Wire Cloudflare AI Gateway LLM provider using context.env.CF_AI_GATEWAY_URL & LLM_PROVIDER_API_KEY
  return Response.json(
    { error: 'AI Gateway LLM provider pending configuration' },
    { status: 501 }
  );
};
