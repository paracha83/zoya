import { verifySupabaseJwt } from './_auth';
import { errorResponse, type GeminiEnv } from './_gemini';
interface Env extends GeminiEnv { SUPABASE_URL?: string; SUPABASE_ANON_KEY?: string; GEMINI_IMAGE_MODEL?: string; }
export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const auth=await verifySupabaseJwt(context.request,context.env);
  if(!auth.authorized) return Response.json({error:auth.error},{status:401});
  if(!context.env.GEMINI_API_KEY?.trim()) return Response.json({error:'Image generation is unavailable: configure the GEMINI_API_KEY secret in Cloudflare Pages Preview.'},{status:503});
  const body=await context.request.json().catch(()=>null) as any;
  const prompt=String(body?.prompt||'').trim();
  if(!prompt || prompt.length>4000) return Response.json({error:'prompt must be 1-4000 characters.'},{status:400});
  const model=context.env.GEMINI_IMAGE_MODEL?.trim()||'gemini-2.5-flash-image';
  const ratio=String(body?.aspectRatio||'1:1');
  const style=String(body?.stylePreset||'');
  try{
    const variations=[];
    for(let i=0;i<2;i++){
      const response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,{
        method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':context.env.GEMINI_API_KEY!},
        body:JSON.stringify({contents:[{parts:[{text:`Create an original image. Style: ${style}. Aspect ratio: ${ratio}. Variation ${i+1}. Prompt: ${prompt}`}]}],generationConfig:{responseModalities:['TEXT','IMAGE']}})
      });
      const data=await response.json().catch(()=>({})) as any;
      if(!response.ok) throw new Error(data?.error?.message||`Image generation failed (${response.status})`);
      const part=(data?.candidates?.[0]?.content?.parts||[]).find((p:any)=>p.inlineData?.data);
      if(!part) throw new Error('Image model did not return an image.');
      variations.push({id:`image-${Date.now()}-${i}`,svgPreview:`data:${part.inlineData.mimeType||'image/png'};base64,${part.inlineData.data}`});
    }
    return Response.json({variations});
  }catch(error){return errorResponse(error);}
};
