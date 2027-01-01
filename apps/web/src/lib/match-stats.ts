/**
 * Deterministic arithmetic over the pilot event record. No model is involved.
 * Every rate carries its numerator, denominator and the events behind it.
 */
export interface Row {
  id: string; period: number; ms: number; team: string; player: string;
  type: string; outcome: string; x: number | null; endX: number | null;
  to: string | null; xg: number | null; review: string; confidence: number;
}
export interface Clip { id: string; start: number; end: number }

export const clock = (ms: number) =>
  `${String(Math.floor(ms / 60000)).padStart(2, "0")}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;

export const citation = (e: Row, clips: Clip[]) => {
  const clip = clips.find((c) => e.ms >= c.start && e.ms <= c.end);
  return clip ? `[C:${clip.id} @ ${clock(e.ms)}]` : `[E:${e.id}]`;
};

export const playerName = (id: string) =>
  id.replace(/^pl_(home|away)_0?(\d+)$/, (_, side: string, n: string) => `${side === "home" ? "Home" : "Away"} Player ${n}`);

/** Same gate as the reviewed metrics: below 0.70 and unconfirmed is never published. */
export const publishable = (rows: Row[]) => rows.filter((r) => r.confidence >= 0.7 || r.review === "confirmed");

const isPass = (r: Row) => r.type === "pass" || r.type === "keeper_distribution";

type Trial = { event: Row; ok: boolean };
export type Skill = "passing" | "receiving" | "contests" | "finishing";

export const SKILLS: Record<Skill, { label: string; definition: string }> = {
  passing: { label: "Passing", definition: "Completed passes out of all passes attempted." },
  receiving: {
    label: "Keeping the ball after receiving",
    definition: "Of passes received, how often the next on-ball action within 10 seconds was a completed pass or a shot rather than a loss or a failed pass. Receipts with no such action are left out.",
  },
  contests: { label: "Duels, aerials and tackles", definition: "Contests recorded as won out of those recorded as won or lost." },
  finishing: { label: "Shots on goal", definition: "Shots that were goals or saved, out of all shots." },
};

function trials(rows: Row[]): Record<Skill, Array<Trial & { player: string }>> {
  const out: Record<Skill, Array<Trial & { player: string }>> = { passing: [], receiving: [], contests: [], finishing: [] };
  rows.forEach((e, i) => {
    const add = (skill: Skill, ok: boolean, player = e.player, event = e) => out[skill].push({ event, ok, player });
    if (isPass(e)) add("passing", e.outcome === "complete");
    if (["duel", "aerial", "tackle"].includes(e.type) && (e.outcome === "won" || e.outcome === "lost")) add("contests", e.outcome === "won");
    if (e.type === "shot") add("finishing", e.outcome === "goal" || e.outcome === "saved");
    if (isPass(e) && e.outcome === "complete" && e.to) {
      for (let j = i + 1; j < rows.length && rows[j].ms - e.ms <= 10000 && rows[j].period === e.period; j++) {
        const next = rows[j];
        if (next.player !== e.to) continue;
        if (next.type === "shot" || (isPass(next) && next.outcome === "complete")) add("receiving", true, e.to, next);
        else if (next.type === "loss" || isPass(next)) add("receiving", false, e.to, next);
        else continue;
        break;
      }
    }
  });
  return out;
}

export interface Claim {
  skill: Skill; won: number; total: number; restWon: number; restTotal: number;
  status: "Not observed" | "Observed once" | "Small sample" | "Candidate strength" | "Candidate development point" | "In line with the match";
  support: Row | null; counter: Row | null;
}

export function status(won: number, total: number, restWon: number, restTotal: number): Claim["status"] {
  if (total === 0) return "Not observed";
  if (total === 1) return "Observed once";
  if (total < 10 || !restTotal) return "Small sample";
  const gap = won / total - restWon / restTotal;
  return gap >= 0.08 ? "Candidate strength" : gap <= -0.08 ? "Candidate development point" : "In line with the match";
}

export type State = "all" | "leading" | "level" | "trailing";
export interface Filter { period?: number; from?: number; to?: number; state?: State; team?: string }

/** Score state is judged from the chosen team's side, before each event happens. */
export function filterRows(rows: Row[], f: Filter): Row[] {
  const goals: Record<string, number> = {};
  return rows.filter((e) => {
    const mine = goals[f.team ?? e.team] ?? 0;
    const theirs = Object.entries(goals).reduce((n, [team, g]) => (team === (f.team ?? e.team) ? n : n + g), 0);
    const state: State = mine > theirs ? "leading" : mine < theirs ? "trailing" : "level";
    if (e.type === "shot" && e.outcome === "goal") goals[e.team] = (goals[e.team] ?? 0) + 1;
    if (f.period && e.period !== f.period) return false;
    if (f.from != null && e.ms < f.from * 60000) return false;
    if (f.to != null && e.ms >= f.to * 60000) return false;
    return !f.state || f.state === "all" || state === f.state;
  });
}

export function playerCard(rows: Row[], clips: Clip[], player: string) {
  const usable = publishable(rows);
  const all = trials(usable);
  const own = usable.filter((r) => r.player === player);
  const inClip = (t: Trial) => clips.some((c) => t.event.ms >= c.start && t.event.ms <= c.end);
  const example = (list: Trial[], ok: boolean) => {
    const match = list.filter((t) => t.ok === ok && t.event.review !== "needs_review");
    return (match.find(inClip) ?? match[0])?.event ?? null;
  };
  const claims: Claim[] = (Object.keys(SKILLS) as Skill[]).map((skill) => {
    const mine = all[skill].filter((t) => t.player === player);
    const rest = all[skill].filter((t) => t.player !== player);
    const won = mine.filter((t) => t.ok).length;
    const restWon = rest.filter((t) => t.ok).length;
    return {
      skill, won, total: mine.length, restWon, restTotal: rest.length,
      status: status(won, mine.length, restWon, rest.length),
      support: example(mine, true), counter: example(mine, false),
    };
  });
  return {
    player,
    events: own.length,
    flagged: own.filter((r) => r.review === "needs_review").length,
    first: own[0] ?? null,
    last: own[own.length - 1] ?? null,
    claims,
  };
}

export function teamNumbers(rows: Row[], team: string) {
  const mine = publishable(rows).filter((r) => r.team === team);
  const shots = mine.filter((r) => r.type === "shot");
  const passes = mine.filter(isPass);
  const contests = mine.filter((r) => ["duel", "aerial", "tackle"].includes(r.type) && (r.outcome === "won" || r.outcome === "lost"));
  return {
    shots,
    goals: shots.filter((s) => s.outcome === "goal").length,
    xg: shots.reduce((n, s) => n + (s.xg ?? 0), 0),
    passes: passes.length,
    completed: passes.filter((p) => p.outcome === "complete").length,
    regains: mine.filter((r) => r.type === "interception" || r.type === "recovery").length,
    contests: contests.length,
    contestsWon: contests.filter((c) => c.outcome === "won").length,
  };
}
