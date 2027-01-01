import Link from "next/link";
import data from "@/data/matchEvents.json";
import { SaveClaim } from "@/components/SaveClaim";
import { SKILLS, citation, clock, filterRows, playerCard, playerName, type Row } from "@/lib/match-stats";

export const metadata = { title: "Player cards | TACTICA" };

type Query = { player?: string; half?: string; state?: string };

export default async function PlayersPage({ searchParams }: { searchParams: Promise<Query> }) {
  const q = await searchParams;
  const rows = data.events as Row[];
  const players = [...new Set(rows.map((r) => r.player))].sort();
  const player = players.includes(q.player ?? "") ? q.player! : "pl_away_24";
  if (!players.includes(player)) return <p className="p-10">No player records are available.</p>;
  const half = q.half === "1" || q.half === "2" ? Number(q.half) : undefined;
  const state = q.state === "leading" || q.state === "level" || q.state === "trailing" ? q.state : "all";
  const team = rows.find((r) => r.player === player)!.team;
  const card = playerCard(filterRows(rows, { period: half, state, team }), data.clips, player);
  const field = "min-h-11 rounded-lg border border-border bg-white px-3 text-sm text-ink";
  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "no data");

  return (
    <div className="no-reveal mx-auto max-w-5xl px-4 py-10">
      <p className="font-mono text-xs uppercase tracking-widest text-crimson">Recorded pilot match, not live</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-ink">Player cards</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Each strength or development point is a claim you can test. It shows how often the chance came up, one moment that supports it and one that does not.
        The comparison is with every other player in the match, whatever their position. One match cannot make any of this permanent.
      </p>
      <form method="get" className="mt-6 flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-xs text-muted">Player
          <select name="player" defaultValue={player} className={field}>
            {players.map((p) => <option key={p} value={p}>{playerName(p)}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-xs text-muted">Half
          <select name="half" defaultValue={half ? String(half) : ""} className={field}>
            <option value="">Both</option><option value="1">First</option><option value="2">Second</option>
          </select>
        </label>
        <label className="grid gap-1 text-xs text-muted">Score state for the player&apos;s team
          <select name="state" defaultValue={state} className={field}>
            <option value="all">Any</option><option value="leading">Leading</option><option value="level">Level</option><option value="trailing">Trailing</option>
          </select>
        </label>
        <button className="min-h-11 rounded-lg bg-crimson px-5 text-sm font-semibold text-white">Show card</button>
      </form>

      <h2 className="mt-8 text-xl font-semibold text-ink">{playerName(player)}</h2>
      <p className="mt-1 text-sm text-muted">
        {card.events} publishable on-ball events
        {card.first && card.last ? `, from ${clock(card.first.ms)} to ${clock(card.last.ms)} on the video clock` : ""}.
        {" "}Minutes played and off-ball work are not in this record.
        {card.flagged > 0 && ` ${card.flagged} of these are flagged for review, so read the rates as provisional.`}
      </p>

      <ul className="mt-5 grid gap-4 md:grid-cols-2">
        {card.claims.map((c) => {
          const skill = SKILLS[c.skill];
          return (
            <li key={c.skill} className="rounded-2xl border border-border bg-white p-5">
              <h3 className="font-semibold text-ink">{skill.label}</h3>
              <p className="mt-1 text-sm font-semibold text-ink">{c.status}</p>
              <p className="mt-2 font-mono text-sm text-ink">{c.won} of {c.total} ({pct(c.won, c.total)})</p>
              <p className="font-mono text-xs text-muted">Everyone else: {c.restWon} of {c.restTotal} ({pct(c.restWon, c.restTotal)})</p>
              <p className="mt-2 text-xs leading-relaxed text-muted">{skill.definition}</p>
              <dl className="mt-3 space-y-1 text-sm">
                <div><dt className="inline text-muted">Supports: </dt><dd className="inline font-mono text-xs">{c.support ? citation(c.support, data.clips) : "none recorded"}</dd></div>
                <div><dt className="inline text-muted">Counterexample: </dt><dd className="inline font-mono text-xs">{c.counter ? citation(c.counter, data.clips) : "none recorded"}</dd></div>
              </dl>
              {c.total > 0 && (
                <SaveClaim key={`${player}-${half}-${state}-${c.skill}`} entry={{
                  question: `${playerName(player)}: ${skill.label.toLowerCase()}`,
                  cue: `${c.status}: ${c.won} of ${c.total} in the pilot match.`,
                  falsifier: "The rate does not repeat under comparable conditions in another match.",
                  evidence: [c.support, c.counter].filter((e): e is Row => !!e).map((e) => citation(e, data.clips)).join(" "),
                }} />
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-6 text-sm"><Link href="/numbers" className="underline">Compare the teams in the Numbers Desk</Link></p>
    </div>
  );
}
