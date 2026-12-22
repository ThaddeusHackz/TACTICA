"use client";

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Send, Volume2, X } from 'lucide-react';

type Msg = { role: 'user' | 'assistant'; content: string; audioUrl?: string; meta?: string };
const prompts = ['Explain xG, xT, VAEP and PPDA', 'Which specialist can help beat a 4-3-3 press?', 'How do I upload match film and records?', 'How should I review the Metrica pilot match?'];
const crest = <img src="/brand/crest.png" alt="" width={30} height={30} />;

// Keep the existing named export for layout imports.
export function TacticaCopilot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [voice, setVoice] = useState(false);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState<Msg[]>([{role: 'assistant', content: 'Welcome to TACTICA. Ask about tactics, match metrics or which of the 19 specialists to consult.'}]);
  const field = useRef<HTMLInputElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const restore = useRef(false);
  useEffect(() => {
    if (open) field.current?.focus();
    else if (restore.current) launcher.current?.focus();
    restore.current = false;
  }, [open]);
  useEffect(() => {
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [open, messages, busy, error]);
  function close() {
    restore.current = true;
    setOpen(false);
  }
  async function ask(prompt?: string) {
    const message = (prompt ?? input).trim();
    if (!message || busy) return;
    const next: Msg[] = [...messages, {role: 'user', content: message}];
    setMessages(next);
    if (prompt === undefined) setInput('');
    setError('');
    setBusy(true);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 90000);
    try {
      const res = await fetch('/api/agents/chat', {
        method: 'POST', signal: controller.signal,
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({copilotMode: true, message, voice,
          history: next.slice(-6).map(({role, content}) => ({role, content}))}),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok || typeof data.reply !== 'string' || !data.reply.trim()) {
        setError(res.status === 429 ? 'Too many requests. Wait a moment before retrying.' : 'TACTICA could not answer. Please try again.');
        return;
      }
      setMessages([...next, {role: 'assistant', content: data.reply, audioUrl: data.audioUrl, meta: [data.provider, data.model].filter(Boolean).join(' · ')}]);
    } catch {
      setError(controller.signal.aborted ? 'The request timed out. Try a shorter question.' : 'Connection lost. Check your network and try again.');
    } finally {
      window.clearTimeout(timer);
      setBusy(false);
    }
  }
  return <div className="no-print fixed bottom-3 right-3 z-50 sm:bottom-5 sm:right-5">
    {!open ? <button type="button" ref={launcher} onClick={() => setOpen(true)} aria-label="Open TACTICA Copilot" className="flex items-center gap-2 rounded-full border border-gold bg-charcoal px-4 py-2 text-sm font-bold text-white shadow-xl">{crest} Ask TACTICA</button> :
    <aside aria-label="TACTICA Copilot" onKeyDown={e => {if (e.key === 'Escape') close();}} className="flex h-[540px] max-h-[calc(100dvh-3rem)] w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-gray-300 bg-white text-sm text-gray-900 shadow-2xl">
      <div className="tricolor-bar" />
      <header className="flex shrink-0 items-center gap-2 bg-charcoal p-2 text-white">{crest}<strong className="flex-1">TACTICA Copilot</strong>
        <button type="button" aria-label="ElevenLabs voice readout" aria-pressed={voice} onClick={() => setVoice(v => !v)} className={voice ? 'rounded bg-gold p-3 text-black' : 'p-3'}><Volume2 size={18}/></button>
        <button type="button" aria-label="Close TACTICA Copilot" onClick={close} className="p-3"><X size={18}/></button>
      </header>
      <div ref={log} role="log" aria-label="Conversation" tabIndex={0} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        {messages.map((m,i) => <div key={i} className={`max-w-[92%] whitespace-pre-wrap break-words rounded-xl p-3 ${m.role === 'user' ? 'ml-auto bg-charcoal text-white' : 'bg-gray-100'}`}>
          <span className="sr-only">{m.role === 'user' ? 'You: ' : 'TACTICA: '}</span>{m.content}
          {m.audioUrl && <audio controls src={m.audioUrl} className="mt-2 w-full"/>}
          {m.meta && <small className="mt-2 block text-gray-600">{m.meta}</small>}
        </div>)}
        {messages.length === 1 && prompts.map(q => <button key={q} type="button" className="block rounded-lg border p-2 text-left hover:border-gold" onClick={() => ask(q)}>{q}</button>)}
        {busy && <p role="status">Waiting for TACTICA…</p>}
        {error && <p role="alert" className="text-red-800">{error}</p>}
      </div>
      <form className="flex shrink-0 gap-2 border-t p-2" onSubmit={e => {e.preventDefault(); void ask();}}>
        <input ref={field} aria-label="Question for TACTICA" placeholder="Ask about tactics…" value={input} onChange={e => setInput(e.target.value)} className="min-w-0 flex-1 rounded-lg border bg-white px-2 text-base text-gray-900"/>
        <button type="submit" disabled={busy || !input.trim()} aria-label="Send question" className="rounded-lg bg-gold p-3 text-black disabled:opacity-50"><Send size={18}/></button>
      </form>
      <nav aria-label="Copilot shortcuts" className="flex shrink-0 justify-around gap-1 pb-2 text-xs underline">
        <Link href="/agents" onClick={() => setOpen(false)}>Agent rooms</Link>
        <Link href="/evidence" onClick={() => setOpen(false)}>Evidence</Link>
        <Link href="/matches/new" onClick={() => setOpen(false)}>Upload film</Link>
      </nav>
    </aside>}
  </div>;
}
