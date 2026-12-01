# Awaaz Studio Cloudflare Pages setup

## AI provider configuration

**Gemini is optional for chat, search summaries, and daily briefs.** The code now falls back to Cloudflare Workers AI when Gemini is not configured.

To enable the Cloudflare fallback in Preview (and separately in Production when ready):
1. Cloudflare Dashboard → Workers & Pages → **zoya** → Settings.
2. Choose the **Preview** environment → Bindings → Add → **Workers AI**.
3. Set the binding variable name to exactly `AI`.
4. Save and redeploy Preview.

The fallback uses `@cf/qwen/qwen3.8-27b` with a 420-token cap for shorter voice responses. A real account-level API response from this model was verified. The Pages runtime still requires the Workers AI binding above to be enabled.

Gemini, when configured, takes priority over Cloudflare Workers AI.

Optional Gemini secret:
- `GEMINI_API_KEY` (secret): Google AI Studio key for Gemini chat, grounded search, daily briefs, image generation, transcription, and TTS.

Recommended non-secret values:
- `GEMINI_MODEL=gemini-2.5-flash`
- `GEMINI_TTS_MODEL=gemini-2.5-flash-preview-tts`
- `GEMINI_IMAGE_MODEL=gemini-2.5-flash-image`

Supabase settings:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`

The Vite client also requires `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE_URL=/api`, and `VITE_USE_MOCK_AI=false` at build time. Public VITE variables are not secrets.

## API endpoints

- `POST /api/chat`: Gemini or Cloudflare Workers AI chat. Cloudflare fallback returns provider metadata and is not web-grounded.
- `POST /api/search`: Gemini Google Search grounding when Gemini is configured. Workers AI fallback is answer-only (no live web search or verified sources).
- `POST /api/briefs`: Gemini grounded brief generation when configured. Workers AI fallback creates non-live-verified AI briefs and should not be treated as news.
- `POST /api/stt`: Gemini audio transcription only (requires Gemini key). Multipart field `audio`; max 15 MB.
- `POST /api/image`: Gemini image generation only (requires Gemini key). Returns two base64 data URLs.
- `POST /api/tts`: Gemini TTS only (requires Gemini key). Max text length 4,000 chars.
- `POST /api/vision`: Cloudflare Moondream camera-frame analysis (requires the `AI` binding and a valid user session). The browser camera preview stays local; a frame is uploaded only when the user taps Capture & Ask.

All endpoints except health must carry a valid Supabase Auth bearer token. Pages Functions deploy automatically with Cloudflare Pages when the `functions/` directory is included.

## Verification

- Cloudflare Workers AI account API inference tests passed for `@cf/openai/gpt-oss-120b` and `@cf/qwen/qwen3.8-27b`.
- Voice capture now avoids duplicate interim/final transcript accumulation, stale recognition callbacks, and the previous mic-button hard-coded prompt bug.
- Camera capture UI and `/api/vision` handler were added; live Pages camera inference remains pending binding setup.
- Preview build/deploy of the code changes is pending.
- Live Pages chat requires the Workers AI binding `AI` to be added to the Preview environment and redeployed.
- Full provider/end-to-end testing is still required. Calls may incur usage charges. Never put real keys in Git.
