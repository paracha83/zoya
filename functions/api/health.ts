import type { GeminiEnv } from './_gemini';
interface Env extends GeminiEnv {}

export const onRequestGet = (context: { env: Env }) => {
  const geminiConfigured = Boolean(context.env.GEMINI_API_KEY?.trim());
  const workersAiConfigured = Boolean(context.env.AI);
  const chatConfigured = geminiConfigured || workersAiConfigured;
  return Response.json({
    ok: true,
    geminiConfigured,
    workersAiConfigured,
    chatConfigured,
    searchConfigured: geminiConfigured,
    neuralTtsConfigured: geminiConfigured || workersAiConfigured,
    sttConfigured: geminiConfigured,
    imageGenerationConfigured: geminiConfigured,
    visionConfigured: workersAiConfigured,
    primaryChatProvider: geminiConfigured ? 'gemini' : workersAiConfigured ? 'cloudflare-workers-ai' : 'none',
  }, { headers: { 'Cache-Control': 'no-store' } });
};
