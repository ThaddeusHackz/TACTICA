import Link from "next/link";
import { ArrowRight, Eye, Film, Lock, ShieldCheck, Sparkles, Target, Upload } from "lucide-react";
import { TacticalPitch3D } from "@/components/TacticalPitch3D";
import { SignatureMotion } from "@/components/SignatureMotion";
import { agentsRegistry, pilotBundle } from "@/lib/pilot";
import { getAgentProfile } from "@/lib/agent-profiles";

export default function HomePage() {
  const home = pilotBundle.metrics.teams.tm_pilot_home || {};
  const away = pilotBundle.metrics.teams.tm_pilot_away || {};
  const featuredAgents = agentsRegistry.agents.slice(0, 9);

  return (
    <div className="bg-grid-architectural">
      <SignatureMotion />
      <div aria-hidden="true" className="tactica-intro">
        <span className="tactica-intro-crest" />
        TACTICA
      </div>
      {/* HERO: Championship Red / Gold / Green / Black / White + Live 3D Pitch */}
      <section className="relative overflow-hidden border-b border-border">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(820px 420px at 12% 0%, rgba(206, 17, 38, 0.16), transparent 62%), radial-gradient(760px 420px at 88% 8%, rgba(0, 107, 63, 0.20), transparent 62%), radial-gradient(540px 260px at 50% 0%, rgba(252, 209, 22, 0.10), transparent 65%)",
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2.5 rounded-full border border-gold/40 bg-charcoal/85 px-3.5 py-1.5 backdrop-blur-md">
                <img src="/brand/crest.png" alt="TACTICA" width={20} height={20} />
                <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-gold">
                  TACTICA · Football intelligence
                </span>
              </div>

              <h1 className="mt-5 font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
                Where did the{" "}
                <span className="text-gold">press break?</span>{" "}
                
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted">
                Explore a 3–2 pilot match on the 3D pitch, or bring your own match records. Ask one of 19 specialists to separate what the evidence shows from what you still need to check.</p>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/matches/new"
                  className="inline-flex items-center gap-2 rounded-xl bg-crimson px-5 py-3 text-sm font-semibold text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-gold hover:text-canvas"
                >
                  <Upload className="h-4 w-4" />
                  Start a match review
                </Link>
                <Link
                  href="/agents"
                  className="inline-flex items-center gap-2 rounded-xl border border-gold/60 bg-charcoal/80 px-5 py-3 text-sm font-semibold text-gold transition-all hover:-translate-y-0.5 hover:bg-gold hover:text-canvas"
                >
                  Enter 19 AI Agent Rooms
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/demo"
                  className="inline-flex items-center gap-2 rounded-xl border border-emeraldAccent/50 bg-pitch/20 px-4 py-3 text-sm font-semibold text-emeraldAccent transition-colors hover:border-emeraldAccent hover:text-white"
                >
                  Open Full Pilot Match
                </Link>
                <Link href="/replay" className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-3 text-sm font-semibold text-ink hover:border-crimson">
                  Replay the press
                </Link>
              </div>

              {/* Pilot metrics strip */}
              <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { k: "Pilot Events", v: String(pilotBundle.totalEventCount), c: "text-white" },
                  { k: "xG Split", v: `${Number(home.xg || 1.83).toFixed(2)} - ${Number(away.xg || 1.98).toFixed(2)}`, c: "text-gold" },
                  { k: "PPDA Press", v: `${Number(home.ppda || 4.95).toFixed(2)} vs ${Number(away.ppda || 4.76).toFixed(2)}`, c: "text-emeraldAccent" },
                  { k: "AI Backroom", v: "19 Rooms", c: "text-crimson" },
                ].map((stat) => (
                  <div key={stat.k} className="tactica-glass rounded-xl px-3.5 py-2.5">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-muted">{stat.k}</div>
                    <div className={`mt-0.5 font-mono text-base font-bold ${stat.c}`}>{stat.v}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive 3D Tactical Pitch */}
            <div className="lg:col-span-6">
              <div className="tactica-glass overflow-hidden rounded-2xl border border-gold/35 p-2 shadow-2xl">
                <div className="mb-2 flex items-center justify-between px-2 pt-1 font-mono text-[11px]">
                  <span className="inline-flex items-center gap-2 text-white">
                    <span className="h-2 w-2 rounded-full bg-emeraldAccent animate-tactica-pulse" />
                    PILOT MATCH · 105x68m · DRAG TO ORBIT
                  </span>
                  <span className="text-gold">
                    Home {pilotBundle.meta.match.home_score} - {pilotBundle.meta.match.away_score} Away
                  </span>
                </div>
                <TacticalPitch3D initialMode="shots" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="film-title" className="mx-auto grid max-w-7xl items-center gap-8 px-4 pt-10 sm:px-6 lg:grid-cols-2 lg:px-8">
        <video className="aspect-video w-full rounded-2xl bg-black shadow-xl" controls muted playsInline preload="none" poster="/brand/poster.webp" aria-label="TACTICA brand film: the club crest and wordmark in motion">
          <source src="/brand/reel.mp4" type="video/mp4" />
          <a href="/brand/reel.mp4">Watch the TACTICA brand film</a>
        </video>
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-crimson">Pilot match / 07:45 to 08:08</p>
          <h2 id="film-title" className="mt-3 font-serif text-3xl font-semibold text-ink">One recovery. Eight passes. A goal.</h2>
          <p className="my-4 max-w-lg leading-relaxed text-muted">Watch the TACTICA crest come to life in the brand film. Then open the pilot match and follow the move from Player 7’s tackle to Player 10’s finish. Which pass made the difference?</p>
          <Link href="/demo" className="inline-flex items-center gap-2 font-semibold text-crimson underline underline-offset-4">Explore the pilot match <ArrowRight size={16} /></Link>
        </div>
      </section>

      {/* CORE CAPABILITIES: Beyond Standard Analytics */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="font-mono text-xs font-semibold uppercase tracking-widest text-crimson">
              BUILT FOR COACHES, ANALYSTS, SCOUTS &amp; PLAYERS
            </div>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-white">
              From a match record to a coaching question
            </h2>
          </div>
          <span className="font-mono text-xs text-emeraldAccent">Apache 2.0 · Provider charges may apply</span>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="tactica-glass tactica-card-hover rounded-2xl border border-crimson/35 p-6">
            <Film className="h-6 w-6 text-crimson" />
            <h3 className="mt-4 text-lg font-semibold text-white">Watch Film, Records &amp; Screenshots</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Upload club match footage, CSV/JSON event sheets, scouting PDFs, or freeze-frame screenshots. TACTICA dissects body orientation under press, half-space gaps, and transition recovery lag.
            </p>
            <Link href="/matches/new" className="mt-4 inline-flex items-center gap-1 font-mono text-xs font-semibold text-gold hover:text-white">
              Open Upload &amp; Train Studio <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="tactica-glass tactica-card-hover rounded-2xl border border-gold/35 p-6">
            <Target className="h-6 w-6 text-gold" />
            <h3 className="mt-4 text-lg font-semibold text-white">How to Defeat Any Opponent</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Ask any specialist how to break a low block, counter an aggressive 4-3-3 high press, exploit a goalkeeper&apos;s near-post habits, or turn weaknesses into 60-minute pitch drills.
            </p>
            <Link href="/agents/head_coach" className="mt-4 inline-flex items-center gap-1 font-mono text-xs font-semibold text-gold hover:text-white">
              Enter Head Coach War Room <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="tactica-glass tactica-card-hover rounded-2xl border border-emeraldAccent/35 p-6">
            <Eye className="h-6 w-6 text-emeraldAccent" />
            <h3 className="mt-4 text-lg font-semibold text-white">Every Claim Points To Evidence</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Computer vision measures, deterministic math computes (xG, xT, VAEP, PPDA), and AI specialists cite every event, metric, and clip timecode. Stuck anywhere? Click the floating side AI Copilot.
            </p>
            <Link href="/demo" className="mt-4 inline-flex items-center gap-1 font-mono text-xs font-semibold text-emeraldAccent hover:text-white">
              Inspect 30/30 Pilot Match Citations <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 19 UNIQUE INTERACTIVE AI AGENT ROOMS */}
      <section className="border-t border-border bg-charcoal/70 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="font-mono text-xs font-semibold uppercase tracking-widest text-gold">
                CLICK ANY SPECIALIST · UNIQUE FULL WORKSPACE PER ROLE
              </div>
              <h2 className="mt-1 font-serif text-3xl font-semibold text-white">
                Your 19-Agent AI Backroom Staff
              </h2>
            </div>
            <Link
              href="/agents"
              className="inline-flex items-center gap-1.5 rounded-lg border border-gold/50 bg-gold/10 px-4 py-2 font-mono text-xs font-semibold text-gold hover:bg-gold hover:text-canvas"
            >
              View All {agentsRegistry.agents.length} Agent Rooms <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {featuredAgents.map((agent) => {
              const prof = getAgentProfile(agent.id);
              return (
                <Link
                  key={agent.id}
                  href={`/agents/${agent.id}`}
                  className="tactica-card-hover group flex flex-col justify-between rounded-xl border border-border bg-surface p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-gold">{agent.department}</span>
                      {agent.medical_gated ? (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] text-crimson"><Lock className="h-3 w-3" /> Gated</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emeraldAccent"><Sparkles className="h-3 w-3" /> Open Room</span>
                      )}
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-white group-hover:text-gold">{agent.name}</h3>
                    <p className="mt-1 text-xs text-muted">{prof.roomTitle}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3 font-mono text-[11px] text-muted">
                    <span>{agent.tools.length} tools · {agent.autonomy}</span>
                    <span className="text-white group-hover:text-gold">Enter Room →</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* GOVERNANCE STRIP */}
      <section className="border-t border-border py-10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 font-mono text-xs text-muted sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 text-emeraldAccent">
            <ShieldCheck className="h-4 w-4" />
            <span>30/30 Pilot Validation Gates · FORCE RLS Isolation · FIFA Art. 19 U16 Guard · FEATURE_MEDICAL=false</span>
          </div>
          <Link href="/legal" className="text-gold hover:text-white">
            Read Compliance &amp; Rights Charter →
          </Link>
        </div>
      </section>
    </div>
  );
}
