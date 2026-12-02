import { verifySupabaseJwt } from './_auth';
import type { GeminiEnv } from './_gemini';
interface Env extends GeminiEnv { SUPABASE_URL?: string; SUPABASE_ANON_KEY?: string; AI?: { run(model: string, input: Record<string, unknown>): Promise<any> }; }
export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const auth = await verifySupabaseJwt(context.request, context.env);
  if (!auth.authorized) return Response.json({ error: auth.error }, { status: 401 });
  if (!context.env.AI) return Response.json({ error: 'Cloudflare Workers AI binding AI is not configured.' }, { status: 503 });
  const body = await context.request.json().catch(() => null) as any;
  const image = String(body?.image || '');
  const question = String(body?.question || 'Describe what you can see clearly and briefly.');
  if (!image.startsWith('data:image/')) return Response.json({ error: 'A camera image data URL is required.' }, { status: 400 });
  if (image.length > 5 * 1024 * 1024) return Response.json({ error: 'Image payload must be 5 MB or smaller.' }, { status: 413 });
  try {
    const result = await context.env.AI.run('@cf/moondream/moondream3.1-9B-A2B', { image, task: 'query', question: question.slice(0, 500) });
    const answer = String(result?.answer || result?.description || result?.text || '').trim();
    if (!answer) throw new Error('Vision model returned an empty response.');
    return Response.json({ answer, provider: 'cloudflare-moondream' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Vision request failed';
    return Response.json({ error: message }, { status: 502 });
  }
};
