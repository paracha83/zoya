import { verifySupabaseJwt } from './_auth';
import { configured, generate, errorResponse, type GeminiEnv } from './_gemini';
interface Env extends GeminiEnv { SUPABASE_URL?: string; SUPABASE_ANON_KEY?: string; }
export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const auth = await verifySupabaseJwt(context.request, context.env);
  if (!auth.authorized) return Response.json({ error: auth.error }, { status: 401 });
  if (!configured(context.env)) return Response.json({ error: 'Neither GEMINI_API_KEY nor the Cloudflare Workers AI binding AI is configured for this environment.' }, { status: 503 });
  const body = await context.request.json().catch(() => null) as any;
  const query = String(body?.query || '').trim();
  if (!query || query.length > 500) return Response.json({ error: 'query must be 1-500 characters.' }, { status: 400 });
  try {
    const result = await generate(context.env, query, 'Answer clearly. If you do not have live web search available, say so. Do not invent citations, links, or current facts.', true);
    const chunks = result.grounding?.groundingChunks || [];
    const sources = chunks.map((c: any) => c.web).filter((w: any) => w?.uri).map((w: any) => ({ title: w.title || w.uri, site: (()=>{try{return new URL(w.uri).hostname}catch{return ''}})(), url: w.uri, snippet: '' }));
    return Response.json({ summary: result.text, sources: sources.slice(0,10), provider: result.provider, grounded: result.grounded });
  } catch (error) { return errorResponse(error); }
};
