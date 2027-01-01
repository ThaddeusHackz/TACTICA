"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { loadDecisions, tallyDecision, type Decision, type Tally } from "@/lib/notebook";

const TALLIES: Array<[Tally, string]> = [["confirmations", "Cue repeated"], ["reversals", "It reversed"], ["missing", "Footage missing"]];

export default function NotebookPage() {
  const [items, setItems] = useState<Decision[] | null>(null);
  const [where, setWhere] = useState<"server" | "browser">("browser");
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    const data = await loadDecisions();
    setWhere(data.where);
    setItems(data.items);
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  async function tally(id: number, field: Tally) {
    setError("");
    try { await tallyDecision(where, id, field); await refresh(); } catch { setError("Could not save that. Try again."); }
  }

  return (
    <div className="no-reveal mx-auto max-w-4xl px-4 py-10">
      <h1 className="font-serif text-3xl font-semibold text-ink">Repeat-pattern notebook</h1>
      <p className="mt-2 text-sm text-muted">
        Each cue keeps the option you rejected and what would prove you wrong. After the next match, record whether it repeated under comparable conditions.
      </p>
      <p className="mt-1 text-xs text-muted">{where === "server" ? "Saved on the server, visible only to this browser." : "Saved only in this browser."}</p>
      {error && <p role="alert" className="mt-3 text-sm text-crimson">{error}</p>}
      {items === null && <p role="status" className="mt-6 text-sm">Loading...</p>}
      {items?.length === 0 && (
        <p className="mt-6 rounded-xl border border-border p-5 text-sm">
          No decisions yet. <Link href="/replay#tl-decide" className="underline">Compare the two pilot moments and save one.</Link>
        </p>
      )}
      <ul className="mt-6 space-y-4">
        {items?.map((d) => (
          <li key={d.id} className="rounded-2xl border border-border p-5 text-sm">
            <p className="text-xs text-muted">{d.question} · {new Date(d.createdAt).toLocaleDateString()}</p>
            <h2 className="mt-1 text-lg font-semibold text-ink">{d.chosen}</h2>
            <p className="mt-1">{d.cue}</p>
            <p className="mt-1 text-muted">Rejected: {d.rejected}</p>
            <p className="text-muted">Wrong if: {d.falsifier || "not stated"}</p>
            <p className="font-mono text-xs text-muted">{d.evidence}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {TALLIES.map(([field, label]) => (
                <button key={field} type="button" onClick={() => tally(d.id, field)} className="min-h-11 rounded-lg border border-border px-3 text-xs font-semibold">
                  {label}: {d[field]}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
