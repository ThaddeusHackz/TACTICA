import Link from "next/link";
import data from "@/data/matchEvents.json";
import { citation, filterRows, playerName, teamNumbers, type Row, type State } from "@/lib/match-stats";

export const metadata = { title: "Numbers Desk | TACTICA" };

const TEAMS = [["tm_pilot_home", "Home"], ["tm_pilot_away", "Away"]] as const;
type Query = { from?: string; to?: string; state?: string };

export default async function NumbersPage({ searchParams }: { searchParams: Promise<Query> }) {
  const q = await searchParams;
  const rows = data.events as Row[];
  const end = Math.ceil(Math.max(...rows.map((r) => r.ms)) / 60000);
  const minute = (v: string | undefined, fallback: number) => {
    const n = Number(v);
    return v && Number.isFinite(n) ? Math.min(end, Math.max(0, Math.floor(n))) : fallback;
  };
  const from = minute(q.from, 0);
  const to = Math.max(from, minute(q.to, end));
  const state: State = q.state === "leading" || q.state === "level" || q.state === "trailing" ? q.state : "all";
  // Score state is read from the home side so both columns describe the same passages of play.
  const window = filterRows(rows, { from, to, state, team: "tm_pilot_home" });
  const numbers = TEAMS.map(([id]) => teamNumbers(window, id));
  const rate = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1)}% (${a}/${b})` : "no attempts");
  const table: Array<[label: string, definition: string, values: string[]]> = [
    ["Goals", "Shots recorded as goals.", numbers.map((n) => String(n.goals))],
    ["Shots", "All recorded shots, any outcome.", numbers.map((n) => String(n.shots.length))],
    ["Expected goals (xG)", "Sum of the stored shot values. A model estimate of chance quality, not a count.", numbers.map((n) => n.xg.toFixed(2))],
    ["xG per shot", "xG divided by shots.", numbers.map((n) => (n.shots.length ? (n.xg / n.shots.length).toFixed(2) : "no shots"))],
    ["Pass completion", "Completed out of all passes, including goalkeeper distribution.", numbers.map((n) => rate(n.completed, n.passes))],
    ["Regains", "Interceptions plus recoveries.", numbers.map((n) => String(n.regains))],
    ["Contests won", "Duels, aerials and tackles won out of those won or lost.", numbers.map((n) => rate(n.contestsWon, n.contests))],
  ];
  const shots = numbers.flatMap((n) => n.shots).sort((a, b) => a.ms - b.ms);
  const field = "min-h-11 rounded-lg border border-border bg-white px-3 text-sm text-ink";

  return (
    <div className="no-reveal mx-auto max-w-5xl px-4 py-10">
      <p className="font-mono text-xs uppercase tracking-widest text-crimson">Recorded pilot match, not live</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-ink">Numbers Desk</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Did the score tell the same story as shot quality? Choose the window. A difference between columns is not, by itself, a tactical cause.
      </p>
      <form method="get" className="mt-6 flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-xs text-muted">From minute
          <input type="number" name="from" min={0} max={end} defaultValue={from} className={`${field} w-28`} />
        </label>
        <label className="grid gap-1 text-xs text-muted">To minute
          <input type="number" name="to" min={0} max={end} defaultValue={to} className={`${field} w-28`} />
        </label>
        <label className="grid gap-1 text-xs text-muted">While Home were
          <select name="state" defaultValue={state} className={field}>
            <option value="all">Any score</option><option value="leading">Leading</option><option value="level">Level</option><option value="trailing">Trailing</option>
          </select>
        </label>
        <button className="min-h-11 rounded-lg bg-crimson px-5 text-sm font-semibold text-white">Update</button>
      </form>
      <p className="mt-3 text-xs text-muted">Minutes are on the video clock. Events below 0.70 confidence and unconfirmed are left out.</p>

      {window.length === 0 ? (
        <p role="status" className="mt-6 rounded-xl border border-border p-5 text-sm">No events match this window. Widen it or change the score state.</p>
      ) : (
        <div className="mt-5 overflow-x-auto rounded-2xl border border-border bg-white">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-border">
              <th className="p-3">Measure</th>{TEAMS.map(([id, name]) => <th key={id} className="p-3">{name}</th>)}
            </tr></thead>
            <tbody>
              {table.map(([label, definition, values]) => (
                <tr key={label} className="border-b border-border last:border-0">
                  <th scope="row" className="p-3 font-semibold text-ink">{label}<span className="block text-xs font-normal text-muted">{definition}</span></th>
                  {values.map((v, i) => <td key={TEAMS[i][0]} className="p-3 font-mono">{v}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {shots.length > 0 && (
        <>
          <h2 className="mt-8 text-xl font-semibold text-ink">Every shot in the window</h2>
          <ul className="mt-3 space-y-1 text-sm">
            {shots.map((s) => (
              <li key={s.id} className="flex flex-wrap gap-x-3 border-b border-border py-2">
                <span className="font-mono text-xs">{citation(s, data.clips)}</span>
                <Link href={`/players?player=${s.player}`} className="underline">{playerName(s.player)}</Link>
                <span>{s.outcome.replace("_", " ")}</span>
                <span className="font-mono text-xs text-muted">xG {(s.xg ?? 0).toFixed(3)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
