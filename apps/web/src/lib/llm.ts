export interface ChatMessage {
  role: 'system'|'user'|'assistant';
  content: string | Array<{type:'text';text:string}|{type:'image_url';image_url:{url:string}}>;
}
const openAI = 'https://api.openai.com/v1/chat/completions';
const groq = 'https://api.groq.com/openai/v1/chat/completions';
function providers(vision:boolean) {
  const env=process.env;
  const chain: [string,string,string|undefined,string][]=[];
  if (!vision) {
    chain.push(['groq-primary',groq,env.GROQ_API_KEY,'openai/gpt-oss-120b'],['groq-fallback',groq,env.GROQ_API_KEY_FALLBACK,'openai/gpt-oss-20b']);
  }
  chain.push(['gemini','https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',env.GEMINI_API_KEY,env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash']);
  chain.push(['openai-primary',openAI,env.OPENAI_API_KEY,'gpt-4o-mini'],['openai-fallback',openAI,env.OPENAI_API_KEY_FALLBACK,'gpt-4o-mini']);
  if (!vision) chain.push(['nvidia-nim','https://integrate.api.nvidia.com/v1/chat/completions',env.NVIDIA_API_KEY,'meta/llama-3.3-70b-instruct']);
  return chain;
}
export async function runTacticaLLM(opts:{messages:ChatMessage[];needsVision?:boolean;temperature?:number;maxTokens?:number}):Promise<{ok:boolean;text:string;provider:string;model:string;error?:string}> {
  const vision=!!opts.needsVision || opts.messages.some(m=>Array.isArray(m.content)&&m.content.some(p=>p.type==='image_url'));
  let error=vision?'No image provider configured.':'No chat provider configured.';
  for (const [provider,url,key,model] of providers(vision)) {
    if (!key?.trim()) continue;
    try {
      const res=await fetch(url,{method:'POST',headers:{Authorization:`Bearer ${key.trim()}`,'Content-Type':'application/json'},body:JSON.stringify({model,messages:opts.messages,temperature:opts.temperature??0.35,max_tokens:opts.maxTokens??1100}),signal:AbortSignal.timeout(28000)});
      const text=res.ok?(await res.json()).choices?.[0]?.message?.content:undefined;
      if(typeof text==='string' && text.trim()) return {ok:true,text,provider,model};
      error=`${provider}: ${res.ok?'empty response':`HTTP ${res.status}`}`;
    } catch { error=`${provider}: request failed`; }
    // Do not silently forward club images to another provider on error.
    if(vision) break;
  }
  return {ok:false,text:'',provider:'none',model:'none',error};
}
export async function synthesizeVoiceBrief(text:string):Promise<{ok:boolean;audioUrl?:string;error?:string}> {
  const key=process.env.ELEVENLABS_API_KEY?.trim();
  if(!key) return {ok:false,error:'Voice unavailable'};
  try {
    const res=await fetch('https://api.elevenlabs.io/v1/text-to-speech/21m00Tcm4TlvDq8ikWAM',{method:'POST', headers:{'xi-api-key':key,'Content-Type':'application/json',Accept:'audio/mpeg'},body:JSON.stringify({text:text.replace(/\[[^\]]+\]/g,'').slice(0,950),model_id:'eleven_multilingual_v2',voice_settings:{stability:0.5,similarity_boost:0.75}}),signal:AbortSignal.timeout(20000)});
    if(!res.ok) return {ok:false,error:`Voice HTTP ${res.status}`};
    return {ok:true,audioUrl:`data:audio/mpeg;base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`};
  } catch {return {ok:false,error:'Voice unavailable'};}
}
