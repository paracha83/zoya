import type { AiProvider, ChatRequest, ChatResponse, ImageGenRequest, SearchResponse } from '../../types/ai';
import type { EmotionTag } from '../../types/db';
import { parseEmotionTaggedReply } from '../../utils/hudLogic';
import { createSvgDataUrl } from '../mockStore';

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildMockReply(prompt: string, charName: string, defaultEmotion: EmotionTag, thinkingMode?: boolean) {
  const lower = prompt.toLowerCase();

  if (lower.includes('website') || lower.includes('site') || lower.includes('code')) {
    return `[EMOTION:EXCITED] Bilkul! Maine ${charName} workspace ke liye responsive blueprint taiyaar kar liya hai. Skills Hub ya Website Builder mein ja kar aap live preview aur Zip export check kar sakte hain.`;
  }
  if (lower.includes('brief') || lower.includes('news') || lower.includes('weather')) {
    return `[EMOTION:CALM] Aaj ke briefs ready hain: Voice AI edge streaming 180ms se neeche aa gayi hai, shaam 6 baje studio review scheduled hai, aur mausam clear 21°C hai.`;
  }
  if (lower.includes('design') || lower.includes('image') || lower.includes('logo')) {
    return `[EMOTION:HAPPY] Zabardast idea! Design Studio mein 4 holographic variations generate ki ja sakti hain — aap 1:1 ya 16:9 ratio choose karke prompt bhejein.`;
  }
  if (thinkingMode || lower.includes('architecture') || lower.includes('plan') || lower.includes('why') || lower.includes('kaise')) {
    return `[EMOTION:SERIOUS] Deep analysis complete: Pehle speech activity ko local RMS threshold par filter karna best hai, phir sentence-level streaming se pehla audio chunk 1.2s ke andar play hota hai.`;
  }

  return `[EMOTION:${defaultEmotion}] Ji bilkul, main (${charName}) sun rahi hoon — "${prompt.slice(0, 60)}" par kaam shuru kar diya hai. Aap chahein to agla command voice ya keyboard se dein.`;
}

export const mockAiProvider: AiProvider = {
  async chat(req: ChatRequest): Promise<ChatResponse> {
    const lastUser = [...req.messages].reverse().find((m) => m.role === 'user')?.content ?? 'Salam';
    const raw = buildMockReply(
      lastUser,
      req.character.name,
      req.character.default_emotion,
      req.thinkingMode
    );
    const parsed = parseEmotionTaggedReply(raw, req.character.default_emotion);

    if (req.onToken) {
      const words = parsed.text.split(' ');
      for (const word of words) {
        await sleep(28);
        req.onToken(word + ' ');
      }
    } else {
      await sleep(220);
    }

    return {
      text: parsed.text,
      emotion: parsed.emotion,
      thinkingSummary: req.thinkingMode
        ? 'Analyzed bilingual Hinglish/Roman Urdu intent, character persona constraints, and emotion cadence.'
        : undefined,
    };
  },

  async search(query: string, thinkingMode?: boolean): Promise<SearchResponse> {
    await sleep(350);
    return {
      summary: thinkingMode
        ? `Deep synthesis for "${query}": Modern voice HUD systems combine local WebAudio barge-in detection with sentence-level streaming TTS, keeping round-trip latency low while preserving character tone across Hinglish and English.`
        : `Summary for "${query}": Verified architectural guides recommend streaming responses per sentence, isolating provider keys on the server, and keeping camera gesture inference strictly in-browser.`,
      sources: [
        {
          title: `${query} — Architecture Reference`,
          site: 'Awaaz Telemetry Index',
          url: 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API',
          snippet: 'Real-time audio analysis and low-latency streaming synthesis best practices.',
        },
        {
          title: 'Bilingual Hinglish Voice Design Notes',
          site: 'Speech Systems Journal',
          url: 'https://web.dev/media',
          snippet: 'Balancing code-switched Roman Urdu and English phrasing for natural prosody.',
        },
      ],
    };
  },

  async generateImages(req: ImageGenRequest) {
    await sleep(450);
    const palette = ['#22D3EE', '#22C55E', '#F59E0B', '#EF4444'];
    const count = req.count ?? 4;
    return Array.from({ length: count }).map((_, idx) => ({
      id: `gen-${Date.now()}-${idx}`,
      prompt: req.prompt,
      stylePreset: req.stylePreset,
      aspectRatio: req.aspectRatio,
      svgPreview: createSvgDataUrl(`${req.prompt} #${idx + 1}`, palette[idx % palette.length], req.stylePreset),
    }));
  },

  async transcribe() {
    await sleep(200);
    return {
      transcript: 'Assalam-o-Alaikum, aaj ka morning brief aur studio status batao.',
      language: 'hinglish',
    };
  },
};
