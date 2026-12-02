import { verifySupabaseJwt } from './_auth';
import { configured, generate, errorResponse, type GeminiEnv } from './_gemini';
interface Env extends GeminiEnv { SUPABASE_URL?: string; SUPABASE_ANON_KEY?: string; }
export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const auth = await verifySupabaseJwt(context.request, context.env);
  if (!auth.authorized) return Response.json({ error: auth.error }, { status: 401 });
  if (!configured(context.env)) return Response.json({ error: 'Neither GEMINI_API_KEY nor the Cloudflare Workers AI binding AI is configured for this environment.' }, { status: 503 });
  const body = await context.request.json().catch(() => null) as any;
  const topics = Array.isArray(body?.topics) ? body.topics.slice(0, 6).map((t: unknown) => String(t).slice(0,100)) : ['Technology'];
  const prompt = `Generate 3 concise daily briefing items for these topics: ${topics.join(', ')}. Return ONLY valid JSON array. Each item must contain topic, title, summary, source_name, source_url, category. Do not invent source URLs; if no verified URL is available, use an empty string. Keep each summary under 90 words.`;
  try {
    const result = await generate(context.env, prompt, 'Create concise daily brief items. Output valid JSON only. If live web search grounding is not available, make this a general knowledge brief and set source_name to "AI-generated (not live-verified)" and source_url to an empty string for every item.', true);
    const cleaned = result.text.replace(/^\s*```(?:json)?/i,'').replace(/```\s*$/,'').trim();
    const parsed = JSON.parse(cleaned);
    if (!Array.isArray(parsed)) throw new Error('Brief provider returned an unexpected format.');
    return Response.json({ briefs: parsed.slice(0, 6), provider: result.provider, grounded: result.grounded });
  } catch (error) { return errorResponse(error); }
};
