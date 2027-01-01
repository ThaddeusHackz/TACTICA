"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Mic, Send, Square, X } from "lucide-react";
import { getAskContext } from "@/lib/ask-context";
import { agentsRegistry } from "@/lib/pilot";

type Msg = { role: "user" | "assistant"; content: string; audioUrl?: string; meta?: string; sources?: Array<{ title: string; url: string }> };
const PROMPTS = ["What is PPDA?", "Did our press work?", "What should we practise?", "How do I bring a match?"];
const subscribe = (cb: () => void) => {
  window.addEventListener("tactica:context", cb);
  return () => window.removeEventListener("tactica:context", cb);
};

/** Ask TACTICA: a side guide to evidence, not another decision maker. */
export function TacticaCopilot() {
  const pathname = usePathname();
  const pinned = useSyncExternalStore(subscribe, getAskContext, () => null);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [voice, setVoice] = useState(false);
  const [recording, setRecording] = useState(false);
  const [note, setNote] = useState("");
  const [usePinned, setUsePinned] = useState(true);
  const [messages, setMessages] = useState<Msg[]>([]);
  const field = useRef<HTMLTextAreaElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const restore = useRef(false);
  const log = useRef<HTMLDivElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);

  const room = agentsRegistry.agents.find((a) => pathname === `/agents/${a.id}`);
  const context = usePinned ? pinned : null;

  useEffect(() => {
    const onAsk = (e: Event) => {
      setOpen(true);
      const question = (e as CustomEvent<string | undefined>).detail;
      if (question) setInput(question);
    };
    window.addEventListener("tactica:ask", onAsk);
    return () => window.removeEventListener("tactica:ask", onAsk);
  }, []);
  useEffect(() => {
    if (open) field.current?.focus();
    else if (restore.current) launcher.current?.focus();
    restore.current = false;
  }, [open]);
  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [messages, busy, open]);
  useEffect(() => () => recorder.current?.stream.getTracks().forEach((t) => t.stop()), []);

  function close() {
    recorder.current?.state === "recording" && recorder.current.stop();
    restore.current = true;
    setOpen(false);
  }

  async function record() {
    if (recording) return recorder.current?.stop();
    setNote("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const rec = new MediaRecorder(stream);
      recorder.current = rec;
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        setNote("Transcribing...");
        const body = new FormData();
        body.append("audio", new Blob(chunks, { type: rec.mimeType }));
        const data = await fetch("/api/transcribe", { method: "POST", body }).then((r) => r.json()).catch(() => null);
        if (data?.ok) { setInput(data.text); setNote("Check the transcript, then send."); field.current?.focus(); }
        else setNote(data?.error || "Could not transcribe. Type your question.");
      };
      rec.start();
      setRecording(true);
      setTimeout(() => rec.state === "recording" && rec.stop(), 45_000);
    } catch {
      setNote("Microphone unavailable. Type your question.");
    }
  }

  async function ask(prompt?: string) {
    const question = (prompt ?? input).trim();
    if (!question || busy) return;
    const next: Msg[] = [...messages, { role: "user", content: question }];
    setMessages(next);
    setInput("");
    setNote("");
    setBusy(true);
    const scope = [
      context && `Selected: ${context.match}, period ${context.period}, clock ${context.clock}, room ${context.room}, event ${context.eventId}.`,
      room && `The user is in the ${room.name} room.`,
    ].filter(Boolean).join(" ");
    try {
      const res = await fetch("/api/agents/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(90_000),
        body: JSON.stringify({
          copilotMode: true,
          demo: !!context,
          message: scope ? `${question}\n\n(${scope})` : question,
          voice,
          history: next.slice(-6).map(({ role, content }) => ({ role, content })),
        }),
      });
      const data = await res.json();
      setMessages((cur) => [...cur, data.ok
        ? { role: "assistant", content: data.reply, audioUrl: data.audioUrl, sources: data.sources, meta: `${data.provider} · ${data.provenance}` }
        : { role: "assistant", content: `No answer was produced. ${data.error ?? ""}` }]);
      if (data.voiceError) setNote(`${data.voiceError} The text answer is above.`);
    } catch {
      setMessages((cur) => [...cur, { role: "assistant", content: "No answer was produced. The request did not complete." }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="no-print no-reveal">
      {!open && (
        <button ref={launcher} type="button" onClick={() => setOpen(true)} className="fixed bottom-4 right-4 z-50 flex min-h-12 items-center gap-2 rounded-full bg-[#F4C44F] px-5 font-bold text-[#101510] shadow-lift">
          <img src="/brand/crest.png" alt="" width={26} height={26} /> Ask TACTICA
        </button>
      )}
      {open && (
        <aside
          role="dialog"
          aria-label="Ask TACTICA"
          onKeyDown={(e) => e.key === "Escape" && close()}
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[85vh] flex-col rounded-t-2xl border border-border bg-white text-ink shadow-lift sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[400px] sm:rounded-none"
        >
          <header className="flex items-center justify-between border-b border-border px-4 py-2">
            <strong>Ask TACTICA</strong>
            <button type="button" onClick={close} aria-label="Close Ask TACTICA" className="grid h-11 w-11 place-items-center"><X size={20} /></button>
          </header>
          <div className="border-b border-border bg-surfaceAlt px-4 py-2 text-xs text-muted">
            {pinned ? (
              <label className="flex min-h-11 items-center gap-2">
                <input type="checkbox" checked={usePinned} onChange={(e) => setUsePinned(e.target.checked)} />
                <span>Use selection: {pinned.match}, period {pinned.period}, {pinned.clock}, {pinned.room}</span>
              </label>
            ) : (
              <p>No match selected{room ? `. Room: ${room.name}` : ""}. Answers here are general.</p>
            )}
          </div>
          <div ref={log} aria-live="polite" className="min-h-40 flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            {!messages.length && (
              <>
                <p className="text-muted">Ask what you are looking at. Open the moment behind any claim before you act on it.</p>
                <div className="flex flex-wrap gap-2">
                  {PROMPTS.map((p) => (
                    <button key={p} type="button" onClick={() => ask(p)} className="min-h-11 rounded-full border border-border px-3 text-xs font-semibold">{p}</button>
                  ))}
                </div>
                <Link href="/demo" className="inline-block underline">Open the pilot match</Link>
              </>
            )}
            {messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "ml-8 rounded-xl bg-[#101510] p-3 text-white" : "mr-4 rounded-xl border border-border p-3"}>
                <p className="whitespace-pre-wrap break-words" style={m.role === "user" ? { color: "#fff" } : undefined}>{m.content}</p>
                {m.audioUrl && <audio controls src={m.audioUrl} className="mt-2 w-full" />}
                {m.sources?.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="mt-1 block text-xs underline">{s.title}</a>)}
                {m.meta && <p className="mt-2 text-[11px] text-muted">{m.meta}</p>}
              </div>
            ))}
            {busy && <p role="status" className="text-muted">Checking the evidence...</p>}
          </div>
          <form className="border-t border-border p-3" onSubmit={(e) => { e.preventDefault(); ask(); }}>
            {note && <p role="status" className="mb-2 text-xs text-muted">{note}</p>}
            <div className="flex items-end gap-2">
              <textarea
                ref={field}
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(); } }}
                aria-label="Your question or transcript"
                placeholder="Where did our press break?"
                className="min-w-0 flex-1 rounded-lg border border-border bg-white p-2 text-sm"
              />
              <button type="button" onClick={record} aria-label={recording ? "Stop recording" : "Record a question"} className="grid h-11 w-11 place-items-center rounded-lg border border-border">
                {recording ? <Square size={18} /> : <Mic size={18} />}
              </button>
              <button type="submit" disabled={busy || !input.trim()} aria-label="Send" className="grid h-11 w-11 place-items-center rounded-lg bg-[#F4C44F] text-[#101510] disabled:opacity-40">
                <Send size={18} />
              </button>
            </div>
            <label className="mt-2 flex items-center gap-2 text-xs text-muted">
              <input type="checkbox" checked={voice} onChange={(e) => setVoice(e.target.checked)} /> Also read the answer aloud (never autoplays)
            </label>
          </form>
        </aside>
      )}
    </div>
  );
}
