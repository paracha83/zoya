import { verifySupabaseJwt } from './_auth';

interface Env {
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  CF_AI_GATEWAY_URL?: string;
  IMAGE_PROVIDER_API_KEY?: string;
}

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const auth = await verifySupabaseJwt(context.request, context.env);
  if (!auth.authorized) {
    return Response.json({ error: auth.error }, { status: 401 });
  }
  const body = (await context.request.json().catch(() => null)) as { prompt?: string } | null;
  if (!body?.prompt) {
    return Response.json({ error: 'prompt is required' }, { status: 400 });
  }
  // TODO(provider): Wire Cloudflare AI Gateway image provider using IMAGE_PROVIDER_API_KEY
  return Response.json({ error: 'AI Gateway Image provider pending configuration' }, { status: 501 });
};
