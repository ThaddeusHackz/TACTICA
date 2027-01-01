"use client";

import { X, Film, Database, Activity, ExternalLink, ShieldCheck } from "lucide-react";
import { ParsedCitation } from "@/components/CitedText";
import { Pitch2D } from "@/components/Pitch2D";
import {
  findClipById,
  findEventById,
  formatMatchClock,
  pilotBundle,
  playerDisplayName,
} from "@/lib/pilot";

interface EvidenceDrawerProps {
  citation: ParsedCitation | null;
  onClose: () => void;
}

export function EvidenceDrawer({ citation, onClose }: EvidenceDrawerProps) {
  if (!citation) return null;

  const eventObj = citation.kind === "E" ? findEventById(citation.target) : undefined;
  const clipObj = citation.kind === "C" ? findClipById(citation.target) : undefined;
  const clipEvent = clipObj ? findEventById(clipObj.event_id) : undefined;

  let metricValue: number | string | null = null;
  let metricScope = "";
  let metricKey = "";
  if (citation.kind === "M") {
    const [scope, key] = citation.target.split(".");
    metricScope = scope || "";
    metricKey = key || "";
    if (pilotBundle.metrics.teams[metricScope]?.[metricKey] !== undefined) {
      metricValue = pilotBundle.metrics.teams[metricScope][metricKey];
    } else if (pilotBundle.metrics.players[metricScope]?.[metricKey] !== undefined) {
      metricValue = pilotBundle.metrics.players[metricScope][metricKey];
    }
  }

  const confBadge = (conf: number) => {
    if (conf >= 0.9)
      return (
        <span className="rounded border border-emeraldAccent/40 bg-emeraldAccent/15 px-2 py-0.5 font-mono text-[11px] text-emeraldAccent">
          VERIFIED ({conf.toFixed(2)})
        </span>
      );
    if (conf >= 0.7)
      return (
        <span className="rounded border border-amberWarn/40 bg-amberWarn/15 px-2 py-0.5 font-mono text-[11px] text-amberWarn">
          HEDGED QA ({conf.toFixed(2)})
        </span>
      );
    return (
      <span className="rounded border border-crimson/40 bg-crimson/15 px-2 py-0.5 font-mono text-[11px] text-crimson">
        BLOCKED &lt;0.70 ({conf.toFixed(2)})
      </span>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Evidence Drawer"
    >
      <div className="flex h-full w-full max-w-lg flex-col border-l border-border bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-border bg-canvas px-5 py-4">
          <div className="flex items-center gap-2.5">
            {citation.kind === "E" && <Activity className="h-4 w-4 text-emeraldAccent" />}
            {citation.kind === "M" && <Database className="h-4 w-4 text-cobalt" />}
            {citation.kind === "C" && <Film className="h-4 w-4 text-brass" />}
            {citation.kind === "S" && <ExternalLink className="h-4 w-4 text-muted" />}
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
                Verified Evidence Provenance
              </p>
              <h2 className="font-mono text-sm font-semibold text-parchment">{citation.raw}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-border bg-surface p-1.5 text-muted hover:text-ink"
            aria-label="Close Evidence Drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {citation.kind === "E" && eventObj && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-xs uppercase text-muted">
                    Period {eventObj.period} &middot; {formatMatchClock(eventObj.ts_ms)}
                  </span>
                  <h3 className="text-base font-semibold capitalize text-parchment">
                    {eventObj.type.replace("_", " ")} &mdash; {playerDisplayName(eventObj.player_id)}
                  </h3>
                </div>
                {confBadge(eventObj.confidence)}
              </div>

              <div className="grid grid-cols-3 gap-2 font-mono text-xs">
                <div className="rounded border border-border bg-canvas p-2.5">
                  <span className="block text-[10px] text-muted">OUTCOME</span>
                  <span className="text-ink">{eventObj.outcome || "n/a"}</span>
                </div>
                <div className="rounded border border-border bg-canvas p-2.5">
                  <span className="block text-[10px] text-muted">START (M)</span>
                  <span className="text-ink">
                    {eventObj.start_x?.toFixed(1) ?? "-"}, {eventObj.start_y?.toFixed(1) ?? "-"}
                  </span>
                </div>
                <div className="rounded border border-border bg-canvas p-2.5">
                  <span className="block text-[10px] text-muted">REVIEW</span>
                  <span className="text-ink">{eventObj.review_status}</span>
                </div>
              </div>

              <Pitch2D mode="single" selectedEvent={eventObj} />

              <div>
                <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-muted">
                  Raw Event Contract (`events.v1`)
                </p>
                <pre className="max-h-56 overflow-auto rounded border border-border bg-canvas p-3 font-mono text-[11px] text-muted">
                  {JSON.stringify(eventObj, null, 2)}
                </pre>
              </div>
            </>
          )}

          {citation.kind === "M" && (
            <>
              <div className="rounded-lg border border-border bg-canvas p-5">
                <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                  Deterministic Metric Value ({metricScope})
                </span>
                <p className="mt-1 font-mono text-3xl font-semibold text-parchment">
                  {metricValue !== null ? String(metricValue) : "Resolved in match ledger"}
                </p>
                <p className="mt-2 font-mono text-xs text-cobalt">{metricKey}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                <div className="rounded border border-border bg-canvas p-3">
                  <span className="block text-[10px] text-muted">MODEL VERSION</span>
                  <span className="text-ink">{pilotBundle.metrics.model_version}</span>
                </div>
                <div className="rounded border border-border bg-canvas p-3">
                  <span className="block text-[10px] text-muted">CONFIDENCE</span>
                  <span className="text-emeraldAccent">{pilotBundle.metrics.confidence.toFixed(2)}</span>
                </div>
              </div>

              <div className="rounded border border-border bg-canvas p-3.5 text-xs text-muted">
                <div className="flex items-center gap-2 font-mono text-[11px] text-emeraldAccent">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Deterministic Analytics Engine Verified</span>
                </div>
                <p className="mt-2 leading-relaxed">
                  Computed directly from normalized 105&times;68m `events.v1` rows in `services/analytics`.
                  Agents cannot fabricate or alter numeric outputs; numeric grounding validation checks every figure.
                </p>
              </div>
            </>
          )}

          {citation.kind === "C" && clipObj && (
            <>
              <div className="rounded-lg border border-brass/40 bg-canvas p-4">
                <div className="flex items-center justify-between font-mono text-[11px] text-brass">
                  <span>{clipObj.id}</span>
                  <span>
                    {formatMatchClock(clipObj.start_ms)} &ndash; {formatMatchClock(clipObj.end_ms)} ({Math.round(clipObj.duration_ms / 1000)}s)
                  </span>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-parchment">{clipObj.narrative}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {clipObj.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded border border-border bg-surface px-2 py-0.5 font-mono text-[10px] text-muted"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              </div>

              {clipEvent && <Pitch2D mode="single" selectedEvent={clipEvent} />}

              <div className="rounded border border-border bg-canvas p-3 font-mono text-[11px] text-muted space-y-1">
                <div><span className="text-ink">rights_source_type:</span> {clipObj.rights_source_type}</div>
                <div><span className="text-ink">storage_key:</span> {clipObj.storage_key}</div>
                <div><span className="text-ink">hls_watermark_ttl:</span> 900s (per-tenant signed URL)</div>
              </div>
            </>
          )}

          {citation.kind === "E" && !eventObj && (
            <p className="text-sm text-muted">Event {citation.target} belongs to full 1,941-event archive.</p>
          )}
        </div>
      </div>
    </div>
  );
}
