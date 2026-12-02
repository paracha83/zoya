import { verifySupabaseJwt } from './_auth';
import { errorResponse, type GeminiEnv } from './_gemini';
interface Env extends GeminiEnv { SUPABASE_URL?: string; SUPABASE_ANON_KEY?: string; }
export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const auth = await verifySupabaseJwt(context.request, context.env);
  if (!auth.authorized) return Response.json({ error: auth.error }, { status: 401 });
  if (!context.env.GEMINI_API_KEY?.trim()) return Response.json({ error: 'Speech transcription is unavailable: configure the GEMINI_API_KEY secret in Cloudflare Pages Preview.' }, { status: 503 });
  let audio: File | null = null;
  try { audio = (await context.request.formData()).get('audio') as File | null; } catch {}
  if (!audio || audio.size === 0) return Response.json({ error: 'audio file is required' }, { status: 400 });
  if (audio.size > 15 * 1024 * 1024) return Response.json({ error: 'Audio file must be 15 MB or smaller.' }, { status: 413 });
  try {
    const bytes = new Uint8Array(await audio.arrayBuffer());
    let binary = '';
    for (let i=0;i<bytes.length;i+=0x8000) binary += String.fromCharCode(...bytes.subarray(i,i+0x8000));
    const base64 = btoa(binary);
    const model = context.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method:'POST', headers:{'Content-Type':'application/json','x-goog-api-key':context.env.GEMINI_API_KEY!},
      body:JSON.stringify({contents:[{role:'user',parts:[{text:'Transcribe the audio verbatim. Detect language; preserve Hindi, Urdu, Roman Urdu, English and code-switching. Return only the transcript text.'},{inlineData:{mimeType:audio.type || 'audio/webm',data:base64}}] }]}),
    });
    const data=await response.json().catch(()=>({})) as any;
    if(!response.ok) throw new Error(data?.error?.message || `STT failed (${response.status})`);
    const transcript=(data?.candidates?.[0]?.content?.parts||[]).map((p:any)=>p.text||'').join('').trim();
    if(!transcript) throw new Error('Transcription provider returned an empty transcript.');
    return Response.json({transcript,language:'auto'});
  } catch(error){ return errorResponse(error); }
};
