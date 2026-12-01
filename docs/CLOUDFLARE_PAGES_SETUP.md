# Awaaz Studio Cloudflare Pages setup

## Environment variables and secrets

Configure these in Cloudflare Pages > Settings > Variables and Secrets. Add secret values only in the dashboard, not in git or the browser bundle.

Required:
- `GEMINI_API_KEY` (secret): Google AI Studio API key for Gemini chat, briefs, grounded search, image generation, and transcription.
- `SUPABASE_URL`: Supabase project URL.
- `SUPABASE_ANON_KEY`: Supabase publishable/anon key. The API verifies session tokens through Supabase Auth; never place the service-role key in client code.

Recommended non-secret values:
- `GEMINI_MODEL=gemini-2.5-flash`
- `GEMINI_TTS_MODEL=gemini-2.5-flash-preview-tts`
- `GEMINI_IMAGE_MODEL=gemini-2.5-flash-image`

The Vite client also requires `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE_URL=/api`, and `VITE_USE_MOCK_AI=false` at build time. Public VITE variables are not secrets.

## API endpoints

- `POST /api/chat`: Gemini conversational responses with character/personality and emotion-tag instructions.
- `POST /api/search`: Gemini Google Search grounding; returns answer summary and grounding URLs when provided.
- `POST /api/briefs`: generates brief items with Google Search grounding; JSON shape is validated.
- `POST /api/stt`: multipart upload field `audio`; Gemini audio transcription. Max 15 MB.
- `POST /api/image`: returns two Gemini image variations as base64 data URLs. Max prompt length 4,000 chars.
- `POST /api/tts`: returns audio data in JSON. Max text length 4,000 chars.

All endpoints except health must carry a valid Supabase Auth bearer token. The Pages Functions deploy automatically with Cloudflare Pages when the `functions/` directory is included.

## Verification

This repository was updated via a review branch. Provider integration tests and a Cloudflare Pages deployment smoke test must be run after configuring secrets. Live provider calls incur usage charges. Do not set real keys in this repository.
