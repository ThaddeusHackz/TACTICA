export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string | Array<{ type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }>;
}

type Provider = [name: string, url: string, key: string | undefined, model: string];

const OPENAI = "https://api.openai.com/v1/chat/completions";
const GROQ = "https://api.groq.com/openai/v1/chat/completions";
const GEMINI = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";

function providers(vision: boolean): Provider[] {
  const env = process.env;
  const chain: Provider[] = [];
  if (!vision) {
    chain.push(
      ["groq-primary", GROQ, env.GROQ_API_KEY, env.GROQ_TEXT_MODEL?.trim() || "openai/gpt-oss-120b"],
      ["groq-fallback", GROQ, env.GROQ_API_KEY_FALLBACK, "openai/gpt-oss-20b"],
    );
  }
  chain.push(["gemini", GEMINI, env.GEMINI_API_KEY, env.GEMINI_MODEL?.trim() || "gemini-3.5-flash"]);
  // Club images stay with the first configured vision provider; see the break below.
  chain.push(
    ["openrouter", "https://openrouter.ai/api/v1/chat/completions", env.OPENROUTER_API_KEY, env.OPENROUTER_MODEL?.trim() || "openai/gpt-4o-mini"],
    ["openai-primary", OPENAI, env.OPENAI_API_KEY, "gpt-4o-mini"],
    ["openai-fallback", OPENAI, env.OPENAI_API_KEY_FALLBACK, "gpt-4o-mini"],
  );
  if (!vision) {
    chain.push(
      ["infron", "https://llm.onerouter.pro/v1/chat/completions", env.INFRON_API_KEY, "openai/gpt-4o-mini"],
      ["nvidia-nim", "https://integrate.api.nvidia.com/v1/chat/completions", env.NVIDIA_API_KEY, "meta/llama-3.3-70b-instruct"],
    );
  }
  return chain;
}

export async function runTacticaLLM(opts: {
  messages: ChatMessage[];
  needsVision?: boolean;
  temperature?: number;
  maxTokens?: number;
}): Promise<{ ok: boolean; text: string; provider: string; model: string; error?: string }> {
  const vision =
    !!opts.needsVision ||
    opts.messages.some((m) => Array.isArray(m.content) && m.content.some((p) => p.type === "image_url"));
  let error = vision ? "No image provider configured." : "No chat provider configured.";
  if (process.env.FEATURE_LLM_CALLS === "false") {
    return { ok: false, text: "", provider: "none", model: "none", error: "AI calls are switched off by the operator." };
  }
  const started = Date.now();
  for (const [provider, url, key, model] of providers(vision)) {
    if (!key?.trim()) continue;
    if (Date.now() - started > 45_000) break;
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${key.trim()}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          messages: opts.messages,
          temperature: opts.temperature ?? 0.25,
          max_tokens: opts.maxTokens ?? 1600,
        }),
        signal: AbortSignal.timeout(25_000),
      });
      const text = res.ok ? (await res.json()).choices?.[0]?.message?.content : undefined;
      if (typeof text === "string" && text.trim()) return { ok: true, text, provider, model };
      error = `${provider}: ${res.ok ? "empty response" : `HTTP ${res.status}`}`;
    } catch {
      error = `${provider}: request failed`;
    }
    // Do not silently forward club images to another provider on error.
    if (vision) break;
  }
  return { ok: false, text: "", provider: "none", model: "none", error };
}

export async function synthesizeVoiceBrief(text: string): Promise<{ ok: boolean; audioUrl?: string; error?: string }> {
  const spoken = text.replace(/\[[^\]]+\]/g, "").replace(/[*#_`|]/g, "").slice(0, 950);
  const attempts: Array<[string | undefined, () => Promise<Response>]> = [
    [
      process.env.ELEVENLABS_API_KEY?.trim(),
      () =>
        fetch("https://api.elevenlabs.io/v1/text-to-speech/21m00Tcm4TlvDq8ikWAM", {
          method: "POST",
          headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY!.trim(), "Content-Type": "application/json", Accept: "audio/mpeg" },
          body: JSON.stringify({ text: spoken, model_id: "eleven_multilingual_v2" }),
          signal: AbortSignal.timeout(15_000),
        }),
    ],
    [
      process.env.OPENAI_API_KEY?.trim(),
      () =>
        fetch("https://api.openai.com/v1/audio/speech", {
          method: "POST",
          headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY!.trim()}`, "Content-Type": "application/json" },
          body: JSON.stringify({ model: "tts-1", voice: "onyx", input: spoken }),
          signal: AbortSignal.timeout(15_000),
        }),
    ],
  ];
  let error = "No voice provider configured.";
  for (const [key, call] of attempts) {
    if (!key) continue;
    try {
      const res = await call();
      if (res.ok) return { ok: true, audioUrl: `data:audio/mpeg;base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}` };
      error = `Voice provider returned HTTP ${res.status}.`;
    } catch {
      error = "Voice provider did not respond.";
    }
  }
  return { ok: false, error };
}

/** External, non-clinical research. Returns dated-at-retrieval source links or nothing. */
export async function webResearch(query: string): Promise<Array<{ title: string; url: string; content: string }>> {
  const key = process.env.TAVILY_API_KEY?.trim();
  if (!key) return [];
  try {
    const res = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ query: query.slice(0, 380), max_results: 4, search_depth: "basic", exclude_domains: ["quora.com", "reddit.com", "pinterest.com"] }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { results?: Array<{ title: string; url: string; content: string }> };
    return (data.results ?? [])
      .filter((r) => /^https:\/\//.test(r.url))
      .map((r) => ({ title: r.title, url: r.url, content: r.content.slice(0, 700) }));
  } catch {
    return [];
  }
}
