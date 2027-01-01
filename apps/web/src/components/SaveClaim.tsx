"use client";

import Link from "next/link";
import { useState } from "react";
import { saveDecision, type NewDecision } from "@/lib/notebook";

/** A coach records whether they accept or dispute a claim; nothing changes the event record. */
export function SaveClaim({ entry }: { entry: Omit<NewDecision, "chosen" | "rejected"> }) {
  const [state, setState] = useState<"idle" | "busy" | "saved">("idle");
  async function save(accept: boolean) {
    setState("busy");
    await saveDecision({
      ...entry,
      chosen: accept ? "Test this in training" : "Disputed: check the footage",
      rejected: accept ? "Dispute the reading" : "Train on it as it stands",
    });
    setState("saved");
  }
  if (state === "saved") {
    return <p role="status" className="mt-3 text-sm text-ink">Saved. <Link href="/notebook" className="underline">Open the notebook</Link></p>;
  }
  const button = "min-h-11 rounded-lg border border-border px-3 text-sm font-semibold text-ink hover:border-crimson disabled:opacity-50";
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" disabled={state === "busy"} onClick={() => save(true)} className={button}>Test in training</button>
      <button type="button" disabled={state === "busy"} onClick={() => save(false)} className={button}>Dispute</button>
    </div>
  );
}
