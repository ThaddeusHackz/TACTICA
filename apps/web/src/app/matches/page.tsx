import Link from "next/link";
import { ArrowRight, CheckCircle2, Film, Plus, ShieldCheck } from "lucide-react";
import { pilotBundle } from "@/lib/pilot";

export const metadata = {
  title: "Match Library — TACTICA OS",
};

export default function MatchesPage() {
  const home = pilotBundle.metrics.teams.tm_pilot_home;
  const away = pilotBundle.metrics.teams.tm_pilot_away;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-brass">
            Club Intelligence Workspace
          </p>
          <h1 className="mt-1 font-serif text-3xl font-medium text-parchment">
            Match Library
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Tenant-isolated via PostgreSQL FORCE RLS (`eu-central-1`). Every asset requires signed rights attestation.
          </p>
        </div>
        <Link
          href="/matches/new"
          className="inline-flex items-center gap-2 rounded-md bg-parchment px-4 py-2 text-xs font-semibold text-charcoal hover:bg-brass"
        >
          <Plus className="h-4 w-4" />
          Upload New Match
        </Link>
      </div>

      <div className="mt-6 space-y-4">
        <div className="rounded-xl border border-border bg-surface p-6 transition-colors hover:border-muted/60">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <span className="inline-flex items-center gap-1 rounded border border-emeraldAccent/40 bg-emeraldAccent/15 px-2 py-0.5 text-emeraldAccent">
                  <CheckCircle2 className="h-3 w-3" /> READY &middot; COACH REVIEWED
                </span>
                <span className="rounded border border-border bg-canvas px-2 py-0.5 text-muted">
                  open_dataset
                </span>
                <span className="rounded border border-border bg-canvas px-2 py-0.5 text-muted">
                  {pilotBundle.meta.match.id}
                </span>
              </div>

              <h2 className="mt-3 font-serif text-2xl text-parchment">
                Pilot Home XI <span className="font-mono text-emeraldAccent">3</span> &ndash;{" "}
                <span className="font-mono text-cobalt">2</span> Pilot Away XI
              </h2>
              <p className="mt-1 text-xs text-muted">
                {pilotBundle.meta.match.competition} &middot;{" "}
                {pilotBundle.totalEventCount.toLocaleString()} normalized events &middot;{" "}
                {pilotBundle.clips.length} narrative clips &middot; xG {home.xg} vs {away.xg}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/qa"
                className="rounded-md border border-border bg-canvas px-3.5 py-2 font-mono text-xs text-amberWarn hover:border-amberWarn"
              >
                QA Queue ({pilotBundle.qaEvents.length})
              </Link>
              <Link
                href="/demo"
                className="inline-flex items-center gap-1.5 rounded-md bg-parchment px-4 py-2 text-xs font-semibold text-charcoal hover:bg-brass"
              >
                Open Match Room
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-border bg-surface p-5">
            <div className="flex items-center gap-2 font-mono text-xs text-emeraldAccent">
              <ShieldCheck className="h-4 w-4" />
              <span>CLUB FIXED-CAMERA INGEST (M2)</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Supports MP4 / MKV up to 8 GB from Veo, Pixellot, Spiideo, or club analyst cameras.
              Generates 720p/25fps proxy, full-match timeline sprites (no truncation), Groq Whisper STT,
              and 14-stage Modal/RunPod optical tracking.
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface p-5">
            <div className="flex items-center gap-2 font-mono text-xs text-brass">
              <Film className="h-4 w-4" />
              <span>COMPLIANT YOUTUBE DEMO MODE</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Evaluates metadata/transcripts only when you do not yet have match video. Strictly capped
              at 0.62 confidence with optical pixel tracking, event extraction, and recruitment metrics disabled.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
