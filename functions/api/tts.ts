import { verifySupabaseJwt } from './_auth';
import { errorResponse, type GeminiEnv } from './_gemini';
interface Env extends GeminiEnv { SUPABASE_URL?: string; SUPABASE_ANON_KEY?: string; }
export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const auth=await verifySupabaseJwt(context.request,context.env);
  if(!auth.authorized) return Response.json({error:auth.error},{status:401});
  if(!context.env.GEMINI_API_KEY?.trim()) return Response.json({error:'Text-to-speech is unavailable: configure the GEMINI_API_KEY secret in Cloudflare Pages Preview.'},{status:503});
  const body=await context.request.json().catch(()=>null) as any;
  const text=String(body?.text||'').trim();
  if(!text || text.length>4000) return Response.json({error:'text must be 1-4000 characters.'},{status:400});
  const model=context.env.GEMINI_TTS_MODEL?.trim()||'gemini-2.5-flash-preview-tts';
  const requestedVoice = String(body?.voiceName || '').trim();
  const allowedVoices = new Set(['Kore', 'Aoede', 'Leda', 'Zephyr', 'Puck', 'Charon', 'Fenrir', 'Orus']);
  const voice = allowedVoices.has(requestedVoice) ? requestedVoice : (body?.gender === 'male' ? 'Puck' : 'Kore');
  const emotion = String(body?.emotion || 'CALM').toUpperCase();
  const delivery = ({ HAPPY: 'gently cheerful and warm', EXCITED: 'bright, lively, and enthusiastic', SAD: 'soft, compassionate, and reassuring', SERIOUS: 'clear, composed, and thoughtful', WHISPER: 'soft and intimate but still clearly audible', ANGRY: 'calm, grounded, and de-escalating', ROMANTIC: 'tender and affectionate without exaggeration', CALM: 'natural, relaxed, and friendly' } as Record<string, string>)[emotion] || 'natural, relaxed, and friendly';
  try{
    const response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,{
      method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':context.env.GEMINI_API_KEY!},
      body:JSON.stringify({contents:[{parts:[{text:`You are a professional, natural-sounding Pakistani conversational voice. Delivery: ${delivery}. Speak warmly and naturally, like a thoughtful person talking one-to-one, with human pacing, gentle pauses, clear pronunciation, and no announcer or robotic style. Preserve the original language and script, including Urdu, Hindi, and English code-switching. Do not translate, summarize, or add words. Read exactly: ${text}`}]}],generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:voice}}}}})
    });
    const data=await response.json().catch(()=>({})) as any;
    if(!response.ok) throw new Error(data?.error?.message||`TTS failed (${response.status})`);
    const part=(data?.candidates?.[0]?.content?.parts||[]).find((p:any)=>p.inlineData?.data);
    if(!part) throw new Error('TTS provider returned no audio data.');
    return Response.json({audioBase64:part.inlineData.data,mimeType:part.inlineData.mimeType||'audio/L16;rate=24000',text});
  }catch(error){return errorResponse(error);}
};

export const onRequestGet = (context: { env: Env }) => Response.json({ configured: Boolean(context.env.GEMINI_API_KEY?.trim()) });
