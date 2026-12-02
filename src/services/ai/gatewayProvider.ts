import { env } from '../../lib/env';
import { supabase } from '../../lib/supabase';
import type { AiProvider, ChatRequest, ChatResponse, ImageGenRequest, SearchResponse } from '../../types/ai';
import { parseEmotionTaggedReply } from '../../utils/hudLogic';
import { createSvgDataUrl } from '../mockStore';

async function authHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    if (data.session?.access_token) {
      headers.Authorization = `Bearer ${data.session.access_token}`;
    }
  }
  return headers;
}

export const gatewayAiProvider: AiProvider = {
  async chat(req: ChatRequest): Promise<ChatResponse> {
    const res = await fetch(`${env.VITE_API_BASE_URL}/chat`, {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify({
        messages: req.messages,
        characterId: req.character.id,
        characterName: req.character.name,
        personalityPrompt: req.character.personality_prompt,
        languageMix: req.character.language_mix,
        defaultEmotion: req.character.default_emotion,
        thinkingMode: Boolean(req.thinkingMode),
        memories: req.memories ?? [],
      }),
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({ error: 'Voice service unavailable' }));
      throw new Error(errBody.error || `API error (${res.status})`);
    }

    const data = (await res.json()) as {
      text: string;
      emotion?: string;
      thinkingSummary?: string;
    };
    const parsed = parseEmotionTaggedReply(data.text || '', req.character.default_emotion);
    if (req.onToken && parsed.text) {
      req.onToken(parsed.text);
    }
    return {
      text: parsed.text,
      emotion: (data.emotion as ChatResponse['emotion']) || parsed.emotion,
      thinkingSummary: data.thinkingSummary,
    };
  },

  async search(query: string, thinkingMode?: boolean): Promise<SearchResponse> {
    const res = await fetch(`${env.VITE_API_BASE_URL}/search`, {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify({ query, thinkingMode: Boolean(thinkingMode) }),
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({ error: 'Search service unavailable' }));
      throw new Error(errBody.error || `Search failed (${res.status})`);
    }
    return (await res.json()) as SearchResponse;
  },

  async generateImages(req: ImageGenRequest) {
    const res = await fetch(`${env.VITE_API_BASE_URL}/image`, {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify(req),
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({ error: 'Image service unavailable' }));
      throw new Error(errBody.error || `Image generation failed (${res.status})`);
    }
    const data = (await res.json()) as { variations: Array<{ id: string; svgPreview?: string }> };
    return (data.variations || []).map((v, idx) => ({
      id: v.id || `srv-${idx}`,
      prompt: req.prompt,
      stylePreset: req.stylePreset,
      aspectRatio: req.aspectRatio,
      svgPreview: v.svgPreview || createSvgDataUrl(req.prompt, '#22D3EE', req.stylePreset),
    }));
  },

  async transcribe(audioBlob: Blob) {
    const form = new FormData();
    form.append('audio', audioBlob, 'utterance.webm');
    const headers = await authHeaders();
    delete headers['Content-Type'];
    const res = await fetch(`${env.VITE_API_BASE_URL}/stt`, {
      method: 'POST',
      headers,
      body: form,
    });
    if (!res.ok) {
      throw new Error('Speech-to-text service unavailable');
    }
    return (await res.json()) as { transcript: string; language: string };
  },
};
