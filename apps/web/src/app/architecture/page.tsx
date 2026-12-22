"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Cpu, Database, Server, ShieldCheck } from "lucide-react";

export default function ArchitecturePage() {
  const [health, setHealth] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then(setHealth)
      .catch(() => null);
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-border pb-6">
        <p className="font-mono text-xs uppercase tracking-widest text-brass">
          System Architecture &amp; Deployment Topology
        </p>
        <h1 className="mt-1 font-serif text-3xl font-medium text-parchment">
          Deterministic Football Intelligence Stack
        </h1>
        <p className="mt-1.5 max-w-3xl text-sm text-muted">
          TACTICA separates real-time user surfaces on Vercel from heavy Python/FFmpeg/LangGraph compute on
          Render and serverless GPU perception on Modal/RunPod, anchored by EU PostgreSQL FORCE RLS.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
        {[
          {
            icon: Cpu,
            title: "Vercel — TACTICA Web OS (apps/web)",
            items: [
              "Next.js 15 App Router, TypeScript strict, Three.js WebGL2 3D pitch engine",
              "Zero-login /demo Pilot Match Explorer backed by real 1,941-event Metrica bundle",
              "Interactive Evidence Drawer, Keyboard Timeline, Analyst QA Console, 19-Agent Registry",
              "Zero LLM or service_role secrets exposed to browser bundles",
            ],
          },
          {
            icon: Server,
            title: "Render — FastAPI Core & CPU Workers (apps/api, services/*)",
            items: [
              "FastAPI REST + SSE gateway (RFC 7807 Problem Details + tenant RLS context)",
              "Deterministic Analytics Engine (LightGBM xG, 12×8 xT, VAEP, PPDA, 64d pgvector)",
              "Default-deny ToolGateway enforcing config/tools.yaml ∩ config/roles.yaml",
              "FFmpeg 720p proxy + full hover sprites, Groq Whisper STT, Playwright PDF & cached ElevenLabs TTS",
            ],
          },
          {
            icon: Database,
            title: "Supabase EU (eu-central-1) & Upstash Redis EU",
            items: [
              "49 production PostgreSQL tables with citext, pgvector HNSW, and FORCE ROW LEVEL SECURITY",
              "NULLIF(current_setting('app.current_org_id', true), '') blocks blank-session leaks",
              "Upstash Redis eu-central-1 for Arq queues (ingest/cv/analytics/agents/delivery) & 24h Tavily cache",
              "Cloudflare R2 EU zero-egress storage with 15-min signed watermarked HLS clip URLs",
            ],
          },
          {
            icon: ShieldCheck,
            title: "Verified v2.1 Model Pins & Hard Guardrails",
            items: [
              "Primary LLM: gemini-3.8-flash · Deep Synthesis: gemini-3.1-pro-preview · Embeddings: gemini-embedding-2",
              "Groq STT: whisper-large-v3-turbo · Fallback LLM: openai/gpt-oss-120b / 20b",
              "TTS: eleven_v4_turbo (SHA-256 cached in R2) · Hard LLM ceiling <= $0.60 / match",
              "Automated CI: 30/30 Pilot Validation + 11/11 Red-Team Pytest + Next.js Build + Gitleaks",
            ],
          },
        ].map((block) => {
          const Icon = block.icon;
          return (
            <div key={block.title} className="rounded-xl border border-border bg-surface p-6">
              <div className="flex items-center gap-2 font-mono text-xs text-parchment">
                <Icon className="h-4 w-4 text-brass" />
                <span>{block.title}</span>
              </div>
              <ul className="mt-4 space-y-2 text-xs leading-relaxed text-muted">
                {block.items.map((it) => (
                  <li key={it} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emeraldAccent" />
                    <span>{it}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="mt-8 rounded-xl border border-border bg-surface p-6">
        <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-parchment">
          Live Runtime Health Telemetry (`GET /api/health`)
        </h2>
        <pre className="mt-3 overflow-auto rounded border border-border bg-canvas p-4 font-mono text-xs text-emeraldAccent">
          {health ? JSON.stringify(health, null, 2) : "Loading /api/health..."}
        </pre>
      </div>
    </div>
  );
}
