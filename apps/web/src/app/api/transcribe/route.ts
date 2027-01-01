import { NextResponse } from "next/server";
import { rateLimited } from "@/lib/rate-limit";

const MAX = 4 * 1024 * 1024;

export async function POST(req: Request) {
  const limited = rateLimited(req, "transcribe", 8);
  if (limited) return limited;
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key) return NextResponse.json({ ok: false, error: "Voice input is not configured. Type your question." }, { status: 503 });
  const form = await req.formData().catch(() => null);
  const audio = form?.get("audio");
  if (!(audio instanceof Blob) || !audio.size || audio.size > MAX || !/^(audio|video)\//.test(audio.type)) {
    return NextResponse.json({ ok: false, error: "Send an audio recording up to 4 MB." }, { status: 400 });
  }
  const upstream = new FormData();
  upstream.append("file", audio, audio.type.includes("mp4") ? "question.mp4" : "question.webm");
  upstream.append("model", process.env.GROQ_STT_MODEL?.trim() || "whisper-large-v3-turbo");
  try {
    const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}` },
      body: upstream,
      signal: AbortSignal.timeout(25_000),
    });
    const text = res.ok ? ((await res.json()) as { text?: string }).text?.trim() : "";
    if (!text) throw new Error("empty");
    return NextResponse.json({ ok: true, text });
  } catch {
    return NextResponse.json({ ok: false, error: "Could not transcribe that recording. Type your question." }, { status: 502 });
  }
}
