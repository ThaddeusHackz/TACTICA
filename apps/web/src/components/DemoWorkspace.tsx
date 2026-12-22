"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  FileText,
  Film,
  Pause,
  Play,
  Printer,
  ShieldCheck,
  SlidersHorizontal,
  Table2,
  Users,
  XCircle,
} from "lucide-react";
import {
  PilotEvent,
  formatMatchClock,
  pilotBundle,
  playerDisplayName,
} from "@/lib/pilot";
import { CitedText, ParsedCitation } from "@/components/CitedText";
import { EvidenceDrawer } from "@/components/EvidenceDrawer";
import { Pitch2D } from "@/components/Pitch2D";
import { TacticalPitch3D } from "@/components/TacticalPitch3D";

type DemoTab = "report" | "tactics" | "timeline" | "players";
type TacticsSub = "shots" | "network" | "xt" | "3d";

export function DemoWorkspace() {
  const [activeTab, setActiveTab] = useState<DemoTab>("report");
  const [tacticsMode, setTacticsMode] = useState<TacticsSub>("shots");
  const [teamFilter, setTeamFilter] = useState<"all" | "tm_pilot_home" | "tm_pilot_away">("all");
  const [tableFallback, setTableFallback] = useState(false);

  const [activeCitation, setActiveCitation] = useState<ParsedCitation | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<PilotEvent | null>(pilotBundle.shots[0] || null);

  const [approvalStatus, setApprovalStatus] = useState<"approved_with_edits" | "approved" | "revision_requested" | "rejected">(
    "approved_with_edits"
  );
  const [coachNote, setCoachNote] = useState(pilotBundle.report.report.human_review.coach_notes);

  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [clockMs, setClockMs] = useState(465000);
  const [eventTypeFilter, setEventTypeFilter] = useState<string>("all");

  const home = pilotBundle.metrics.teams.tm_pilot_home;
  const away = pilotBundle.metrics.teams.tm_pilot_away;
  const durationMs = pilotBundle.meta.match.duration_ms;

  const filteredTimeline = useMemo(() => {
    return pilotBundle.timelineEvents.filter((ev) => {
      if (teamFilter !== "all" && ev.team_id !== teamFilter) return false;
      if (eventTypeFilter !== "all" && ev.type !== eventTypeFilter) return false;
      return true;
    });
  }, [teamFilter, eventTypeFilter]);

  const jumpToNextEvent = useCallback(() => {
    const next = filteredTimeline.find((e) => e.ts_ms > clockMs + 500);
    if (next) {
      setClockMs(next.ts_ms);
      setSelectedEvent(next);
    } else if (filteredTimeline[0]) {
      setClockMs(filteredTimeline[0].ts_ms);
      setSelectedEvent(filteredTimeline[0]);
    }
  }, [clockMs, filteredTimeline]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setClockMs((prev) => {
        const next = prev + 1000 * playbackSpeed;
        return next >= durationMs ? 0 : next;
      });
    }, 250);
    return () => window.clearInterval(timer);
  }, [isPlaying, playbackSpeed, durationMs]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (activeTab !== "timeline") return;

      if (e.code === "Space") {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setClockMs((prev) => Math.min(durationMs, prev + 5000));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setClockMs((prev) => Math.max(0, prev - 5000));
      } else if (e.key.toLowerCase() === "j") {
        setPlaybackSpeed(0.5);
        setIsPlaying(true);
      } else if (e.key.toLowerCase() === "k") {
        setIsPlaying(false);
      } else if (e.key.toLowerCase() === "l") {
        setPlaybackSpeed(2);
        setIsPlaying(true);
      } else if (e.key.toLowerCase() === "e") {
        e.preventDefault();
        jumpToNextEvent();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeTab, durationMs, jumpToNextEvent]);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(pilotBundle.report, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "tactica-pilot-match-report.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportCsv = () => {
    const rows = [
      "player_id,display_name,team_id,passes_completed,shots,goals,xg,tackles_won,interceptions,keeper_saves",
      ...pilotBundle.meta.players.map((p) => {
        const st = pilotBundle.metrics.players[p.id] || {};
        return [
          p.id,
          `"${p.display_name}"`,
          p.team_id,
          st.passes_completed ?? 0,
          st.shots ?? 0,
          st.goals ?? 0,
          st.xg ?? 0,
          st.tackles_won ?? 0,
          st.interceptions ?? 0,
          st.keeper_saves ?? 0,
        ].join(",");
      }),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "tactica-pilot-player-metrics.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const playersList = useMemo(() => {
    return pilotBundle.meta.players
      .map((p) => {
        const st = pilotBundle.metrics.players[p.id] || {};
        return {
          ...p,
          passes: Number(st.passes_completed ?? 0),
          shots: Number(st.shots ?? 0),
          goals: Number(st.goals ?? 0),
          xg: Number(st.xg ?? 0),
          tackles: Number(st.tackles_won ?? 0),
          interceptions: Number(st.interceptions ?? 0),
          saves: Number(st.keeper_saves ?? 0),
          cards: Number(st.yellow_cards ?? 0),
        };
      })
      .filter((p) => teamFilter === "all" || p.team_id === teamFilter)
      .sort((a, b) => b.xg - a.xg || b.passes - a.passes);
  }, [teamFilter]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
              <span className="rounded border border-emeraldAccent/40 bg-emeraldAccent/15 px-2 py-0.5 text-emeraldAccent">
                OPEN DATASET ATTESTED
              </span>
              <span className="rounded border border-border bg-canvas px-2 py-0.5 text-muted">
                {pilotBundle.meta.match.id}
              </span>
              <span className="rounded border border-brass/40 bg-brass/10 px-2 py-0.5 text-brass">
                AI-generated &middot; {approvalStatus.replace(/_/g, " ")}
              </span>
            </div>
            <h1 className="mt-3 font-serif text-2xl font-medium text-parchment sm:text-3xl">
              Pilot Home XI <span className="font-mono text-emeraldAccent">3</span> &ndash;{" "}
              <span className="font-mono text-cobalt">2</span> Pilot Away XI
            </h1>
            <p className="mt-1 text-xs text-muted">
              {pilotBundle.meta.match.competition} &middot; {pilotBundle.totalEventCount.toLocaleString()} normalized
              105&times;68m events &middot; Click any{" "}
              <span className="font-mono text-emeraldAccent">[E:]</span>,{" "}
              <span className="font-mono text-cobalt">[M:]</span>, or{" "}
              <span className="font-mono text-brass">[C:]</span> badge to open raw evidence.
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-canvas px-3 py-1.5 font-mono text-xs text-ink hover:border-muted"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / PDF
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-canvas px-3 py-1.5 font-mono text-xs text-ink hover:border-muted"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>
            <button
              type="button"
              onClick={exportJson}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-canvas px-3 py-1.5 font-mono text-xs text-ink hover:border-muted"
            >
              <Download className="h-3.5 w-3.5" />
              JSON
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-5 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: "xG (H / A)", val: `${home.xg} / ${away.xg}` },
            { label: "SHOTS (OT)", val: `${home.shots}(${home.shots_on_target}) / ${away.shots}(${away.shots_on_target})` },
            { label: "POSSESSION %", val: `${home.possession_share_est_pct}% / ${away.possession_share_est_pct}%` },
            { label: "PPDA", val: `${home.ppda} / ${away.ppda}` },
            { label: "FIELD TILT", val: `${home.field_tilt_pct}% / ${away.field_tilt_pct}%` },
            { label: "PASS ACC %", val: `${home.pass_completion_pct}% / ${away.pass_completion_pct}%` },
          ].map((k) => (
            <div key={k.label} className="rounded border border-border bg-canvas px-3 py-2.5">
              <span className="block font-mono text-[10px] text-muted">{k.label}</span>
              <span className="mt-1 block font-mono text-sm font-semibold text-parchment">{k.val}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="no-print mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ["report", "Cited Backroom Report", FileText],
              ["tactics", "Tactics Pitch Lab (2D + 3D)", SlidersHorizontal],
              ["timeline", "Keyboard Timeline & Clips", Film],
              ["players", "26 Players Telemetry", Users],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium transition-colors ${
                activeTab === id
                  ? "bg-parchment font-semibold text-charcoal"
                  : "border border-border bg-surface text-muted hover:text-ink"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 font-mono text-[11px]">
          <span className="text-muted">Team:</span>
          {(
            [
              ["all", "Both"],
              ["tm_pilot_home", "○ Home"],
              ["tm_pilot_away", "□ Away"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTeamFilter(id)}
              className={`rounded px-2 py-1 ${
                teamFilter === id
                  ? "border border-brass/70 bg-surfaceAlt text-parchment"
                  : "border border-border bg-canvas text-muted hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === "report" && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            <div className="rounded-lg border border-border bg-surface p-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-wider text-brass">
                  Executive Summary
                </span>
                <span className="font-mono text-[11px] text-emeraldAccent">
                  100% Citation Grounding &middot; 0 Blocked Events Included
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-parchment">
                {pilotBundle.report.report.summary}
              </p>
            </div>

            {pilotBundle.report.sections.map((section) => (
              <article
                key={section.id}
                className="rounded-lg border border-border bg-surface p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-3">
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                      AGENT #{section.ordinal} &middot; {section.agent_id}
                    </span>
                    <h2 className="mt-0.5 text-base font-semibold text-parchment">
                      {section.heading}
                    </h2>
                  </div>
                  <span className="rounded border border-emeraldAccent/30 bg-emeraldAccent/10 px-2 py-0.5 font-mono text-[11px] text-emeraldAccent">
                    conf {section.confidence.toFixed(2)}
                  </span>
                </div>

                <ul className="mt-4 space-y-3">
                  {section.claims.map((claim) => (
                    <li
                      key={claim.id}
                      className="rounded-md border border-border/70 bg-canvas p-3.5 text-sm leading-relaxed text-ink"
                    >
                      <div className="mb-1.5 flex flex-wrap items-center gap-2 font-mono text-[10px]">
                        <span className="uppercase text-muted">{claim.claim_type}</span>
                        <span className="text-border">|</span>
                        <span
                          className={
                            claim.confidence >= 0.9
                              ? "text-emeraldAccent"
                              : "text-amberWarn"
                          }
                        >
                          conf {claim.confidence.toFixed(2)}
                          {claim.hedged ? " · HEDGED" : ""}
                        </span>
                      </div>
                      <CitedText
                        text={claim.text}
                        onSelectCitation={(c) => setActiveCitation(c)}
                      />
                    </li>
                  ))}
                </ul>

                {section.lineup_options && section.lineup_options.length > 0 && (
                  <div className="mt-4 space-y-3 border-t border-border pt-4">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-brass">
                      Head Coach Match Plan Options (Human Decision Required)
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {section.lineup_options.map((opt) => (
                        <div
                          key={opt.option_id || opt.label}
                          className="rounded-md border border-brass/30 bg-canvas p-3.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-parchment">
                              {opt.label}
                            </span>
                            <span className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] text-brass">
                              {opt.formation}
                            </span>
                          </div>
                          <p className="mt-2 text-xs leading-relaxed text-ink">
                            <CitedText
                              text={opt.rationale || opt.summary || ""}
                              onSelectCitation={(c) => setActiveCitation(c)}
                            />
                          </p>
                          <p className="mt-2 border-t border-border/60 pt-2 text-[11px] text-muted">
                            <strong className="text-amberWarn">Trade-off:</strong>{" "}
                            <CitedText
                              text={opt.trade_offs}
                              onSelectCitation={(c) => setActiveCitation(c)}
                            />
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {section.data_gaps && section.data_gaps.length > 0 && (
                  <div className="mt-3 rounded border border-border bg-canvas/70 px-3 py-2 text-[11px] text-muted">
                    <span className="font-mono uppercase text-amberWarn">Data Gap Disclosure: </span>
                    {section.data_gaps.join(" · ")}
                  </div>
                )}
              </article>
            ))}
          </div>

          <aside className="space-y-5 lg:col-span-4">
            <div className="rounded-lg border border-border bg-surface p-5">
              <div className="flex items-center gap-2 font-mono text-[11px] text-emeraldAccent">
                <ShieldCheck className="h-4 w-4" />
                <span>COACH APPROVAL &amp; EU AI ACT PROVENANCE</span>
              </div>
              <p className="mt-2 text-xs text-muted">
                Reviewer:{" "}
                <span className="text-parchment">
                  {pilotBundle.report.report.human_review.reviewer_name}
                </span>{" "}
                ({pilotBundle.report.report.human_review.approver_role})
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setApprovalStatus("approved")}
                  className={`inline-flex items-center gap-1 rounded px-3 py-1.5 text-xs font-medium ${
                    approvalStatus === "approved"
                      ? "bg-emeraldAccent text-charcoal font-semibold"
                      : "border border-border bg-canvas text-ink hover:border-emeraldAccent"
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                </button>
                <button
                  type="button"
                  onClick={() => setApprovalStatus("approved_with_edits")}
                  className={`inline-flex items-center gap-1 rounded px-3 py-1.5 text-xs font-medium ${
                    approvalStatus === "approved_with_edits"
                      ? "bg-brass text-charcoal font-semibold"
                      : "border border-border bg-canvas text-ink hover:border-brass"
                  }`}
                >
                  Edit &amp; Sign
                </button>
                <button
                  type="button"
                  onClick={() => setApprovalStatus("rejected")}
                  className={`inline-flex items-center gap-1 rounded px-3 py-1.5 text-xs font-medium ${
                    approvalStatus === "rejected"
                      ? "bg-crimson text-white font-semibold"
                      : "border border-border bg-canvas text-ink hover:border-crimson"
                  }`}
                >
                  <XCircle className="h-3.5 w-3.5" /> Reject
                </button>
              </div>

              <label className="mt-3 block">
                <span className="font-mono text-[10px] uppercase text-muted">
                  Coach Sign-Off Notes
                </span>
                <textarea
                  value={coachNote}
                  onChange={(e) => setCoachNote(e.target.value)}
                  rows={3}
                  className="mt-1 w-full rounded border border-border bg-canvas p-2.5 text-xs text-ink focus:border-brass focus:outline-none"
                />
              </label>

              <div className="mt-4 border-t border-border pt-3">
                <span className="font-mono text-[10px] uppercase text-muted">
                  Human Coach Rubric (&ge; 4.0 / 5.0 Gate)
                </span>
                <div className="mt-2 grid grid-cols-2 gap-1.5 font-mono text-[11px]">
                  {Object.entries(pilotBundle.report.report.human_review.rubric_scores).map(
                    ([k, v]) => (
                      <div
                        key={k}
                        className="flex items-center justify-between rounded border border-border bg-canvas px-2 py-1"
                      >
                        <span className="truncate text-muted">{k.replace(/_/g, " ")}</span>
                        <span className="text-emeraldAccent">{v.toFixed(1)}</span>
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-surface p-5">
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-parchment">
                Key Evidence Clips ({pilotBundle.clips.length})
              </h3>
              <div className="mt-3 space-y-2.5">
                {pilotBundle.clips.map((clip) => (
                  <button
                    key={clip.id}
                    type="button"
                    onClick={() =>
                      setActiveCitation({
                        raw: `[C:${clip.id} @ ${formatMatchClock(clip.start_ms)}]`,
                        kind: "C",
                        target: clip.id,
                        timecode: formatMatchClock(clip.start_ms),
                      })
                    }
                    className="w-full rounded-md border border-border bg-canvas p-3 text-left transition-colors hover:border-brass/60"
                  >
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className="text-brass">{clip.id}</span>
                      <span className="text-muted">
                        {formatMatchClock(clip.start_ms)} &ndash; {formatMatchClock(clip.end_ms)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-snug text-ink">{clip.narrative}</p>
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}

      {activeTab === "tactics" && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["shots", "Shot & xG Map"],
                  ["network", "Pass Network (Real Edges)"],
                  ["xt", "12×8 Expected Threat (xT)"],
                  ["3d", "Interactive 3D Pitch"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTacticsMode(id)}
                  className={`rounded-md px-3 py-1.5 font-mono text-xs ${
                    tacticsMode === id
                      ? "bg-brass font-semibold text-charcoal"
                      : "border border-border bg-surface text-muted hover:text-ink"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setTableFallback((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 font-mono text-xs text-muted hover:text-ink"
            >
              <Table2 className="h-3.5 w-3.5" />
              {tableFallback ? "Show Pitch Canvas" : "Accessible Table View"}
            </button>
          </div>

          {tableFallback ? (
            <div className="overflow-x-auto rounded-lg border border-border bg-surface">
              <table className="w-full text-left font-mono text-xs">
                <thead className="border-b border-border bg-canvas text-[10px] uppercase text-muted">
                  <tr>
                    <th className="px-4 py-3">Event ID</th>
                    <th className="px-4 py-3">Clock</th>
                    <th className="px-4 py-3">Team</th>
                    <th className="px-4 py-3">Player</th>
                    <th className="px-4 py-3">Outcome</th>
                    <th className="px-4 py-3">Start (x,y m)</th>
                    <th className="px-4 py-3">xG</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {pilotBundle.shots.map((s) => (
                    <tr key={s.id} className="hover:bg-surfaceAlt/50">
                      <td className="px-4 py-2.5 text-emeraldAccent">{s.id}</td>
                      <td className="px-4 py-2.5">{formatMatchClock(s.ts_ms)}</td>
                      <td className="px-4 py-2.5">
                        {s.team_id === "tm_pilot_home" ? "○ Home" : "□ Away"}
                      </td>
                      <td className="px-4 py-2.5">{playerDisplayName(s.player_id)}</td>
                      <td className="px-4 py-2.5 capitalize">{s.outcome}</td>
                      <td className="px-4 py-2.5">
                        {s.start_x?.toFixed(1)}, {s.start_y?.toFixed(1)}
                      </td>
                      <td className="px-4 py-2.5 text-brass">
                        {Number((s.attributes as { xg?: number })?.xg ?? 0).toFixed(3)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : tacticsMode === "3d" ? (
            <TacticalPitch3D initialMode="network" />
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <Pitch2D
                  mode={tacticsMode}
                  teamFilter={teamFilter}
                  selectedEvent={selectedEvent}
                  onSelectEvent={(ev) => {
                    setSelectedEvent(ev);
                    setActiveCitation({ raw: `[E:${ev.id}]`, kind: "E", target: ev.id });
                  }}
                />
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-muted">
                  <span>Legend: ○ Pilot Home XI (#22C55E) · □ Pilot Away XI (#3B82F6) · Gold = Goal / High-Volume Corridor</span>
                  <span>105.0m &times; 68.0m FIFA Standard</span>
                </div>
              </div>

              <div className="space-y-4 lg:col-span-4">
                <div className="rounded-lg border border-border bg-surface p-4">
                  <h3 className="font-mono text-xs uppercase tracking-wider text-parchment">
                    Selected Tactical Object
                  </h3>
                  {selectedEvent ? (
                    <div className="mt-3 space-y-2 font-mono text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted">Event</span>
                        <span className="text-emeraldAccent">{selectedEvent.id}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted">Player</span>
                        <span className="text-parchment">{playerDisplayName(selectedEvent.player_id)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted">Clock</span>
                        <span>{formatMatchClock(selectedEvent.ts_ms)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted">Coordinates</span>
                        <span>
                          ({selectedEvent.start_x?.toFixed(1)}m, {selectedEvent.start_y?.toFixed(1)}m)
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted">xG</span>
                        <span className="text-brass">
                          {Number((selectedEvent.attributes as { xg?: number })?.xg ?? 0).toFixed(3)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-muted">Click any shot marker to inspect provenance.</p>
                  )}
                </div>

                <div className="rounded-lg border border-border bg-surface p-4">
                  <h3 className="font-mono text-xs uppercase tracking-wider text-parchment">
                    Top Pass Corridors ({teamFilter === "tm_pilot_away" ? "Away" : "Home"})
                  </h3>
                  <div className="mt-3 space-y-2 font-mono text-[11px]">
                    {(
                      pilotBundle.passNetworks[
                        teamFilter === "tm_pilot_away" ? "tm_pilot_away" : "tm_pilot_home"
                      ]?.edges || []
                    )
                      .slice(0, 7)
                      .map((e, i) => (
                        <div
                          key={`${e.source}-${e.target}-${i}`}
                          className="flex items-center justify-between rounded border border-border bg-canvas px-2.5 py-1.5"
                        >
                          <span className="text-ink">
                            {playerDisplayName(e.source)} &rarr; {playerDisplayName(e.target)}
                          </span>
                          <span className="text-brass">{e.passes}</span>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === "timeline" && (
        <div className="mt-6 space-y-5">
          <div className="rounded-lg border border-border bg-surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-parchment px-3.5 py-2 font-mono text-xs font-semibold text-charcoal"
                >
                  {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {isPlaying ? "Pause" : "Play"} ({playbackSpeed}x)
                </button>
                <span className="font-mono text-lg font-semibold text-parchment">
                  {formatMatchClock(clockMs)}
                  <span className="text-xs font-normal text-muted">
                    {" "}
                    / {formatMatchClock(durationMs)}
                  </span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted">
                <span className="rounded border border-border bg-canvas px-2 py-1">Space: Play/Pause</span>
                <span className="rounded border border-border bg-canvas px-2 py-1">&larr;/&rarr;: &plusmn;5s</span>
                <span className="rounded border border-border bg-canvas px-2 py-1">J/K/L: Speed</span>
                <button
                  type="button"
                  onClick={jumpToNextEvent}
                  className="rounded border border-brass/50 bg-brass/10 px-2.5 py-1 text-brass hover:bg-brass/20"
                >
                  E: Next Event
                </button>
              </div>
            </div>

            <div className="mt-5">
              <input
                type="range"
                min={0}
                max={durationMs}
                value={clockMs}
                onChange={(e) => setClockMs(Number(e.target.value))}
                aria-label="Match timeline scrubber"
                className="w-full accent-brass"
              />
              <div className="relative mt-2 h-8 w-full overflow-hidden rounded border border-border bg-canvas">
                {filteredTimeline.map((ev) => {
                  const pct = Math.max(0, Math.min(99.5, (ev.ts_ms / durationMs) * 100));
                  const isGoal = ev.outcome === "goal";
                  const col = isGoal
                    ? "bg-brass h-full w-1.5 z-10"
                    : ev.team_id === "tm_pilot_home"
                    ? "bg-emeraldAccent/70 h-4 top-2 w-1"
                    : "bg-cobalt/70 h-4 top-2 w-1";
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => {
                        setClockMs(ev.ts_ms);
                        setSelectedEvent(ev);
                        setActiveCitation({ raw: `[E:${ev.id}]`, kind: "E", target: ev.id });
                      }}
                      style={{ left: `${pct}%` }}
                      className={`absolute ${col}`}
                      title={`${formatMatchClock(ev.ts_ms)} · ${ev.type} · ${playerDisplayName(ev.player_id)}`}
                    />
                  );
                })}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              {["all", "shot", "pass", "tackle", "interception", "corner", "free_kick", "duel"].map(
                (t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setEventTypeFilter(t)}
                    className={`rounded px-2.5 py-1 font-mono text-[11px] capitalize ${
                      eventTypeFilter === t
                        ? "bg-surfaceAlt text-parchment border border-brass/60"
                        : "border border-border bg-canvas text-muted hover:text-ink"
                    }`}
                  >
                    {t.replace("_", " ")}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="max-h-[420px] space-y-2 overflow-y-auto rounded-lg border border-border bg-surface p-4 lg:col-span-7">
              {filteredTimeline.slice(0, 60).map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => {
                    setClockMs(ev.ts_ms);
                    setSelectedEvent(ev);
                    setActiveCitation({ raw: `[E:${ev.id}]`, kind: "E", target: ev.id });
                  }}
                  className={`flex w-full items-center justify-between rounded border px-3 py-2 text-left font-mono text-xs transition-colors ${
                    selectedEvent?.id === ev.id
                      ? "border-brass bg-surfaceAlt text-parchment"
                      : "border-border/70 bg-canvas text-ink hover:border-muted"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-brass">{formatMatchClock(ev.ts_ms)}</span>
                    <span className={ev.team_id === "tm_pilot_home" ? "text-emeraldAccent" : "text-cobalt"}>
                      {ev.team_id === "tm_pilot_home" ? "○" : "□"}
                    </span>
                    <span className="capitalize">{ev.type.replace("_", " ")}</span>
                    <span className="text-muted">{playerDisplayName(ev.player_id)}</span>
                  </div>
                  <span className="text-[10px] text-muted">
                    {ev.outcome || "—"} · {ev.confidence.toFixed(2)}
                  </span>
                </button>
              ))}
            </div>

            <div className="space-y-4 lg:col-span-5">
              <Pitch2D mode="single" selectedEvent={selectedEvent} />
              <div className="rounded-lg border border-border bg-surface p-4 text-xs text-muted">
                Active event:{" "}
                <span className="font-mono text-parchment">
                  {selectedEvent ? `${selectedEvent.id} (${formatMatchClock(selectedEvent.ts_ms)})` : "None"}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "players" && (
        <div className="mt-6 overflow-x-auto rounded-lg border border-border bg-surface">
          <table className="w-full text-left font-mono text-xs">
            <thead className="border-b border-border bg-canvas text-[10px] uppercase text-muted">
              <tr>
                <th className="px-4 py-3">Player</th>
                <th className="px-4 py-3">Team</th>
                <th className="px-4 py-3">Passes</th>
                <th className="px-4 py-3">Shots</th>
                <th className="px-4 py-3">Goals</th>
                <th className="px-4 py-3">xG</th>
                <th className="px-4 py-3">Tackles</th>
                <th className="px-4 py-3">Int.</th>
                <th className="px-4 py-3">GK Saves</th>
                <th className="px-4 py-3">YC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {playersList.map((p) => (
                <tr key={p.id} className="hover:bg-surfaceAlt/50">
                  <td className="px-4 py-2.5 font-sans font-medium text-parchment">
                    {p.display_name}
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={
                        p.team_id === "tm_pilot_home" ? "text-emeraldAccent" : "text-cobalt"
                      }
                    >
                      {p.team_id === "tm_pilot_home" ? "○ Home" : "□ Away"}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">{p.passes}</td>
                  <td className="px-4 py-2.5">{p.shots}</td>
                  <td className="px-4 py-2.5 text-brass">{p.goals}</td>
                  <td className="px-4 py-2.5 text-parchment">{p.xg.toFixed(3)}</td>
                  <td className="px-4 py-2.5">{p.tackles}</td>
                  <td className="px-4 py-2.5">{p.interceptions}</td>
                  <td className="px-4 py-2.5">{p.saves}</td>
                  <td className="px-4 py-2.5 text-amberWarn">{p.cards}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <EvidenceDrawer
        citation={activeCitation}
        onClose={() => setActiveCitation(null)}
      />
    </div>
  );
}
