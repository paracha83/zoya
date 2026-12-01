import { verifySupabaseJwt } from './_auth';
import { configured, generate, errorResponse, type GeminiEnv } from './_gemini';
interface Env extends GeminiEnv { SUPABASE_URL?: string; SUPABASE_ANON_KEY?: string; }
export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const auth = await verifySupabaseJwt(context.request, context.env);
  if (!auth.authorized) return Response.json({ error: auth.error }, { status: 401 });
  if (!configured(context.env)) return Response.json({ error: 'GEMINI_API_KEY is missing in Cloudflare Pages secrets.' }, { status: 503 });
  const body = await context.request.json().catch(() => null) as any;
  const query = String(body?.query || '').trim();
  if (!query || query.length > 500) return Response.json({ error: 'query must be 1-500 characters.' }, { status: 400 });
  try {
    const result = await generate(context.env, query, 'Answer clearly using web search grounding. Be transparent about uncertainty. Provide a concise answer.', true);
    const chunks = result.grounding?.groundingChunks || [];
    const sources = chunks.map((c: any) => c.web).filter((w: any) => w?.uri).map((w: any) => ({ title: w.title || w.uri, site: (()=>{try{return new URL(w.uri).hostname}catch{return ''}})(), url: w.uri, snippet: '' }));
    return Response.json({ summary: result.text, sources: sources.slice(0,10) });
  } catch (error) { return errorResponse(error); }
};
