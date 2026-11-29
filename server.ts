import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const geminiConfigured = Boolean(getGeminiClient());
    res.json({
      ok: true,
      geminiConfigured,
      supabaseConfigured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY),
      model: 'gemini-4-hydrogen',
    });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key not configured on server. Add GEMINI_API_KEY in Secrets or use Mock AI mode.',
      });
      return;
    }

    const {
      messages = [],
      characterName = 'Aiza',
      personalityPrompt = '',
      languageMix = { hindi: 25, urdu: 40, english: 35 },
      defaultEmotion = 'CALM',
      thinkingMode = false,
    } = req.body ?? {};

    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: 'messages array is required' });
      return;
    }

    try {
      const systemInstruction = [
        `You are ${characterName} inside Awaaz Studio, a personal voice HUD assistant.`,
        personalityPrompt || 'Be warm, concise, and helpful.',
        `Language mix preference: Hindi ${languageMix.hindi ?? 30}%, Urdu/Roman Urdu ${languageMix.urdu ?? 40}%, English ${languageMix.english ?? 30}%.`,
        `Always prefix your reply with exactly one emotion tag in square brackets from [EMOTION:CALM], [EMOTION:HAPPY], [EMOTION:SAD], [EMOTION:ANGRY], [EMOTION:EXCITED], [EMOTION:WHISPER], [EMOTION:ROMANTIC], [EMOTION:SERIOUS]. Default: [EMOTION:${defaultEmotion}].`,
        'Keep responses conversational and concise (2-4 sentences) so voice playback sounds natural.',
      ].join('\n');

      const transcript = messages
        .slice(-12)
        .map((m: { role?: string; content?: string; characterName?: string }) =>
          `${m.role === 'user' ? 'User' : m.characterName || characterName}: ${String(m.content || '').slice(0, 2000)}`
        )
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: transcript,
        config: {
          systemInstruction,
          thinkingConfig: {
            thinkingLevel: thinkingMode ? ThinkingLevel.HIGH : ThinkingLevel.LOW,
          },
        },
      });

      const raw = (response.text ?? '').trim();
      res.json({
        text: raw || `[EMOTION:${defaultEmotion}] Ji, main sun rahi hoon.`,
        thinkingSummary: thinkingMode ? 'Deep reasoning completed via gemini-4-hydrogen (HIGH thinking).' : undefined,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upstream AI error';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/search', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key not configured on server. Add GEMINI_API_KEY in Secrets or use Mock AI mode.',
      });
      return;
    }

    const query = String(req.body?.query ?? '').trim();
    const thinkingMode = Boolean(req.body?.thinkingMode);
    if (!query || query.length > 500) {
      res.status(400).json({ error: 'Valid query (1-500 chars) is required' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Answer this personal assistant query clearly and provide structured source references: "${query}"`,
        config: {
          thinkingConfig: {
            thinkingLevel: thinkingMode ? ThinkingLevel.HIGH : ThinkingLevel.MEDIUM,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING, description: 'Concise bilingual-friendly answer summary' },
              sources: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    site: { type: Type.STRING },
                    url: { type: Type.STRING },
                    snippet: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        summary: parsed.summary || 'No summary generated.',
        sources: Array.isArray(parsed.sources) ? parsed.sources : [],
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Search error';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/briefs', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({ error: 'Gemini API key not configured on server.' });
      return;
    }
    const topics: string[] = Array.isArray(req.body?.topics) ? req.body.topics.slice(0, 6) : ['Technology'];
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Generate 3 concise personal daily brief items for topics: ${topics.join(', ')}.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                topic: { type: Type.STRING },
                title: { type: Type.STRING },
                summary: { type: Type.STRING },
                source_name: { type: Type.STRING },
                category: { type: Type.STRING },
              },
            },
          },
        },
      });
      res.json({ briefs: JSON.parse((response.text ?? '[]').trim()) });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Briefs generation failed';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/image', async (req: Request, res: Response) => {
    const prompt = String(req.body?.prompt ?? '').trim();
    const stylePreset = String(req.body?.stylePreset ?? 'HUD Wireframe');
    const aspectRatio = String(req.body?.aspectRatio ?? '1:1');
    if (!prompt) {
      res.status(400).json({ error: 'Prompt is required' });
      return;
    }
    const accents = ['#22D3EE', '#22C55E', '#F59E0B', '#EF4444'];
    const variations = accents.map((accent, i) => {
      const safe = prompt.replace(/[<>&"']/g, '').slice(0, 26);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#05080F"/><circle cx="200" cy="180" r="${120 - i * 12}" fill="none" stroke="${accent}" stroke-width="2"/><polygon points="200,55 315,180 200,305 85,180" fill="none" stroke="${accent}" stroke-opacity="0.5"/><text x="200" y="352" text-anchor="middle" fill="${accent}" font-family="monospace" font-size="13">${safe.toUpperCase()} #${i + 1}</text><text x="200" y="374" text-anchor="middle" fill="#8AB4C4" font-family="monospace" font-size="10">${stylePreset.toUpperCase()} · ${aspectRatio}</text></svg>`;
      return {
        id: `srv-img-${Date.now()}-${i}`,
        svgPreview: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`,
      };
    });
    res.json({ variations });
  });

  app.post('/api/stt', (_req: Request, res: Response) => {
    res.json({
      transcript: 'Voice audio received — connect STT provider or use browser speech recognition.',
      language: 'hinglish',
    });
  });

  app.post('/api/tts', (req: Request, res: Response) => {
    res.status(501).json({
      error: 'Neural TTS provider pending AI Gateway wiring; client Web Speech synthesis handles playback.',
      text: String(req.body?.text ?? ''),
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Awaaz Studio server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Awaaz Studio server:', err);
  process.exit(1);
});
