import { verifySupabaseJwt } from './_auth';
import { errorResponse, type GeminiEnv } from './_gemini';

interface Env extends GeminiEnv {
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
}

function encodeBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + chunkSize, bytes.length)));
  }
  return btoa(binary);
}

async function cloudflareNeuralTts(env: Env, text: string, gender: string, language: string) {
  if (!env.AI) throw new Error('No speech provider is configured. Add Gemini TTS secret or enable a compatible Cloudflare AI model.');
  // Grok TTS is available through Cloudflare AI Unified Billing.
  // Hindi is explicitly supported; Urdu uses auto-detection because Urdu is not in the published language list.
  const voice = gender === 'male' ? 'rex' : 'ara';
  const result = await env.AI.run('xai/grok-tts', {
    text,
    language,
    voice_id: voice,
    text_normalization: true,
  }) as any;
  const audioUrl = result?.audio || result?.result?.audio;
  if (typeof audioUrl === 'string' && /^https:\/\//i.test(audioUrl)) {
    const audioResponse = await fetch(audioUrl);
    if (!audioResponse.ok) throw new Error('Cloudflare TTS audio download failed (' + audioResponse.status + ').');
    const bytes = new Uint8Array(await audioResponse.arrayBuffer());
    if (!bytes.length) throw new Error('Cloudflare TTS returned an empty audio file.');
    return { audioBase64: encodeBase64(bytes), mimeType: audioResponse.headers.get('content-type') || 'audio/mpeg' };
  }
  if (typeof result?.audio === 'string' && result.audio.length > 1000) {
    return { audioBase64: result.audio, mimeType: 'audio/mpeg' };
  }
  throw new Error('Cloudflare TTS did not return a playable audio URL.');
}

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const auth = await verifySupabaseJwt(context.request, context.env);
  if (!auth.authorized) return Response.json({ error: auth.error }, { status: 401 });

  const body = await context.request.json().catch(() => null) as any;
  const text = String(body?.text || '').trim();
  if (!text || text.length > 4000) return Response.json({ error: 'text must be 1-4000 characters.' }, { status: 400 });

  const requestedVoice = String(body?.voiceName || '').trim();
  const allowedVoices = new Set(['Kore', 'Aoede', 'Leda', 'Zephyr', 'Puck', 'Charon', 'Fenrir', 'Orus']);
  const voice = allowedVoices.has(requestedVoice) ? requestedVoice : (body?.gender === 'male' ? 'Puck' : 'Kore');
  const emotion = String(body?.emotion || 'CALM').toUpperCase();
  const delivery = ({
    HAPPY: 'gently cheerful and warm',
    EXCITED: 'bright, lively, and enthusiastic',
    SAD: 'soft, compassionate, and reassuring',
    SERIOUS: 'clear, composed, and thoughtful',
    WHISPER: 'soft and intimate but still clearly audible',
    ANGRY: 'calm, grounded, and de-escalating',
    ROMANTIC: 'tender and affectionate without exaggeration',
    CALM: 'natural, relaxed, and friendly',
  } as Record<string, string>)[emotion] || 'natural, relaxed, and friendly';

  if (context.env.GEMINI_API_KEY?.trim()) {
    try {
      const model = context.env.GEMINI_TTS_MODEL?.trim() || 'gemini-2.5-flash-preview-tts';
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': context.env.GEMINI_API_KEY },
        signal: AbortSignal.timeout(30000),
        body: JSON.stringify({
          contents: [{ parts: [{ text: `You are a professional, natural-sounding Pakistani conversational voice. Delivery: ${delivery}. Speak warmly and naturally, like a thoughtful person talking one-to-one, with human pacing, gentle pauses, clear pronunciation, and no announcer or robotic style. Preserve the original language and script, including Urdu, Hindi, and English code-switching. Do not translate, summarize, or add words. Read exactly: ${text}` }] }],
          generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } },
        }),
      });
      const data = await response.json().catch(() => ({})) as any;
      if (!response.ok) throw new Error(data?.error?.message || `Gemini TTS failed (${response.status})`);
      const part = (data?.candidates?.[0]?.content?.parts || []).find((p: any) => p.inlineData?.data);
      if (!part) throw new Error('Gemini TTS returned no audio data.');
      return Response.json({ audioBase64: part.inlineData.data, mimeType: part.inlineData.mimeType || 'audio/L16;rate=24000', text, provider: 'gemini' });
    } catch (error) {
      console.warn('Gemini TTS failed; trying Cloudflare AI TTS.', error);
    }
  }

  try {
    const language = /[\u0900-\u097f]/.test(text) ? 'hi' : /[\u0600-\u06ff]/.test(text) ? 'auto' : 'en';
    const audio = await cloudflareNeuralTts(context.env, text, String(body?.gender || 'female'), language);
    return Response.json({ ...audio, text, provider: 'cloudflare-grok-tts' });
  } catch (error) {
    return errorResponse(error);
  }
};

export const onRequestGet = (context: { env: Env }) => Response.json({
  configured: Boolean(context.env.GEMINI_API_KEY?.trim() || context.env.AI),
  providers: {
    gemini: Boolean(context.env.GEMINI_API_KEY?.trim()),
    cloudflareAi: Boolean(context.env.AI),
  },
});
