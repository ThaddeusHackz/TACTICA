"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ROOM_CONTRACTS } from "@/lib/room-contracts";
import { ArrowLeft, Lock, Send, ShieldCheck, Upload, Volume2, Sparkles } from "lucide-react";
import { agentsRegistry, pilotBundle } from "@/lib/pilot";
import { getAgentProfile } from "@/lib/agent-profiles";

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
  audioUrl?: string;
  meta?: string;
}

export default function RoomClient({ roleId }: { roleId: string }) {
  const foundAgent = agentsRegistry.agents.find((a) => a.id === roleId);
  const profile = getAgentProfile(roleId);

  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState("");
  const [contextNote, setContextNote] = useState("");
  const [voiceOn, setVoiceOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [research, setResearch] = useState(false);
  const contract = ROOM_CONTRACTS[roleId];
  const historyKey = `tactica.room.${roleId}`;

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(historyKey) || "[]") as ChatTurn[];
      if (saved.length) setMessages(saved);
    } catch { /* ignore unreadable history */ }
  }, [historyKey]);
  useEffect(() => {
    if (messages.length) localStorage.setItem(historyKey, JSON.stringify(messages.slice(-20).map(({ role, content, meta }) => ({ role, content, meta }))));
  }, [messages, historyKey]);

  if (!foundAgent) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="font-serif text-3xl text-white">Agent room not found</h1>
        <p className="mt-2 text-sm text-muted">Pick any of the 19 TACTICA backroom agents from the directory.</p>
        <Link href="/agents" className="mt-6 inline-flex items-center gap-2 rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-canvas">
          <ArrowLeft className="h-4 w-4" /> Back to all 19 agents
        </Link>
      </div>
    );
  }

  const agent = foundAgent;

  const accentBorder =
    profile.accent === "crimson"
      ? "border-crimson/50"
      : profile.accent === "emerald"
      ? "border-emeraldAccent/50"
      : "border-gold/50";
  const accentText =
    profile.accent === "crimson"
      ? "text-crimson"
      : profile.accent === "emerald"
      ? "text-emeraldAccent"
      : "text-gold";

  async function sendPrompt(explicitText?: string) {
    const q = (explicitText ?? input).trim();
    if (!q || busy) return;
    setInput("");
    const next = [...messages, { role: "user" as const, content: q }];
    setMessages(next);
    setBusy(true);
    try {
      const res = await fetch("/api/agents/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentId: agent.id,
          message: q,
          contextNote,
          voice: voiceOn,
          research,
          history: next.slice(-8).map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();
      if (!data.ok) {
        setMessages((cur) => [...cur, { role: "assistant", content: data.error || "Agent request blocked or failed." }]);
      } else {
        setMessages((cur) => [
          ...cur,
          {
            role: "assistant",
            content: data.reply,
            audioUrl: data.audioUrl,
            meta: `${data.provider} · ${data.model} · ${data.provenance} · ${new Date().toLocaleString()}${(data.sources ?? []).map((x: { url: string }) => ` · ${x.url}`).join("")}${data.voiceError ? ` · ${data.voiceError}` : ""}`,
          },
        ]);
      }
    } catch {
      setMessages((cur) => [...cur, { role: "assistant", content: "Could not connect to /api/agents/chat." }]);
    } finally {
      setBusy(false);
    }
  }

  function handleRecordFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "").slice(0, 6000);
      setContextNote((prev) => `${prev ? prev + "\n" : ""}[Uploaded ${file.name}]\n${text}`);
    };
    reader.readAsText(file);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link href="/agents" className="inline-flex items-center gap-1.5 font-mono text-xs text-muted hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5" /> All 19 Backroom Agents
        </Link>
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <span className="rounded border border-border bg-surface px-2 py-1 text-muted">{agent.autonomy}</span>
          <span className="rounded border border-emeraldAccent/40 bg-pitch/20 px-2 py-1 text-emeraldAccent">Approver: {agent.approver}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="tactica-glass rounded-xl p-3">
            <div className="mb-2 px-2 font-mono text-[10px] font-semibold uppercase tracking-widest text-gold">
              Switch Agent Room (19)
            </div>
            <div className="max-h-[680px] space-y-1 overflow-y-auto pr-1">
              {agentsRegistry.agents.map((a) => {
                const active = a.id === agent.id;
                return (
                  <Link
                    key={a.id}
                    href={`/agents/${a.id}`}
                    className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-xs transition-colors ${
                      active
                        ? "border border-gold/50 bg-surfaceAlt font-semibold text-white"
                        : "text-muted hover:bg-surface hover:text-white"
                    }`}
                  >
                    <span className="truncate">{a.name}</span>
                    {a.medical_gated && <Lock className="h-3 w-3 shrink-0 text-crimson" />}
                  </Link>
                );
              })}
            </div>
          </div>
        </aside>

        <div className="space-y-5 lg:col-span-9">
          <header className={`tactica-glass rounded-2xl border p-6 ${accentBorder}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className={`font-mono text-xs font-semibold uppercase tracking-widest ${accentText}`}>
                  {agent.department} · {profile.roomTitle}
                </div>
                <h1 className="mt-1 font-serif text-3xl font-semibold text-white">{agent.name}</h1>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{agent.mission}</p>
              </div>
              {agent.medical_gated ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-crimson/50 bg-crimson/15 px-3 py-1.5 font-mono text-xs text-crimson">
                  <Lock className="h-3.5 w-3.5" /> FEATURE_MEDICAL = false
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-emeraldAccent/50 bg-pitch/25 px-3 py-1.5 font-mono text-xs text-emeraldAccent">
                  <ShieldCheck className="h-3.5 w-3.5" /> AI runs when you ask · needs review
                </span>
              )}
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {profile.signatureSignals.map((sig, i) => (
                <div key={sig} className="rounded-xl border border-border bg-canvas/75 px-3.5 py-2.5">
                  <div className="font-mono text-[10px] uppercase text-muted">Focus Pillar 0{i + 1}</div>
                  <div className="mt-0.5 text-sm font-semibold text-white">{sig}</div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[10px] uppercase text-muted">Contracted tools:</span>
              {agent.tools.map((t) => (
                <span key={t} className="rounded border border-border bg-canvas px-2 py-0.5 font-mono text-[10.5px] text-ink">
                  {t}
                </span>
              ))}
            </div>
          </header>

          <section aria-labelledby="room-question" className="rounded-2xl border-2 border-[#F4C44F] bg-white p-5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-muted">{contract.room} · first question</p>
            <h2 id="room-question" className="mt-1 font-serif text-2xl font-semibold text-ink">{contract.question}</h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">{contract.workbench}</p>
            {["data_analyst", "performance_analyst"].includes(roleId) && <Link href="/numbers" className="mt-2 inline-block text-sm font-semibold text-ink underline">Open the Numbers Desk</Link>}
            {["scout", "chief_scout", "first_team_coach_attack", "first_team_coach_defence"].includes(roleId) && <Link href="/players" className="mt-2 inline-block text-sm font-semibold text-ink underline">Open pilot player cards</Link>}
            <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
              <div><dt className="text-muted">Deliverable</dt><dd className="font-mono font-semibold text-ink">{contract.deliverable}</dd></div>
              <div><dt className="text-muted">Review owner</dt><dd className="font-semibold text-ink">{contract.owner}</dd></div>
              <div><dt className="text-muted">Autonomy bound</dt><dd className="font-semibold text-ink">{contract.bound}</dd></div>
            </dl>
            {agent.medical_gated ? (
              <p className="mt-3 text-sm font-semibold text-crimson">Locked. This room needs clinician approval and a configured medical environment. No records are shown or sent.</p>
            ) : (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <button type="button" disabled={busy} onClick={() => sendPrompt(contract.question)} className="min-h-11 rounded-lg bg-[#F4C44F] px-4 text-sm font-bold text-[#101510] disabled:opacity-40">Ask this question</button>
                {agent.tools.includes("web_search") && agent.id !== "performance_analyst" && (
                  <label className="flex min-h-11 items-center gap-2 text-xs text-muted"><input type="checkbox" checked={research} onChange={(e) => setResearch(e.target.checked)} /> Include web research with source links</label>
                )}
                {messages.length > 0 && (
                  <button type="button" onClick={() => { setMessages([]); localStorage.removeItem(historyKey); }} className="min-h-11 text-xs underline">Clear this room&apos;s history</button>
                )}
              </div>
            )}
            {!contextNote && !agent.medical_gated && <p className="mt-2 text-xs text-muted">Data gap: no club records attached. Attach them below, or the answer will ask for them.</p>}
          </section>

          <section className="tactica-glass rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-white">
                  Give {agent.name} your club records
                </h2>
                <p className="text-xs text-muted">
                  Attach a CSV, JSON, or TXT match/player log (or paste notes) so this specialist analyzes your real squad alongside the {pilotBundle.meta.match.home_score}-{pilotBundle.meta.match.away_score} pilot dataset.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gold/50 bg-gold/10 px-3 py-1.5 font-mono text-xs font-semibold text-gold hover:bg-gold hover:text-canvas">
                <Upload className="h-3.5 w-3.5" />
                Attach CSV / JSON / TXT
                <input type="file" accept=".csv,.json,.txt,.md" onChange={handleRecordFile} className="hidden" />
              </label>
            </div>
            <textarea
              rows={2}
              value={contextNote}
              onChange={(e) => setContextNote(e.target.value)}
              placeholder="Optional: paste opponent formation, player stats, match timestamps, or tactical observations..."
              className="mt-3 w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-xs text-ink outline-none focus:border-gold"
            />
          </section>

          <section className="tactica-glass flex flex-col overflow-hidden rounded-2xl border border-border">
            <div className="flex items-center justify-between border-b border-border bg-charcoal/90 px-5 py-3">
              <div className="flex items-center gap-2">
                <Sparkles className={`h-4 w-4 ${accentText}`} />
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-white">
                  Live {agent.name} Console
                </span>
              </div>
              <button
                type="button"
                onClick={() => setVoiceOn((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] ${
                  voiceOn ? "border-gold bg-gold/20 text-gold" : "border-border text-muted hover:text-white"
                }`}
              >
                <Volume2 className="h-3.5 w-3.5" />
                {voiceOn ? "Voice Brief ON" : "Voice Brief OFF"}
              </button>
            </div>

            <div className="min-h-[300px] max-h-[500px] space-y-3 overflow-y-auto p-5">
              {messages.length === 0 ? (
                <div>
                  <p className="text-xs text-muted">
                    Pitch focus: <span className="text-white">{profile.pitchFocus}</span>. Choose a role command below or type your own tactical question:
                  </p>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {profile.quickCommands.map((cmd) => (
                      <button
                        key={cmd}
                        type="button"
                        disabled={agent.medical_gated || busy}
                        onClick={() => sendPrompt(cmd)}
                        className="rounded-xl border border-border bg-canvas/80 p-3 text-left text-xs text-ink transition-colors hover:border-gold/60 hover:text-white disabled:opacity-45"
                      >
                        {cmd}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((m, i) => (
                  <div key={i} className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}>
                    <div
                      className={`max-w-[90%] whitespace-pre-wrap rounded-xl px-4 py-3 text-sm leading-relaxed ${
                        m.role === "user"
                          ? "bg-crimson text-white"
                          : "border border-border bg-canvas text-ink"
                      }`}
                    >
                      {m.content}
                    </div>
                    {m.audioUrl && <audio controls src={m.audioUrl} className="mt-2 w-full max-w-md" />}
                    {m.meta && <span className="mt-1 font-mono text-[10px] text-muted">{m.meta}</span>}
                  </div>
                ))
              )}
              {busy && <div className="font-mono text-xs text-gold">{agent.name} is dissecting telemetry and drafting a cited brief...</div>}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendPrompt();
              }}
              className="flex gap-2 border-t border-border bg-charcoal/80 p-4"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={agent.medical_gated || busy}
                placeholder={
                  agent.medical_gated
                    ? "Locked by FEATURE_MEDICAL=false governance gate"
                    : `Ask ${agent.name} about tactics, player weaknesses, opponent counters, or drills...`
                }
                className="flex-1 rounded-xl border border-border bg-canvas px-4 py-2.5 text-sm text-white outline-none focus:border-gold disabled:opacity-40"
              />
              <button
                type="submit"
                disabled={agent.medical_gated || busy || !input.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gold px-4 py-2.5 text-xs font-bold text-canvas transition-opacity hover:opacity-90 disabled:opacity-40"
              >
                <Send className="h-4 w-4" /> Ask
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
