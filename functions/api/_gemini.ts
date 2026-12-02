export interface WorkersAiBinding {
  run(model: string, input: Record<string, unknown>): Promise<any>;
}
export interface GeminiEnv {
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  GEMINI_TTS_MODEL?: string;
  GEMINI_IMAGE_MODEL?: string;
  AI?: WorkersAiBinding;
}

export function configured(env: GeminiEnv): boolean {
  return Boolean(env.GEMINI_API_KEY?.trim() || env.AI);
}

async function generateWithWorkersAI(
  env: GeminiEnv,
  prompt: string,
  systemInstruction?: string,
  useSearch = false,
) {
  if (!env.AI) throw new Error('No AI provider configured. Add GEMINI_API_KEY or a Workers AI binding named AI in Cloudflare Pages.');
  const model = '@cf/qwen/qwen3.8-27b';
  const messages = [
    ...(systemInstruction ? [{
      role: 'system',
      content: systemInstruction + (useSearch ? ' Do not claim to have performed live web searches; state uncertainty and avoid fabricated citations or URLs.' : ''),
    }] : []),
    { role: 'user', content: prompt },
  ];
  const data = await env.AI.run(model, { messages, max_tokens: 1400, temperature: 0.62 });
  const text = String(data?.response ?? data?.choices?.[0]?.message?.content ?? '').trim();
  if (!text) throw new Error('Cloudflare Workers AI returned an empty response.');
  return { text, grounding: undefined, provider: 'cloudflare-workers-ai', grounded: false };
}

export async function generate(env: GeminiEnv, prompt: string, systemInstruction?: string, useSearch = false) {
  const key = env.GEMINI_API_KEY?.trim();
  if (!key) return generateWithWorkersAI(env, prompt, systemInstruction, useSearch);

  const model = env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
  try {
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      signal: AbortSignal.timeout(25000),
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        ...(systemInstruction ? { systemInstruction: { parts: [{ text: systemInstruction }] } } : {}),
        ...(useSearch ? { tools: [{ googleSearch: {} }] } : {}),
      }),
    });
    const data = await response.json().catch(() => ({})) as any;
    if (!response.ok) throw new Error(data?.error?.message || 'Gemini request failed (' + response.status + ')');
    const text = (data?.candidates?.[0]?.content?.parts || []).map((part: any) => part.text || '').join('').trim();
    if (!text) throw new Error('Gemini returned an empty response.');
    return {
      text,
      grounding: data?.candidates?.[0]?.groundingMetadata,
      provider: 'gemini',
      grounded: Boolean(data?.candidates?.[0]?.groundingMetadata),
    };
  } catch (geminiError) {
    if (!env.AI) throw geminiError;
    try {
      return await generateWithWorkersAI(env, prompt, systemInstruction, useSearch);
    } catch (fallbackError) {
      const primaryMessage = geminiError instanceof Error ? geminiError.message : 'Gemini request failed';
      const fallbackMessage = fallbackError instanceof Error ? fallbackError.message : 'Workers AI fallback failed';
      throw new Error('Gemini failed (' + primaryMessage + '); Workers AI fallback failed (' + fallbackMessage + ').');
    }
  }
}

export function errorResponse(error: unknown) {
  const message = error instanceof Error ? error.message : 'AI request failed';
  return Response.json({ error: message }, { status: 502 });
}
