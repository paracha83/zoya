export interface GeminiEnv {
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  GEMINI_TTS_MODEL?: string;
  GEMINI_IMAGE_MODEL?: string;
}
export function configured(env: GeminiEnv): boolean { return Boolean(env.GEMINI_API_KEY?.trim()); }
export async function generate(env: GeminiEnv, prompt: string, systemInstruction?: string, useSearch = false) {
  const key = env.GEMINI_API_KEY?.trim();
  if (!key) throw new Error("GEMINI_API_KEY is not configured in Cloudflare Pages environment variables.");
  const model = env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      ...(systemInstruction ? { systemInstruction: { parts: [{ text: systemInstruction }] } } : {}),
      ...(useSearch ? { tools: [{ googleSearch: {} }] } : {}),
    }),
  });
  const data = await response.json().catch(() => ({})) as any;
  if (!response.ok) throw new Error(data?.error?.message || `Gemini request failed (${response.status})`);
  const text = (data?.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || "").join("").trim();
  if (!text) throw new Error("Gemini returned an empty response.");
  return { text, grounding: data?.candidates?.[0]?.groundingMetadata };
}
export function errorResponse(error: unknown) {
  const message = error instanceof Error ? error.message : "AI request failed";
  return Response.json({ error: message }, { status: 502 });
}
